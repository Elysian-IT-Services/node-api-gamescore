// src/inserts/insertFixtureLineup.js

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

async function fetchLineupData(fixtureId) {
  try {
    const response = await axios.get(
      `${API_URL}/fixtures/${fixtureId}/lineup`,
      { headers: { Authorization: AUTH_TOKEN } }
    );

    const teams = response.data?.teams;
    if (!Array.isArray(teams)) return [];

    const lineupStatus = response.data?.lineupStatus ?? '';
    const rows = [];

    for (const team of teams) {
      const players = Array.isArray(team?.players) ? team.players : [];
      players.forEach((player, slot) => {
        if (!player?.id) return;
        rows.push([
          fixtureId,
          team.teamId ?? 0,
          player.id,
          player.name ?? '',
          slot,
          lineupStatus,
        ]);
      });
    }

    return rows;
  } catch (error) {
    if (error.response?.status === 404) {
      // 404 significa que no hay lineup para este fixture, no es un error crítico
      return [];
    }
    console.error(`[ERROR] Fixture ${fixtureId}:`, error.message);
    return [];
  }
}

async function insertLineup(db, rows) {
  if (!rows.length) return;

  const query = `
    INSERT INTO fixture_lineup (
      fixture_id, team_id, player_id, player_name, slot, lineup_status
    )
    VALUES ?
    ON DUPLICATE KEY UPDATE
      player_id = VALUES(player_id),
      player_name = VALUES(player_name),
      lineup_status = VALUES(lineup_status)
  `;

  await db.query(query, [rows]);
}

export async function processFixtureLineup(sport = 'cs2', data) {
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
    console.log(`⚠️ No fixture IDs for ${sport}. Lineup skipped.`);
    return;
  }

  console.log(`🧑‍🤝‍🧑 Lineup processing ${fixtureIds.length} fixtures (${sport.toUpperCase()})`);

  for (const fixtureId of fixtureIds) {
    try {
      const rows = await fetchLineupData(fixtureId);
      await insertLineup(db, rows);
    } catch (err) {
      console.error(`❌ Lineup failed for fixture ${fixtureId}:`, err.message);
    }
  }

  console.log(`✓ Lineup finished for ${sport.toUpperCase()}`);
}
