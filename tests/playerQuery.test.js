import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readPlayerQuery, writePlayerQuery } from '../src/utils/playerQuery.js';

test('directory query preserves five filters and produces a stable API key', () => {
  const sources = [
    'q=+Apex+&country=Portugal&team=team-02&role=IGL&status=active&age=19-24&sort=age-asc&page=2&pageSize=20',
    'pageSize=20&sort=age-asc&age=19-24&role=IGL&team=team-02&country=Portugal&status=active&page=2&q=Apex',
  ];
  const [a, b] = sources.map((value) => readPlayerQuery(new URLSearchParams(value)));
  assert.equal(writePlayerQuery(a, true), writePlayerQuery(b, true));
  assert.deepEqual(readPlayerQuery(new URLSearchParams(writePlayerQuery(a))), a);
});

test('invalid controls fall back to the default query', () => {
  const query = readPlayerQuery(new URLSearchParams('sort=unknown&age=-1&status=unknown&page=-2&pageSize=100'));
  assert.equal(writePlayerQuery(query), '');
  assert.equal(writePlayerQuery(query, true), 'sort=rating-desc&page=1&pageSize=10');
});
