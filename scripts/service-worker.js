const scope = new URL(self.registration.scope);
const apiRoot = new URL(BUILD.apiBase.replace(/\/+$/, '') + '/api/', scope.origin);
const shell = new URL('index.html', scope).href;
const shellPrefix = 'cs2-arena:' + scope.pathname + ':';
const shellCache = shellPrefix + 'shell:' + BUILD.version;
const publicCache = shellPrefix + 'public:' + BUILD.version;
const precache = new Map(BUILD.files.map((file) => {
  const url = new URL(file, scope);
  return [url.pathname, url.href];
}));

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(shellCache).then((cache) => cache.addAll(
    [...precache.values()].map((url) => new Request(url, { cache: 'reload' })),
  )));
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith(shellPrefix) && key !== shellCache && key !== publicCache) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});

function publicApi(url) {
  if (url.origin !== apiRoot.origin || !url.pathname.startsWith(apiRoot.pathname)) return false;
  const path = url.pathname.slice(apiRoot.pathname.length);
  // Public catalogue lists and details (network-first, cached copy when offline).
  // Private endpoints (/me, /rosters) are never matched and never cached.
  return ['players', 'teams', 'news', 'matches', 'tournaments'].includes(path) ||
    /^(players|teams)\/directory\/options$/.test(path) ||
    /^(players|teams|news|matches|tournaments)\/[a-zA-Z0-9_-]+$/.test(path);
}

function canStore(response, contentType) {
  return response.ok && response.status !== 206 && !response.redirected &&
    response.headers.get('Content-Type')?.startsWith(contentType) &&
    !/\b(private|no-store)\b/i.test(response.headers.get('Cache-Control') || '');
}

async function remember(cache, request, response) {
  try {
    await cache.put(request, response.clone());
    // Bound the number of runtime entries, including arbitrary directory filters.
    const keys = await cache.keys();
    await Promise.all(keys.slice(0, Math.max(0, keys.length - 150)).map((key) => cache.delete(key)));
  } catch {
    // A quota or storage error must not prevent the fresh response from loading.
  }
}

async function networkFirst(request) {
  const cache = await caches.open(publicCache);
  try {
    const response = await fetch(request, { cache: 'no-store' });
    if (canStore(response, 'application/json')) await remember(cache, request, response);
    if ([502, 503, 504].includes(response.status)) return await cache.match(request) || response;
    return response;
  } catch {
    return await cache.match(request) || Response.json(
      { detail: { code: 'OFFLINE', message: 'This data is not available offline yet.' } },
      { status: 503, headers: { 'Cache-Control': 'no-store' } },
    );
  }
}

async function publicImage(request) {
  const cache = await caches.open(publicCache);
  const cached = await cache.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (canStore(response, 'image/')) await remember(cache, request, response);
  return response;
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET' || request.headers.has('Authorization')) return;
  const url = new URL(request.url);

  if (request.credentials === 'omit' && publicApi(url)) {
    event.respondWith(networkFirst(request));
    return;
  }
  if (url.origin !== scope.origin) return;
  if (request.mode === 'navigate' && (url.pathname === scope.pathname || url.href === shell)) {
    // Keep the HTML and hashed assets on the same release until the new worker activates.
    event.respondWith(caches.open(shellCache).then(async (cache) => await cache.match(shell) || fetch(request)));
    return;
  }
  const asset = precache.get(url.pathname);
  if (asset) {
    event.respondWith(caches.open(shellCache).then(async (cache) => await cache.match(asset) || fetch(request)));
  } else if (request.destination === 'image' && url.pathname.startsWith(scope.pathname + 'images/')) {
    event.respondWith(publicImage(request));
  }
});
