import './helpers/backendFixture.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getMatches, getTournaments, getMatchById, getTournamentById, getMatchDirectory, getTournamentDirectory,
} from '../src/services/api.js';

const params = (values) => new URLSearchParams(Object.entries(values).map(([key, value]) => [key, String(value)])).toString();
const matchPage = (values) => getMatchDirectory(params({ pageSize: 10, ...values }));
const tournamentPage = (values) => getTournamentDirectory(params({ pageSize: 6, ...values }));

test('match tabs (status), tournament filter, date sorting and pagination run on the server', async () => {
  const upcoming = await matchPage({ status: 'upcoming' });
  const results = await matchPage({ status: 'completed', sort: 'date-desc' });
  assert.equal(upcoming.total, 22);
  assert.equal(results.total, 18);
  assert.deepEqual((await Promise.all([1, 2, 3].map((page) => matchPage({ status: 'upcoming', page })))).map((r) => r.items.length), [10, 10, 2]);
  assert.deepEqual((await Promise.all([1, 2].map((page) => matchPage({ status: 'completed', page })))).map((r) => r.items.length), [10, 8]);

  const allUpcoming = (await matchPage({ status: 'upcoming', pageSize: 50 })).items;
  assert.equal(new Set(allUpcoming.map((match) => match.id)).size, 22);
  assert.ok(allUpcoming.every((match) => match.status === 'upcoming' && match.score1 === null && match.score2 === null));
  assert.ok(results.items.every((match) => match.status === 'completed' && Number.isInteger(match.score1)
    && Number.isInteger(match.score2) && match.score1 !== match.score2));
  for (const sort of ['date-asc', 'date-desc']) {
    const { items } = await matchPage({ status: 'upcoming', sort, pageSize: 50 });
    items.slice(1).forEach((match, index) => assert.ok(sort === 'date-asc'
      ? items[index].startTime <= match.startTime : items[index].startTime >= match.startTime));
  }

  const target = allUpcoming[0];
  const combined = await matchPage({ status: 'upcoming', tournament: target.tournamentId, sort: 'date-desc', page: 3 });
  assert.equal(combined.page, 1);
  assert.ok(combined.items.some((match) => match.id === target.id));
  assert.ok(combined.items.every((match) => match.tournamentId === target.tournamentId));
  assert.equal((await matchPage({ tournament: 'missing' })).total, 0);

  const [matches, tournaments] = await Promise.all([getMatches(), getTournaments()]);
  for (const match of matches) assert.ok(tournaments.some((item) => item.id === match.tournamentId));
});

test('tournament status filter, sorting, pagination and related matches are correct', async () => {
  const [tournaments, matches] = await Promise.all([getTournaments(), getMatches()]);
  assert.equal(tournaments.length, 12);
  const pages = await Promise.all([1, 2].map((page) => tournamentPage({ page })));
  assert.deepEqual(pages.map((result) => result.items.length), [6, 6]);
  assert.equal(new Set(pages.flatMap((result) => result.items.map((item) => item.id))).size, 12);
  for (const sort of ['date-asc', 'date-desc']) {
    const { items } = await tournamentPage({ sort, pageSize: 50 });
    items.slice(1).forEach((item, index) => assert.ok(sort === 'date-asc'
      ? items[index].startDate <= item.startDate : items[index].startDate >= item.startDate));
  }
  for (const status of ['upcoming', 'ongoing', 'completed']) {
    assert.ok((await tournamentPage({ status, pageSize: 50 })).items.every((item) => item.status === status));
  }
  const prizes = (await tournamentPage({ sort: 'prize-desc', pageSize: 50 })).items.map((item) => item.prizePool);
  assert.deepEqual(prizes, [...prizes].sort((a, b) => b - a));

  // The tournament details page asks the server for its related matches.
  for (const tournament of tournaments) {
    const related = await matchPage({ tournament: tournament.id, pageSize: 50 });
    assert.deepEqual(related.items.map((match) => match.id).sort(),
      matches.filter((match) => match.tournamentId === tournament.id).map((match) => match.id).sort());
  }
});

test('competition details resolve API IDs and reject unknown IDs', async () => {
  const [matches, tournaments] = await Promise.all([getMatches(), getTournaments()]);
  assert.deepEqual(await getMatchById(matches[0].id), matches[0]);
  assert.deepEqual(await getTournamentById(tournaments[0].id), tournaments[0]);
  await assert.rejects(getMatchById('missing-match'), { code: 'NOT_FOUND' });
  await assert.rejects(getTournamentById('missing-tournament'), { code: 'NOT_FOUND' });
});
