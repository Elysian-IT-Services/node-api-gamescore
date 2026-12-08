import { getDbBySport } from './src/utils/dbUtils.js';

async function createCs2PickBanTable() {
  const db = getDbBySport('cs2');

  console.log('🛠️ Creando cs2_pick_ban en la DB de cs2...');

  await db.query(`
    CREATE TABLE IF NOT EXISTS cs2_pick_ban (
      id BIGINT AUTO_INCREMENT PRIMARY KEY,
      fixture_id BIGINT,
      \`order\` INT,
      team_id BIGINT,
      map_name VARCHAR(50),
      type VARCHAR(10),
      UNIQUE KEY uq_cs2_pick_ban (fixture_id, \`order\`)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci
  `);

  console.log('✅ cs2_pick_ban lista en cs2.');
  process.exit(0);
}

createCs2PickBanTable().catch((error) => {
  console.error('❌ Error creando cs2_pick_ban:', error.message);
  process.exit(1);
});
