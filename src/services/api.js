// HTTP client for the FastAPI backend (backend/app/schemas.py is the server-side source of truth).
// Every function returns a Promise and accepts { signal } so pages can cancel stale requests.

/**
 * @typedef {'AWPer' | 'Rifler' | 'Entry Fragger' | 'Support' | 'IGL'} PlayerRole
 *
 * @typedef {object} Player Primary entity (153 records).
 * @property {string} id
 * @property {string} nickname
 * @property {string} firstName
 * @property {string} lastName
 * @property {string} nationality
 * @property {number} age
 * @property {PlayerRole} role
 * @property {string | null} teamId  Team.id, or null for free agents.
 * @property {'active' | 'free-agent'} status
 * @property {number} rating  0–3
 * @property {string} image
 * @property {object | null} [provenance]  Source of real-world roster data, when known.
 *
 * @typedef {object} PlayerDirectoryPage  GET /players/directory
 * @property {Player[]} items
 * @property {number} total  Matching players across all pages.
 * @property {number} page
 * @property {number} pageSize
 *
 * @typedef {object} PlayerDirectoryOptions  GET /players/directory/options (values for filter selects)
 * @property {string[]} countries
 * @property {PlayerRole[]} roles
 * @property {{ id: string, name: string }[]} teams
 *
 * @typedef {object} Team
 * @property {string} id
 * @property {string} name
 * @property {string} country
 * @property {number} ranking
 * @property {string} logo
 * @property {string} description
 * @property {string[]} playerIds  Player.id values.
 *
 * @typedef {object} News
 * @property {string} id
 * @property {string} title
 * @property {string} summary
 * @property {string} content
 * @property {string} category
 * @property {string} image
 * @property {string} publishedAt  ISO date
 * @property {string | null} relatedTeamId
 *
 * @typedef {object} Match
 * @property {string} id
 * @property {string} team1Id
 * @property {string} team2Id
 * @property {string} tournamentId
 * @property {string} startTime  ISO date
 * @property {'upcoming' | 'completed'} status
 * @property {number | null} score1
 * @property {number | null} score2
 * @property {boolean} featured
 *
 * @typedef {object} Tournament
 * @property {string} id
 * @property {string} name
 * @property {string} location
 * @property {string} startDate
 * @property {string} endDate
 * @property {'upcoming' | 'ongoing' | 'completed'} status
 * @property {number} prizePool  USD
 * @property {string} image
 *
 * @typedef {object} RosterMember
 * @property {string} id  Player.id
 * @property {string} nickname
 * @property {PlayerRole} role
 *
 * @typedef {object} Roster Secondary entity: a private lineup owned by one Firebase user (max 5 players).
 * @property {string} id
 * @property {string} name  1–80 characters
 * @property {string | null} description  up to 500 characters
 * @property {RosterMember[]} members
 *
 * @typedef {object} Profile  GET /me (requires a Firebase ID token)
 * @property {string} uid
 * @property {string} email
 *
 * @template T
 * @typedef {object} DirectoryPage  One page of a server-side directory (teams, matches, tournaments).
 * @property {T[]} items
 * @property {number} total
 * @property {number} page
 * @property {number} pageSize
 *
 * @typedef {{ signal?: AbortSignal }} RequestOptions
 */

/** Error with a machine-readable code (NOT_FOUND, ROSTER_FULL, NETWORK_ERROR, OFFLINE, ...). */
export class ApiError extends Error {
  constructor(message, code, status = 0, details = []) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

function baseUrl() {
  // The process fallback allows Node integration tests to use isolated test servers.
  const configured = import.meta.env?.VITE_API_BASE_URL ?? globalThis.process?.env?.VITE_API_BASE_URL ?? '';
  return configured.replace(/\/+$/, '');
}

async function request(path, { signal, method = 'GET', body, token } = {}) {
  let response;
  try {
    response = await fetch(baseUrl() + '/api' + path, {
      method, signal, credentials: 'omit',
      headers: {
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    });
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    throw new ApiError('Cannot reach the server. Check that the backend is running and try again.', 'NETWORK_ERROR');
  }
  let data;
  try { data = await response.json(); }
  catch (error) {
    if (error.name === 'AbortError') throw error;
    throw new ApiError('The server returned an invalid response.', 'INVALID_RESPONSE', response.status);
  }
  if (!response.ok) {
    const detail = data.detail;
    const message = typeof detail === 'string' ? detail : detail?.message;
    throw new ApiError(message || 'The request failed. Please try again.', detail?.code || 'HTTP_ERROR', response.status, detail?.errors || []);
  }
  return data;
}

function getById(collection, id, options) {
  if (typeof id !== 'string' || !id.trim()) return Promise.reject(new ApiError('ID must be a non-empty string.', 'INVALID_ID'));
  return request('/' + collection + '/' + encodeURIComponent(id), options);
}

/** @type {(options?: RequestOptions) => Promise<Player[]>} */
export const getPlayers = (options) => request('/players', options);
/**
 * Values for the filter selects. Pass status ('active' | 'free-agent') to list only countries and roles
 * that have players with that status.
 * @type {(options?: RequestOptions, status?: string) => Promise<PlayerDirectoryOptions>}
 */
export const getPlayerDirectoryOptions = (options, status = '') => request(
  '/players/directory/options' + (status ? '?status=' + encodeURIComponent(status) : ''), options,
);
/**
 * Server-side search, 5 filters, sorting and pagination.
 * Query params: q, country, team, role, status, age, sort, page, pageSize.
 * @type {(query: string, options?: RequestOptions) => Promise<PlayerDirectoryPage>}
 */
export const getPlayerDirectory = (query, options) => request('/players/directory' + (query ? '?' + query : ''), options);
/** @type {(id: string, options?: RequestOptions) => Promise<Player>} */
export const getPlayerById = (id, options) => getById('players', id, options);
/** @type {(options?: RequestOptions) => Promise<Team[]>} */
export const getTeams = (options) => request('/teams', options);
/** @type {(options?: RequestOptions) => Promise<{ countries: string[] }>} */
export const getTeamDirectoryOptions = (options) => request('/teams/directory/options', options);
/**
 * Server-side team search. Query params: q, country, sort (ranking | name-asc | name-desc), page, pageSize.
 * @type {(query: string, options?: RequestOptions) => Promise<DirectoryPage<Team>>}
 */
export const getTeamDirectory = (query, options) => request('/teams/directory' + (query ? '?' + query : ''), options);
/** @type {(id: string, options?: RequestOptions) => Promise<Team>} */
export const getTeamById = (id, options) => getById('teams', id, options);
/** @type {(options?: RequestOptions) => Promise<News[]>} */
export const getNews = (options) => request('/news', options);
/** @type {(id: string, options?: RequestOptions) => Promise<News>} */
export const getNewsById = (id, options) => getById('news', id, options);
/** @type {(options?: RequestOptions) => Promise<Match[]>} */
export const getMatches = (options) => request('/matches', options);
/**
 * Server-side match list. Query params: status (upcoming | completed), tournament, team,
 * sort (date-asc | date-desc), page, pageSize.
 * @type {(query: string, options?: RequestOptions) => Promise<DirectoryPage<Match>>}
 */
export const getMatchDirectory = (query, options) => request('/matches/directory' + (query ? '?' + query : ''), options);
/** @type {(id: string, options?: RequestOptions) => Promise<Match>} */
export const getMatchById = (id, options) => getById('matches', id, options);
/** @type {(options?: RequestOptions) => Promise<Tournament[]>} */
export const getTournaments = (options) => request('/tournaments', options);
/**
 * Server-side tournament list. Query params: status (upcoming | ongoing | completed),
 * sort (date-asc | date-desc | prize-desc), page, pageSize.
 * @type {(query: string, options?: RequestOptions) => Promise<DirectoryPage<Tournament>>}
 */
export const getTournamentDirectory = (query, options) => request('/tournaments/directory' + (query ? '?' + query : ''), options);
/** @type {(id: string, options?: RequestOptions) => Promise<Tournament>} */
export const getTournamentById = (id, options) => getById('tournaments', id, options);

/** @type {(token: string, options?: RequestOptions) => Promise<Profile>} */
export const getProfile = (token, options) => request('/me', { ...options, token });

const rosterPath = (id) => '/rosters/' + encodeURIComponent(id);

// Roster endpoints are private: the backend verifies the token and returns only the owner's rosters.
/** @type {(token: string, options?: RequestOptions) => Promise<Roster[]>} */
export const getRosters = (token, options) => request('/rosters', { ...options, token });
/** @type {(id: string, token: string, options?: RequestOptions) => Promise<Roster>} */
export const getRoster = (id, token, options) => getById('rosters', id, { ...options, token });
/** @type {(body: { name: string, description: string | null }, token: string) => Promise<Roster>} */
export const createRoster = (body, token) => request('/rosters', { method: 'POST', body, token });
/** @type {(id: string, body: { name?: string, description?: string | null }, token: string) => Promise<Roster>} */
export const updateRoster = (id, body, token) => request(rosterPath(id), { method: 'PATCH', body, token });
/** @type {(id: string, token: string) => Promise<{ success: true }>} */
export const deleteRoster = (id, token) => request(rosterPath(id), { method: 'DELETE', token });
/**
 * Custom business operation: assign a player to a roster (409 ROSTER_FULL / DUPLICATE_MEMBER).
 * @type {(id: string, playerId: string, token: string) => Promise<Roster>}
 */
export const addRosterMember = (id, playerId, token) => request(rosterPath(id) + '/members', {
  method: 'POST', body: { playerId }, token,
});
/** @type {(id: string, playerId: string, token: string) => Promise<Roster>} */
export const removeRosterMember = (id, playerId, token) => request(
  rosterPath(id) + '/members/' + encodeURIComponent(playerId), { method: 'DELETE', token },
);
