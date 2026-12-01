import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

const source = readFileSync(new URL('../scripts/service-worker.js', import.meta.url), 'utf8');
const origin = 'http://127.0.0.1:4173';
const api = 'http://127.0.0.1:18004';

function setup() {
  const handlers = {};
  const stores = new Map();
  const key = (request) => typeof request === 'string' ? request : request.url;
  const caches = {
    async keys() { return [...stores.keys()]; },
    async delete(name) { return stores.delete(name); },
    async open(name) {
      if (!stores.has(name)) stores.set(name, new Map());
      const storage = stores.get(name);
      return {
        async addAll(requests) { for (const request of requests) storage.set(key(request), Response.json({ shell: true })); },
        async put(request, response) { storage.set(key(request), response); },
        async match(request) { return storage.get(key(request))?.clone(); },
        async keys() { return [...storage.keys()]; },
        async delete(request) { return storage.delete(key(request)); },
      };
    },
  };
  const env = { fetch: async () => { throw new Error('offline'); } };
  runInNewContext(source, {
    BUILD: { version: 'test', apiBase: api, files: ['index.html', 'assets/chunk.js'] },
    self: {
      registration: { scope: origin + '/React/' },
      clients: { claim: async () => {} },
      addEventListener: (type, handler) => { handlers[type] = handler; },
    },
    fetch: (...args) => env.fetch(...args), caches, URL, Request, Response,
  });
  return {
    stores, caches, env,
    lifecycle(type) {
      let pending;
      handlers[type]({ waitUntil(value) { pending = value; } });
      return pending;
    },
    request(url, options) {
      let response;
      handlers.fetch({ request: new Request(url, { credentials: 'omit', ...options }), respondWith(result) { response = result; } });
      return response;
    },
  };
}

test('public data uses network first and keeps distinct query URLs', async () => {
  const sw = setup();
  const first = api + '/api/players/directory?country=Finland';
  const second = api + '/api/players/directory?country=Brazil';
  sw.env.fetch = async (request) => Response.json({ result: new URL(request.url).searchParams.get('country') });
  await sw.request(first);
  await sw.request(second);
  sw.env.fetch = async () => { throw new Error('offline'); };
  assert.deepEqual(await (await sw.request(first)).json(), { result: 'Finland' });
  assert.deepEqual(await (await sw.request(second)).json(), { result: 'Brazil' });
  const missing = await sw.request(api + '/api/players/missing-id');
  assert.equal((await missing.json()).detail.code, 'OFFLINE');
  sw.env.fetch = async () => Response.json({ result: 'fresh' });
  assert.deepEqual(await (await sw.request(first)).json(), { result: 'fresh' });
});

test('home and directory data (news, teams, matches, tournaments) stays available offline', async () => {
  const sw = setup();
  const urls = ['/api/news', '/api/matches', '/api/tournaments', '/api/teams', '/api/news/news-001',
    '/api/teams/directory?q=na', '/api/matches/directory?status=completed', '/api/tournaments/directory', '/api/teams/directory/options'].map((path) => api + path);
  sw.env.fetch = async (request) => Response.json({ cached: new URL(request.url).pathname });
  for (const url of urls) await sw.request(url);
  sw.env.fetch = async () => { throw new Error('offline'); };
  for (const url of urls) assert.deepEqual(await (await sw.request(url)).json(), { cached: new URL(url).pathname });
});

test('only successful public responses are stored and private requests bypass the worker', async () => {
  const sw = setup();
  sw.env.fetch = async () => Response.json({ error: true }, { status: 404 });
  assert.equal((await sw.request(api + '/api/players/missing-id')).status, 404);
  for (const url of ['/api/me', '/api/rosters', '/api/rosters/id']) {
    assert.equal(sw.request(api + url), undefined);
  }
  assert.equal(sw.request('http://127.0.0.1:19099/identitytoolkit.googleapis.com/session'), undefined);
  assert.equal(sw.request(api + '/api/players', { method: 'POST' }), undefined);
  assert.equal(sw.request(api + '/api/players/player-001', { headers: { Authorization: 'Bearer test' } }), undefined);
  assert.equal([...sw.stores.values()].reduce((sum, store) => sum + store.size, 0), 0);
});

test('precache includes the shell and chunks and activation removes only old app caches', async () => {
  const sw = setup();
  await sw.caches.open('cs2-arena:/React/:shell:old');
  await sw.caches.open('other-app');
  await sw.lifecycle('install');
  await sw.lifecycle('activate');
  assert.deepEqual([...sw.stores.keys()], ['other-app', 'cs2-arena:/React/:shell:test']);
  assert.deepEqual(await (await sw.request(origin + '/React/assets/chunk.js')).json(), { shell: true });
});
