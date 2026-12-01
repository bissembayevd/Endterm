import assert from 'node:assert/strict';
import { test } from 'node:test';
import { rosterFill, summarizeRosters } from '../src/utils/rosterStats.js';

test('roster dashboard counts filled and available slots across all categories', () => {
  const player = { id: 'shared', role: 'IGL' };
  const empty = { members: [] };
  const partial = { members: [player, { role: 'Rifler' }] };
  const full = { members: [player, { role: 'Rifler' }, {}, { role: null }, { role: '  ' }] };
  assert.deepEqual([empty, partial, full].map(rosterFill), ['empty', 'partial', 'full']);
  assert.deepEqual(summarizeRosters([empty, partial, full]), {
    total: 3, full: 1, occupied: 7, available: 8,
    fill: { empty: 1, partial: 1, full: 1 },
    roles: [['Unknown', 3], ['IGL', 2], ['Rifler', 2]],
  });

  const afterRemoval = summarizeRosters([empty, partial, { members: full.members.slice(1) }]);
  assert.equal(afterRemoval.full, 0);
  assert.equal(afterRemoval.occupied, 6);
  assert.equal(afterRemoval.available, 9);
  assert.deepEqual(afterRemoval.fill, { empty: 1, partial: 2, full: 0 });
});

test('empty accounts have zero totals and no role assignments', () => {
  assert.deepEqual(summarizeRosters([]), {
    total: 0, full: 0, occupied: 0, available: 0,
    fill: { empty: 0, partial: 0, full: 0 }, roles: [],
  });
});
