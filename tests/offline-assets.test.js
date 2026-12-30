import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { runInNewContext } from "node:vm";

const source = readFileSync(new URL("../sw.js", import.meta.url), "utf8");
const scope = "https://example.org/patchscope/";
const unavailable = async () => { throw new Error("Unavailable"); };

function requestAsset(fetch, open, path = "src/app.js", method = "GET") {
  const listeners = {};
  const self = {
    registration: { scope },
    location: new URL(scope),
    addEventListener: (name, handler) => { listeners[name] = handler; },
  };
  runInNewContext(source, { self, URL, fetch, caches: { open } });
  let result;
  listeners.fetch({
    request: { url: new URL(path, scope).href, method },
    respondWith: (response) => { result = response; },
  });
  return result;
}

test("a failed cache open or write never replaces a fresh response", async () => {
  const fresh = async () => new Response("new");
  const stale = async () => ({ put: unavailable, match: async () => new Response("old") });
  for (const open of [unavailable, stale]) {
    const response = await requestAsset(fresh, open);
    assert.equal(await response.text(), "new");
  }
});

test("offline requests fall back to cached assets and preserve errors on a miss", async () => {
  const offline = new Error("Offline");
  const fetch = async () => { throw offline; };
  const cached = async () => ({ match: async () => new Response("cached") });
  assert.equal(await (await requestAsset(fetch, cached)).text(), "cached");
  await assert.rejects(requestAsset(fetch, unavailable), (error) => error === offline);
  const failed = new Response(null, { status: 503 });
  assert.equal(await requestAsset(async () => failed, unavailable), failed);
});

test("the worker ignores unrelated URLs, other origins and POST requests", () => {
  for (const path of ["review.diff", "https://example.net/src/app.js", "src/app.js?data=1"])
    assert.equal(requestAsset(unavailable, unavailable, path), undefined);
  assert.equal(requestAsset(unavailable, unavailable, "src/app.js", "POST"), undefined);
});

test("workbench asset refreshes omit cookies", async () => {
  const refresh = async (_, options) => {
    assert.equal(options.credentials, "omit");
    return new Response("fresh");
  };
  const response = await requestAsset(refresh, unavailable, "src/review-lock.js");
  assert.equal(await response.text(), "fresh");
});
