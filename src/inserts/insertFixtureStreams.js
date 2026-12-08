// src/inserts/insertFixtureStreams.js

import dotenv from 'dotenv';
import axios from 'axios';
import { getDbBySport } from '../utils/dbUtils.js';

dotenv.config();

const API_URL = process.env.GAME_SCORE_API;
const AUTH_TOKEN = `Bearer ${process.env.GAME_SCORE_APIKEY}`;

async function getFixtureIds(db, sport) {
  const [rows] = await db.query(
    `SELECT id FROM fixtures WHERE sport_alias = ?`,
    [sport]
  );
  return rows.map(row => row.id);
}

async function fetchStreamsData(fixtureId) {
  try {
    const response = await axios.get(
      `${API_URL}/fixtures/${fixtureId}/streams`,
      { headers: { Authorization: AUTH_TOKEN } }
    );

    const streams = response.data?.streams;
    if (!Array.isArray(streams)) return [];

    return streams
      .filter(stream => stream?.url)
      .map(stream => [
        fixtureId,
        stream.streamName ?? '',
        stream.language ?? '',
        stream.url,
      ]);
  } catch (error) {
    if (error.response?.status === 404) {
      // 404 significa que no hay streams para este fixture, no es un error crítico
      return [];
    }
    console.error(`[ERROR] Fixture ${fixtureId}:`, error.message);
    return [];
  }
}

async function insertStreams(db, streams) {
  if (!streams.length) return;

  const query = `
    INSERT INTO fixture_streams (
      fixture_id, stream_name, language, url
    )
    VALUES ?
    ON DUPLICATE KEY UPDATE
      url = VALUES(url)
  `;

  await db.query(query, [streams]);
}

export async function processFixtureStreams(sport = 'cs2', data) {
  const db = getDbBySport(sport);
  let fixtureIds = [];

  if (Array.isArray(data)) {
    fixtureIds = data;
  } else if (data && typeof data === 'object') {
    fixtureIds = Array.isArray(data[sport]) ? data[sport] : [];
  } else {
    fixtureIds = await getFixtureIds(db, sport);
  }

  if (!fixtureIds.length) {
    console.log(`⚠️ No fixture IDs for ${sport}. Streams skipped.`);
    return;
  }

  console.log(`📡 Streams processing ${fixtureIds.length} fixtures (${sport.toUpperCase()})`);

  for (const fixtureId of fixtureIds) {
    try {
      const streams = await fetchStreamsData(fixtureId);
      await insertStreams(db, streams);
    } catch (err) {
      console.error(`❌ Streams failed for fixture ${fixtureId}:`, err.message);
    }
  }

  console.log(`✓ Streams finished for ${sport.toUpperCase()}`);
}
