// src/controllers/fixtureLineupController.js

import { getDbBySport } from '../utils/dbUtils.js';

export async function getFixtureLineup(req, res) {
  const fixtureId = req.params.fixtureId;
  const sport = req.query.sport || 'cs2';
  const db = getDbBySport(sport);

  if (!fixtureId) {
    return res.status(400).json({ error: 'fixtureId parameter is required' });
  }

  try {
    const [rows] = await db.query(
      `SELECT team_id, player_id, player_name, slot, lineup_status
       FROM fixture_lineup
       WHERE fixture_id = ?
       ORDER BY team_id, slot`,
      [fixtureId]
    );

    const teamsById = {};
    let lineupStatus = '';

    for (const row of rows) {
      lineupStatus = row.lineup_status || lineupStatus;
      if (!teamsById[row.team_id]) {
        teamsById[row.team_id] = { teamId: row.team_id, players: [] };
      }
      teamsById[row.team_id].players.push({ id: row.player_id, name: row.player_name });
    }

    res.json({
      fixtureId: Number(fixtureId),
      teams: Object.values(teamsById),
      lineupStatus,
    });
  } catch (err) {
    console.error('Error en getFixtureLineup:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
}
