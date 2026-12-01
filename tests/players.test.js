import './helpers/backendFixture.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { getPlayers } from '../src/services/api.js';
import { getFreeAgents, getPlayerCountries, selectFreeAgents } from '../src/utils/playerDirectory.js';
test('free agents: eligibility, search, country/role filters, sorting and pagination together', async () => {
  const players = await getPlayers();
  const original = JSON.stringify(players);
  const free = getFreeAgents(players);
  assert.equal(free.length, 30);
  assert.equal(getFreeAgents([{ ...free[0], teamId: 'team-01' }, { ...free[0], status: 'active' }]).length, 0);
  assert.deepEqual([1, 2, 3].map((page) => selectFreeAgents(players, { page }).items.length), [10, 10, 10]);
  assert.equal(new Set([1, 2, 3].flatMap((page) => selectFreeAgents(players, { page }).items.map((player) => player.id))).size, 30);
  assert.deepEqual(getPlayerCountries(players), [...new Set(free.map((player) => player.nationality))].sort((a, b) => a.localeCompare(b)));
  assert.equal(selectFreeAgents(players, { search: ` ${free[0].nickname.toUpperCase()} ` }).items[0].id, free[0].id);
  for (const sort of ['rating-desc', 'rating-asc', 'nickname']) {
    const sorted = [1, 2, 3].flatMap((page) => selectFreeAgents(players, { sort, page }).items);
    sorted.slice(1).forEach((player, index) => {
      if (sort === 'nickname') assert.ok(sorted[index].nickname.localeCompare(player.nickname) <= 0);
      else if (sort === 'rating-asc') assert.ok(sorted[index].rating <= player.rating);
      else assert.ok(sorted[index].rating >= player.rating);
    });
  }
  const sample = free[0];
  const combined = selectFreeAgents(players, { search: sample.nickname.slice(0, 3), country: sample.nationality, role: sample.role, sort: 'rating-asc', page: 3 });
  assert.equal(combined.page, 1);
  assert.ok(combined.items.some((player) => player.id === sample.id));
  assert.ok(combined.items.every((player) => player.nationality === sample.nationality && player.role === sample.role));
  assert.equal(selectFreeAgents(players, { search: 'nonexistent-player' }).total, 0);
  assert.deepEqual(selectFreeAgents([]).items, []);
  assert.equal(JSON.stringify(players), original);
});
