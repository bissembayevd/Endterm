import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { createRosterService, normalizeRosterInput, rosterAddProblem } from '../src/services/rosters.js';

const realFetch = globalThis.fetch;
afterEach(() => { globalThis.fetch = realFetch; });

// Records every request and answers with the given JSON body.
function stubFetch(body = {}, status = 200) {
  const calls = [];
  globalThis.fetch = async (url, init) => {
    calls.push({ url, ...init });
    return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
  };
  return calls;
}

const user = { getIdToken: async () => 'token-123' };

test('roster input is trimmed, empty descriptions become null, and limits are enforced', () => {
  assert.deepEqual(normalizeRosterInput({ name: '  Main five ', description: '   ' }),
    { values: { name: 'Main five', description: null }, errors: {} });
  assert.equal(normalizeRosterInput({ name: '   ' }).errors.name, 'Enter a roster name.');
  assert.ok(normalizeRosterInput({ name: 'x'.repeat(81) }).errors.name);
  assert.ok(normalizeRosterInput({ name: 'ok', description: 'x'.repeat(501) }).errors.description);
});

test('a player cannot be added twice or to a full roster', () => {
  const member = (id) => ({ id, nickname: id, role: 'Rifler' });
  assert.equal(rosterAddProblem({ members: [member('a')] }, 'b'), null);
  assert.equal(rosterAddProblem({ members: [member('a')] }, 'a'), 'Already on this roster');
  assert.equal(rosterAddProblem({ members: ['a', 'b', 'c', 'd', 'e'].map(member) }, 'f'), 'Roster is full');
});

test('service sends the user token, method, path and body for each operation', async () => {
  const calls = stubFetch({ id: 'r1', members: [] });
  const service = createRosterService(user);
  await service.list();
  await service.create({ name: ' Mix ', description: '' });
  await service.update('r1', { name: 'Renamed' });
  await service.addPlayer('r1', 'player-7');
  await service.removePlayer('r1', 'player/7');
  await service.remove('r1');

  assert.deepEqual(calls.map(({ method, url }) => `${method} ${url}`), [
    'GET /api/rosters',
    'POST /api/rosters',
    'PATCH /api/rosters/r1',
    'POST /api/rosters/r1/members',
    'DELETE /api/rosters/r1/members/player%2F7',
    'DELETE /api/rosters/r1',
  ]);
  assert.ok(calls.every((call) => call.headers.Authorization === 'Bearer token-123'));
  assert.deepEqual(JSON.parse(calls[1].body), { name: 'Mix', description: null });
  assert.deepEqual(JSON.parse(calls[3].body), { playerId: 'player-7' });
});

test('invalid input is rejected before any request is sent', async () => {
  const calls = stubFetch();
  await assert.rejects(createRosterService(user).create({ name: '  ' }), { code: 'VALIDATION_ERROR' });
  assert.equal(calls.length, 0);
});

test('backend errors (for example a full roster) reach the caller with their code', async () => {
  stubFetch({ detail: { code: 'ROSTER_FULL', message: 'This roster already has five players.' } }, 409);
  await assert.rejects(createRosterService(user).addPlayer('r1', 'p6'),
    { code: 'ROSTER_FULL', status: 409, message: 'This roster already has five players.' });
});
