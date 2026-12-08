import { getDbBySport } from './src/utils/dbUtils.js';

const SPORTS = ['cs2', 'lol', 'dota2'];

async function createFixtureLineupTable() {
  for (const sport of SPORTS) {
    const db = getDbBySport(sport);

    console.log(`🛠️ Creando fixture_lineup en la DB de ${sport}...`);

    await db.query(`
      CREATE TABLE IF NOT EXISTS fixture_lineup (
        id BIGINT AUTO_INCREMENT PRIMARY KEY,
        fixture_id BIGINT,
        team_id BIGINT,
        player_id BIGINT,
        player_name VARCHAR(255),
        slot TINYINT,
        lineup_status VARCHAR(20),
        UNIQUE KEY uq_fixture_lineup (fixture_id, team_id, slot)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci
    `);

    console.log(`✅ fixture_lineup lista en ${sport}.`);
  }

  process.exit(0);
}

createFixtureLineupTable().catch((error) => {
  console.error('❌ Error creando fixture_lineup:', error.message);
  process.exit(1);
});
