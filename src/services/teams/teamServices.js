// src/services/teams/teamServices.js

import { getDbBySport } from '../../utils/dbUtils.js';

// Return paginated teams with optional filters: id, name
export const findAll = async ({
  page = 1,
  limit,
  filters = {},
  sport = 'cs2'
} = {}) => {
  const db = getDbBySport(sport);

  const conditions = [];
  const params = [];

  // Filters
  if (filters.id !== undefined && filters.id !== '') {
    conditions.push('id = ?');
    params.push(filters.id);
  }

  if (filters.name) {
    conditions.push('`name` LIKE ?');
    params.push(`%${filters.name}%`);
  }

  // Always filter by sport (participants.sport)
  if (sport) {
    conditions.push('sport = ?');
    params.push(sport);
  }

  // Build WHERE clause once
  const whereClause = conditions.length
    ? ` WHERE ${conditions.join(' AND ')}`
    : '';

  // 🚨 LIMIT = -1 → return all rows (no pagination)
  if (limit === -1) {
    const query = `
      SELECT *
      FROM participants
      ${whereClause}
      ORDER BY id DESC
    `;

    const [rows] = await db.execute(query, params);

    return {
      data: rows,
      pagination: {
        currentPage: 1,
        itemsPerPage: rows.length,
        totalItems: rows.length,
        totalPages: 1
      }
    };
  }

  // Normal pagination
  const itemsPerPage =
    Number.isInteger(limit) && limit > 0 ? limit : 50;

  const safePage =
    Number.isInteger(page) && page > 0 ? page : 1;

  const offset = (safePage - 1) * itemsPerPage;

  const countQuery = `
    SELECT COUNT(*) as total
    FROM participants
    ${whereClause}
  `;

  const [[{ total }]] = await db.execute(countQuery, params);

  const dataQuery = `
    SELECT *
    FROM participants
    ${whereClause}
    ORDER BY id DESC
    LIMIT ${itemsPerPage}
    OFFSET ${offset}
  `;

  const [rows] = await db.execute(dataQuery, params);

  const totalPages = Math.ceil(total / itemsPerPage);

  return {
    data: rows,
    pagination: {
      currentPage: safePage,
      itemsPerPage,
      totalItems: total,
      totalPages
    }
  };
};

export const findById = async (id, sport = 'cs2') => {
  const db = getDbBySport(sport);

  const [rows] = await db.execute(
    'SELECT * FROM participants WHERE id = ? AND sport = ? LIMIT 1',
    [id, sport]
  );

  return rows && rows.length ? rows[0] : null;
};

// Last N decided fixtures for a team (W/L/D + opponent), computed entirely
// from fixtures already stored locally — no GSK call needed, unlike
// streams/lineup/pick-ban.
//
// Filters on status, not winner_id: for cs2, status/end_time/scores are
// written by the live pipeline (live-data-updater.js) while winner_id/tie
// are written by a separate batch job (insertOnlyOtherFixtures.js) on its
// own schedule, so a fixture can already be 'Ended' with a real score while
// winner_id is still null. 'Cancelled' is excluded — no result to show.
export const getTeamForm = async (teamId, sport = 'cs2', limit = 5) => {
  const db = getDbBySport(sport);
  const safeLimit = Number.isInteger(limit) && limit > 0 ? limit : 5;

  const [rows] = await db.query(
    `SELECT id, competition_id, competition_name, start_time, end_time, winner_id, status,
            participants0_id, participants0_name, participants0_score,
            participants1_id, participants1_name, participants1_score
     FROM fixtures
     WHERE (participants0_id = ? OR participants1_id = ?)
       AND status IN ('Ended', 'Forfeited')
     ORDER BY COALESCE(end_time, start_time) DESC
     LIMIT ${safeLimit}`,
    [teamId, teamId]
  );

  return rows.map(row => {
    const isTeam0 = String(row.participants0_id) === String(teamId);
    const opponent = isTeam0
      ? { id: row.participants1_id, name: row.participants1_name }
      : { id: row.participants0_id, name: row.participants0_name };
    const teamScore = isTeam0 ? row.participants0_score : row.participants1_score;
    const opponentScore = isTeam0 ? row.participants1_score : row.participants0_score;

    // Prefer comparing scores directly — reliable even when winner_id hasn't
    // caught up yet. Only fall back to winner_id when scores tie or are
    // missing (e.g. a 0-0 forfeit), since GSK can record a winner there
    // with no real score.
    const hasScores = teamScore !== null && teamScore !== '' && opponentScore !== null && opponentScore !== '';
    const teamScoreNum = hasScores ? Number(teamScore) : NaN;
    const opponentScoreNum = hasScores ? Number(opponentScore) : NaN;

    let result;
    if (hasScores && teamScoreNum !== opponentScoreNum) {
      result = teamScoreNum > opponentScoreNum ? 'W' : 'L';
    } else if (row.winner_id) {
      result = String(row.winner_id) === String(teamId) ? 'W' : 'L';
    } else {
      result = 'D';
    }

    return {
      fixtureId: row.id,
      competitionId: row.competition_id,
      competitionName: row.competition_name,
      status: row.status,
      endTime: row.end_time,
      result,
      teamScore,
      opponentScore,
      opponent,
    };
  });
};
