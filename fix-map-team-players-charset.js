// One-off migration: map_team_players was created as latin1, which breaks
// the insert whenever a player's name has a character outside that charset
// (e.g. "ś"), silently dropping map stats, round scores, and pick/ban for
// that fixture since all three inserts share one try/catch in
// insertMapTeamPlayers.js. Converts the table to utf8mb4 in all 3 sport DBs.

import { getDbBySport } from './src/utils/dbUtils.js';

const SPORTS = ['cs2', 'lol', 'dota2'];

async function run() {
  for (const sport of SPORTS) {
    const db = getDbBySport(sport);
    console.log(`Converting map_team_players to utf8mb4 (${sport.toUpperCase()})...`);
    await db.query(
      `ALTER TABLE map_team_players CONVERT TO CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci`
    );
    console.log(`✓ Done for ${sport.toUpperCase()}`);
  }
  console.log('🎉 Migration finished.');
  process.exit(0);
}

run().catch(err => {
  console.error('\n❌ Migration failed:', err.message);
  process.exit(1);
});
