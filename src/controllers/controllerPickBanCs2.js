// src/controllers/controllerPickBanCs2.js

import { getDbBySport } from '../utils/dbUtils.js';

export async function getPickBanCs2(fixtureId) {
  const db = getDbBySport('cs2');

  try {
    const [rows] = await db.query(
      `SELECT \`order\`, team_id, map_name, type FROM cs2_pick_ban WHERE fixture_id = ? ORDER BY \`order\` ASC`,
      [fixtureId]
    );

    return {
      fixtureId: Number(fixtureId),
      pickBan: rows.map(row => ({
        order: row.order,
        teamId: row.team_id,
        mapName: row.map_name,
        pickOrBan: row.type,
      })),
    };
  } catch (error) {
    console.error(`❌ Error al obtener cs2_pick_ban para fixture ${fixtureId}:`, error.message);
    return { fixtureId: Number(fixtureId), pickBan: [] };
  }
}
