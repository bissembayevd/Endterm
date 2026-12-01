// Business logic for the secondary entity (user rosters). No React here: hooks and pages use it,
// and it can be tested without rendering components.
import {
  ApiError, addRosterMember, createRoster, deleteRoster, getRoster, getRosters, removeRosterMember, updateRoster,
} from './api.js';
import { ROSTER_CAPACITY } from '../utils/rosterStats.js';

export const ROSTER_NAME_MAX = 80;
export const ROSTER_DESCRIPTION_MAX = 500;

/**
 * Trims and validates roster form input (same limits as the backend schema).
 * @param {{ name?: string, description?: string | null }} input
 * @returns {{ values: { name: string, description: string | null }, errors: Record<string, string> }}
 */
export function normalizeRosterInput({ name = '', description = '' } = {}) {
  const values = { name: name.trim(), description: description?.trim() || null };
  const errors = {};
  if (!values.name) errors.name = 'Enter a roster name.';
  else if (values.name.length > ROSTER_NAME_MAX) errors.name = `Use at most ${ROSTER_NAME_MAX} characters.`;
  if (values.description && values.description.length > ROSTER_DESCRIPTION_MAX) {
    errors.description = `Use at most ${ROSTER_DESCRIPTION_MAX} characters.`;
  }
  return { values, errors };
}

/**
 * Explains why a player cannot join a roster, or returns null when the player can be added.
 * The backend enforces the same rules; this lets the UI explain them before a request is sent.
 */
export function rosterAddProblem(roster, playerId) {
  if (roster.members.some((member) => member.id === playerId)) return 'Already on this roster';
  if (roster.members.length >= ROSTER_CAPACITY) return 'Roster is full';
  return null;
}

function validationError(errors) {
  return new ApiError(Object.values(errors).join(' '), 'VALIDATION_ERROR', 0,
    Object.entries(errors).map(([field, message]) => ({ field, message })));
}

/**
 * Roster operations for one signed-in Firebase user. Every request sends a fresh ID token,
 * and the backend only returns rosters owned by that token's uid.
 * @param {{ getIdToken: () => Promise<string> }} user
 */
export function createRosterService(user) {
  const token = () => user.getIdToken();
  return {
    list: async (options) => getRosters(await token(), options),
    get: async (rosterId, options) => getRoster(rosterId, await token(), options),
    async create(input) {
      const { values, errors } = normalizeRosterInput(input);
      if (Object.keys(errors).length) throw validationError(errors);
      return createRoster(values, await token());
    },
    async update(rosterId, input) {
      const { values, errors } = normalizeRosterInput(input);
      if (Object.keys(errors).length) throw validationError(errors);
      return updateRoster(rosterId, values, await token());
    },
    remove: async (rosterId) => deleteRoster(rosterId, await token()),
    addPlayer: async (rosterId, playerId) => addRosterMember(rosterId, playerId, await token()),
    removePlayer: async (rosterId, playerId) => removeRosterMember(rosterId, playerId, await token()),
  };
}
