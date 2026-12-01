import './helpers/backendFixture.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { getTeams, getPlayers, getTeamDirectory, getTeamDirectoryOptions } from '../src/services/api.js';
import { getTeamRoster } from '../src/utils/teamDirectory.js';
import { writeQuery } from '../src/utils/directoryQuery.js';

// Same fields as the Teams page, so the test sends exactly what the page sends.
const FIELDS = {
  q: { default: '' }, country: { default: '' }, sort: { default: 'ranking' }, page: { default: 1 }, pageSize: { default: 10 },
};
const directory = (values = {}) => getTeamDirectory(writeQuery(values, FIELDS, true));

test('team directory: server-side search, country filter, sorting, pagination, combined controls', async () => {
  const pages = await Promise.all([1, 2, 3].map((page) => directory({ page })));
  assert.deepEqual(pages.map((result) => result.items.length), [10, 10, 4]);
  assert.equal(pages[0].total, 24);
  assert.equal(new Set(pages.flatMap((result) => result.items.map((team) => team.id))).size, 24);

  assert.equal((await directory({ q: 'VITAL' })).items[0].name, 'Vitality');
  assert.equal((await directory({ q: 'no-such-team' })).total, 0);

  const { countries } = await getTeamDirectoryOptions();
  const teams = await getTeams();
  assert.deepEqual(countries, [...new Set(teams.map((team) => team.country))].sort());
  for (const country of countries) {
    assert.ok((await directory({ country, pageSize: 50 })).items.every((team) => team.country === country));
  }
  for (const sort of ['ranking', 'name-asc', 'name-desc']) {
    const { items } = await directory({ sort, pageSize: 50 });
    items.slice(1).forEach((team, index) => {
      if (sort === 'ranking') assert.ok(items[index].ranking <= team.ranking);
      else if (sort === 'name-asc') assert.ok(items[index].name.toLowerCase() <= team.name.toLowerCase());
      else assert.ok(items[index].name.toLowerCase() >= team.name.toLowerCase());
    });
  }
  const combined = await directory({ q: 'i', country: 'Brazil', sort: 'name-desc', page: 3 });
  assert.deepEqual(combined.items.map((team) => team.name), ['paiN', 'Imperial', 'FURIA']);
  assert.equal(combined.page, 1); // an out-of-range page is clamped by the server
});

test('every team roster resolves exactly its related players, and empty rosters work', async () => {
  const [teams, players] = await Promise.all([getTeams(), getPlayers()]);
  for (const team of teams) {
    const roster = getTeamRoster(team, players);
    assert.equal(roster.length, 5);
    assert.deepEqual(roster.map((player) => player.id), team.playerIds);
    assert.ok(roster.every((player) => player.teamId === team.id && player.status === 'active'));
  }
  assert.deepEqual(getTeamRoster({ id: 'empty', playerIds: [] }, players), []);
});
