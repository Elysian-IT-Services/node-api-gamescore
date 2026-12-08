// src/controllers/fixtureStreamsController.js

import { getDbBySport } from '../utils/dbUtils.js';

export async function getFixtureStreams(req, res) {
  const fixtureId = req.params.fixtureId;
  const sport = req.query.sport || 'cs2';
  const db = getDbBySport(sport);

  if (!fixtureId) {
    return res.status(400).json({ error: 'fixtureId parameter is required' });
  }

  try {
    const [rows] = await db.query(
      `SELECT stream_name, language, url FROM fixture_streams WHERE fixture_id = ?`,
      [fixtureId]
    );

    res.json({
      fixtureId: Number(fixtureId),
      streams: rows.map(row => ({
        streamName: row.stream_name,
        language: row.language,
        url: row.url,
      })),
    });
  } catch (err) {
    console.error('Error en getFixtureStreams:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
}
