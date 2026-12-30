// Cache only Workbench assets. Patches and generated reports stay in page memory.
const cacheName = "patchscope-workbench-v1";
const assets = [
  "./", "./src/style.css", "./docs/icon.svg", "./src/app.js", "./src/examples.js",
  "./src/engine.js", "./src/config.js", "./src/change-risk.js", "./src/dependencies.js",
  "./src/cloud-exposure.js", "./src/unpinned-dependencies.js", "./src/regex-backtracking.js",
  "./src/markdown.js", "./src/review-context.js", "./src/sarif.js", "./src/share.js",
  "./src/findings-filter.js", "./src/redact.js", "./src/review-lock.js",
].map((path) => new URL(path, self.registration.scope).href);
const home = assets[0];
const homePaths = new Set([new URL(home).pathname, new URL("index.html", home).pathname]);

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(cacheName).then((cache) => cache.addAll(assets.map((url) => new Request(url, { credentials: "omit" })))).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  const key = request.mode === "navigate" && homePaths.has(url.pathname) ? home : url.href;
  if (!assets.includes(key)) return;
  event.respondWith(loadAsset(request, key));
});

async function loadAsset(request, key) {
  let response;
  try {
    response = await fetch(request, { credentials: "omit" });
  } catch (error) {
    const cached = await cachedAsset(key);
    if (cached) return cached;
    throw error;
  }
  if (!response.ok) return await cachedAsset(key) ?? response;
  await caches.open(cacheName)
    .then((cache) => cache.put(key, response.clone()))
    .catch(() => undefined);
  return response;
}

function cachedAsset(key) {
  return caches.open(cacheName)
    .then((cache) => cache.match(key))
    .catch(() => undefined);
}
