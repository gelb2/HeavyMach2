const scope = self.registration.scope;
const prefix = `hm2-normal:${scope}:`;
const editionCache = prefix + '120f651de76949a291bb8c30';
const compatibleCaches = new Set([].map(version => prefix + version));
const files = [{"path": "app.js", "bytes": 20860, "sha256": "f5ddb2af32404b7fa22db3f0d8b75545715df2e67cf69947a7e44b2fd3a52c06"}, {"path": "audio.js", "bytes": 2254, "sha256": "d3567cc12fcd84708f628f9e5d82cf6493b13cf3e4a4577465f4fa72430bced9"}, {"path": "display.js", "bytes": 2540, "sha256": "80327e74a3c1bc1f13fcb9c28f005e075cb262cf27a10bbaf6d8331ae2eed23d"}, {"path": "download.js", "bytes": 2688, "sha256": "d8a10b01ff5805b7d5bcf05021b89925c0982153acc7e416ffb290a2af53d1dc"}, {"path": "game.data", "bytes": 91435806, "sha256": "5c82f60dd03ed67b8740c28cdc920e42e09c0505a42263fe88c860cc34fe00bb"}, {"path": "game.js", "bytes": 259748, "sha256": "0cee36fe92865bfd5fa4c7dde66bddb11424bee25569a62c2e7e13eff61a01d4"}, {"path": "game.wasm", "bytes": 1725702, "sha256": "f937c2fc82bd5bf0eede3de49001b2be2912c68f34ac067fd71d26e0c3db3fee"}, {"path": "icon-192.png", "bytes": 59541, "sha256": "b643a9326297b0f535dd9f8296c3b0d6f392ca55313b284e725aab1d9f7e667c"}, {"path": "icon-512.png", "bytes": 364507, "sha256": "56e4b0d89c2cfcc5d9de1cdfa944296fe30b91fc4a17f67f1d1e90f0998f1adb"}, {"path": "index.html", "bytes": 2930, "sha256": "aff37d2256e2d21347f9a9644ff6a0131d28445d7a36d98a22989a1fbbcb42f3"}, {"path": "install.js", "bytes": 2784, "sha256": "f0fac882e768fbe10c0f68865d1136bada1ebb03eed03cecd4b123e9248cce59"}, {"path": "manifest-flexible.webmanifest", "bytes": 437, "sha256": "49e71ba51edbd2858dbb6b7c22c29b99ec3cbb5e42dc67df041eeaa09600f595"}, {"path": "manifest.webmanifest", "bytes": 438, "sha256": "324cfafaa0444c5a9b2ea5fd51ba1b2ed5b6e844331405d3977a164279078020"}, {"path": "social-preview.jpg", "bytes": 252423, "sha256": "7f412a1d890e71deeb143ed9fd226f278ca874a66ed1493d3e473f05243016d5"}, {"path": "storage.js", "bytes": 3063, "sha256": "8d06e7fea402578e604b6a997e058e9da22ac1b86562f7cba95c6f86bbfb0336"}, {"path": "style.css", "bytes": 4591, "sha256": "b29683c9fba3d9d348d634d1abac46def537ff6921c07ca82895e9f425adffa3"}];
const url = path => new URL(path, scope).href;
const assets = new Set(files.map(file => url(file.path)));
const marker = url('.offline-ready');
const clientRoutes = url('.client-editions');
const isGameFile = file => file.path.startsWith('game.');
const total = files.reduce((sum, file) => sum + file.bytes, 0);
const listeners = new Set();
let preparation;
let progress;
let routes;

function report() {
  for (const listener of listeners) listener.postMessage({progress});
}

async function hasExpectedHash(bytes, file) {
  if (bytes.byteLength !== file.bytes) return false;
  const hash = await crypto.subtle.digest('SHA-256', bytes);
  const hex = Array.from(new Uint8Array(hash), value => value.toString(16).padStart(2, '0')).join('');
  return hex === file.sha256;
}

async function storeVerified(cache, file, onTransfer, previous) {
  const key = url(file.path);
  if (await cache.match(key)) {
    onTransfer?.(file.bytes, 'checking');
    return;
  }
  const cached = await previous?.match(key);
  if (cached && await hasExpectedHash(await cached.clone().arrayBuffer(), file)) {
    await cache.put(key, cached);
    onTransfer?.(file.bytes, 'checking');
    return;
  }
  const response = await fetch(key, {cache:'reload'});
  if (!response.ok) throw Error(file.path + ' 다운로드에 실패했습니다.');
  const bytes = new Uint8Array(file.bytes);
  const reader = response.body.getReader();
  let count = 0;
  let lastReport = 0;
  try {
    while (true) {
      const {done, value} = await reader.read();
      if (done) break;
      if (count + value.length > bytes.length) throw Error(file.path + ' 파일 크기가 다릅니다.');
      bytes.set(value, count);
      count += value.length;
      const now = Date.now();
      if (onTransfer && now - lastReport >= 125) {
        onTransfer(count, 'receiving');
        lastReport = now;
      }
    }
  } catch (error) {
    await reader.cancel().catch(() => {});
    throw error;
  } finally {
    reader.releaseLock();
  }
  onTransfer?.(count, 'checking');
  if (count !== bytes.length) throw Error(file.path + ' 파일 크기가 다릅니다.');
  if (!(await hasExpectedHash(bytes, file))) throw Error(file.path + ' 파일 검증에 실패했습니다.');
  const type = response.headers.get('Content-Type');
  const headers = type ? {'Content-Type':type} : {};
  await cache.put(key, new Response(bytes, {headers}));
}

function prepare(cache, previousEdition) {
  if (preparation) return preparation;
  preparation = (async () => {
    if (await cache.match(marker)) return;
    progress = {received:0, verified:0, total, phase:'receiving'};
    report();
    for (const file of files) {
      const previous = progress.verified;
      await storeVerified(cache, file, (count, phase) => {
        progress.received = previous + count;
        progress.phase = phase;
        report();
      }, previousEdition);
      progress.verified += file.bytes;
    }
    await cache.put(marker, new Response('120f651de76949a291bb8c30'));
  })().finally(() => { preparation = undefined; });
  return preparation;
}

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(editionCache);
    try {
      // An installation needs only the launcher. A new version of an
      // offline-ready game must also be playable before it replaces that game.
      const older = (await caches.keys()).filter(key => key.startsWith(prefix) && key !== editionCache);
      const compatible = older.length > 0 && older.every(key => compatibleCaches.has(key));
      let offlineEdition;
      for (const key of older) {
        const previous = await caches.open(key);
        if (await previous.match(marker)) offlineEdition = previous;
        if (!compatible) continue;
        // The packager checked that previously verified files have the same hashes.
        for (const file of files) {
          if (file.path === 'index.html') continue;
          const address = url(file.path);
          const cached = await previous.match(address);
          if (cached) await cache.put(address, cached);
        }
      }
      if (offlineEdition) await prepare(cache, offlineEdition);
      else for (const file of files.filter(file => !isGameFile(file))) await storeVerified(cache, file);
      // Activate after verification even when an old Safari tab is still open.
      // Record old documents before skipWaiting. WebKit can start their
      // controllerchange navigation while activation is still in progress.
      await stageClientRoutes(cache, older);
      await self.skipWaiting();
    } catch (error) {
      await caches.delete(editionCache);
      throw error;
    }
  })());
});
async function readRoutes(cache) {
  return (await (await cache.match(clientRoutes))?.json()) ?? {};
}

async function clientEdition(clientId) {
  if (!clientId) return editionCache;
  routes ??= readRoutes(await caches.open(editionCache));
  return (await routes)[clientId] ?? editionCache;
}

async function stageClientRoutes(cache, older) {
  // Old releases kept their active cache first. New ones record their routes.
  let previous = older[0];
  for (const key of older) {
    if (await (await caches.open(key)).match(clientRoutes)) previous = key;
  }
  const keep = new Set([previous]);
  const assignments = {};
  if (previous) {
    const previousRoutes = await readRoutes(await caches.open(previous));
    for (const client of await self.clients.matchAll({type:'window',includeUncontrolled:true})) {
      if (!client.url.startsWith(scope)) continue;
      const version = previousRoutes[client.id] ?? previous;
      assignments[client.id] = version;
      keep.add(version);
    }
  }
  await cache.put(clientRoutes, new Response(JSON.stringify(assignments)));
  routes = Promise.resolve(assignments);
  for (const key of older) {
    if (!keep.has(key)) await caches.delete(key);
  }
}

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    // First launch needs an active controller in its initially open document.
    // On upgrades the browser updates the controller of existing documents.
    const upgrading = (await caches.keys()).some(key => key.startsWith(prefix) && key !== editionCache);
    if (!upgrading) await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' || !event.request.url.startsWith(scope)) return;
  const navigation = event.request.mode === 'navigate';
  const key = navigation ? url('index.html') : event.request.url;
  event.respondWith((async () => {
    const edition = navigation ? editionCache : await clientEdition(event.clientId);
    const cache = await caches.open(edition);
    const response = await cache.match(key);
    if (response) return response;
    if (edition !== editionCache && assets.has(key)) return new Response('Open the app again to update.', {status:503});
    return fetch(event.request);
  })());
});
self.addEventListener('message', event => {
  const port = event.ports[0];
  if (event.data?.type !== 'prepare-game' || !port) return;
  event.waitUntil((async () => {
    listeners.add(port);
    try {
      const edition = await clientEdition(event.source?.id);
      const cache = await caches.open(edition);
      if (!(await cache.match(marker))) {
        if (edition !== editionCache) throw Error('게임 창을 다시 열어 업데이트를 적용하세요.');
        port.postMessage({progress: preparation && progress
          ? progress : {received:0, verified:0, total, phase:'receiving'}});
        await prepare(cache);
      }
      port.postMessage({ready:true});
    } catch (error) {
      port.postMessage({error:error.message});
    } finally {
      listeners.delete(port);
      port.close();
    }
  })());
});
