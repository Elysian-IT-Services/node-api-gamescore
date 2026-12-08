// One-off backfill: populates fixture_streams and fixture_lineup for
// fixtures already in the DB within a date range, for sports that don't
// get it from the normal cron (anything before this feature shipped).
//
// Usage: node backfill-streams-lineup.js <fromDate> <toDate> [sport]
//   dates in yyyy-mm-dd. sport defaults to all three (cs2, lol, dota2).

import { getDbBySport } from './src/utils/dbUtils.js';
import { resolveDateRangeToUnix } from './src/utils/dateUtils.js';
import { processFixtureStreams } from './src/inserts/insertFixtureStreams.js';
import { processFixtureLineup } from './src/inserts/insertFixtureLineup.js';

const ALL_SPORTS = ['cs2', 'lol', 'dota2'];

async function getFixtureIdsInRange(db, fromDate, toDate) {
  const { from, to } = resolveDateRangeToUnix(fromDate, toDate);
  const [rows] = await db.query(
    `SELECT id
     FROM fixtures
     WHERE (
       start_time BETWEEN ? AND ?
       OR scheduled_start_time BETWEEN ? AND ?
     )`,
    [from, to, from, to]
  );
  return rows.map(r => r.id);
}

async function backfill(fromDate, toDate, sport) {
  const sports = sport ? [sport] : ALL_SPORTS;

  for (const currentSport of sports) {
    const db = getDbBySport(currentSport);
    const fixtureIds = await getFixtureIdsInRange(db, fromDate, toDate);

    console.log(`\n--- ${currentSport.toUpperCase()}: ${fixtureIds.length} fixtures in range ---`);
    if (!fixtureIds.length) continue;

    try {
      await processFixtureStreams(currentSport, fixtureIds);
      console.log(`✅ Streams backfilled for ${currentSport.toUpperCase()}`);
    } catch (err) {
      console.error(`❌ Streams backfill failed for ${currentSport.toUpperCase()}:`, err.message);
    }

    try {
      await processFixtureLineup(currentSport, fixtureIds);
      console.log(`✅ Lineup backfilled for ${currentSport.toUpperCase()}`);
    } catch (err) {
      console.error(`❌ Lineup backfill failed for ${currentSport.toUpperCase()}:`, err.message);
    }
  }

  console.log('\n🎉 Backfill finished.');
  process.exit(0);
}

const fromDate = process.argv[2];
const toDate = process.argv[3];
const sport = process.argv[4] || null;

if (!fromDate || !toDate) {
  console.error('Usage: node backfill-streams-lineup.js <fromDate> <toDate> [sport]');
  process.exit(1);
}

backfill(fromDate, toDate, sport).catch(err => {
  console.error('\n❌ A global error occurred:', err.message);
  process.exit(1);
});
