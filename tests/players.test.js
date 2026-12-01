import './helpers/backendFixture.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { getPlayerDirectory } from '../src/services/api.js';
import { writePlayerQuery } from '../src/utils/playerQuery.js';

// Same query shape as the Free agents page: status=free-agent plus search/filters/sort/page.
const freeAgents = (changes = {}) => getPlayerDirectory(writePlayerQuery({
  q: '', country: '', team: '', role: '', status: 'free-agent', age: '', sort: 'rating-desc', page: 1, pageSize: 10, ...changes,
}, true));

test('free agents: server-side status filter, search, country/role filters, sorting and pagination', async () => {
  const all = await freeAgents({ pageSize: 50 });
  assert.equal(all.total, 30);
  assert.ok(all.items.every((player) => player.status === 'free-agent' && player.teamId === null));

  const pages = await Promise.all([1, 2, 3].map((page) => freeAgents({ page })));
  assert.deepEqual(pages.map((result) => result.items.length), [10, 10, 10]);
  assert.equal(new Set(pages.flatMap((result) => result.items.map((player) => player.id))).size, 30);

  const sample = all.items[0];
  const search = await freeAgents({ q: ` ${sample.nickname.toUpperCase()} `.trim() });
  assert.ok(search.items.some((player) => player.id === sample.id));

  for (const sort of ['rating-desc', 'rating-asc', 'nickname-asc']) {
    const { items } = await freeAgents({ sort, pageSize: 50 });
    items.slice(1).forEach((player, index) => {
      if (sort === 'nickname-asc') assert.ok(items[index].nickname.toLowerCase() <= player.nickname.toLowerCase());
      else if (sort === 'rating-asc') assert.ok(items[index].rating <= player.rating);
      else assert.ok(items[index].rating >= player.rating);
    });
  }

  const combined = await freeAgents({ country: sample.nationality, role: sample.role });
  assert.ok(combined.items.some((player) => player.id === sample.id));
  assert.ok(combined.items.every((player) => player.nationality === sample.nationality && player.role === sample.role));
  assert.equal((await freeAgents({ q: 'nonexistent-player' })).total, 0);
});
