import { getDbBySport } from './src/utils/dbUtils.js';

const SPORTS = ['cs2', 'lol', 'dota2'];

async function createFixtureStreamsTable() {
  for (const sport of SPORTS) {
    const db = getDbBySport(sport);

    console.log(`🛠️ Creando fixture_streams en la DB de ${sport}...`);

    await db.query(`
      CREATE TABLE IF NOT EXISTS fixture_streams (
        id BIGINT AUTO_INCREMENT PRIMARY KEY,
        fixture_id BIGINT,
        stream_name VARCHAR(255),
        language VARCHAR(20),
        url VARCHAR(500),
        UNIQUE KEY uq_fixture_streams (fixture_id, stream_name, language)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci
    `);

    console.log(`✅ fixture_streams lista en ${sport}.`);
  }

  process.exit(0);
}

createFixtureStreamsTable().catch((error) => {
  console.error('❌ Error creando fixture_streams:', error.message);
  process.exit(1);
});
