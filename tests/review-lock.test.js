import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { runInNewContext } from "node:vm";

test("a locked review ignores cancel, drops and incorrect PINs until unlocked", () => {
  const elements = {};
  const handlers = {};
  const getElementById = (id) => elements[id] ??= {};
  const form = { reset() { pin.value = repeat.value = ""; } };
  const pin = getElementById("reviewPin");
  const repeat = getElementById("repeatPin");
  pin.focus = repeat.select = () => {};
  const dialog = getElementById("reviewLock");
  dialog.querySelector = () => form;
  dialog.showModal = () => { dialog.open = true; };
  dialog.close = () => { dialog.open = false; dialog.onclose(); };
  const document = {
    getElementById,
    addEventListener(type, fn) { handlers[type] = fn; },
    removeEventListener(type) { delete handlers[type]; },
  };
  const source = readFileSync(new URL("../src/review-lock.js", import.meta.url), "utf8");
  let now = 1000;
  let scheduled;
  runInNewContext(source, {
    document, window: document, Date: { now: () => now },
    setTimeout(fn) { scheduled = fn; },
    clearTimeout() { scheduled = undefined; },
  });
  getElementById("idleMinutes").value = "2";
  elements.lockReview.onclick();
  const submit = () => form.onsubmit(new Event("submit"));
  pin.value = "0123";
  repeat.value = "1234";
  submit();
  assert.equal(elements.cancelLock.hidden, false);
  repeat.value = pin.value;
  submit();
  assert.equal(elements.cancelLock.hidden, true);
  assert.equal(pin.value, "");
  for (const handler of [dialog.oncancel, handlers.drop, handlers.beforeunload]) {
    const event = new Event("attempt", { cancelable: true });
    handler(event);
    assert.ok(event.defaultPrevented);
  }
  pin.value = "1234";
  submit();
  assert.ok(dialog.open);
  pin.value = "0123";
  submit();
  assert.equal(dialog.open, false);
  assert.equal(handlers.beforeunload, undefined);
  now += 90_000;
  handlers.pointermove({ isTrusted: true });
  now += 30_000;
  scheduled();
  assert.equal(dialog.open, false);
  now += 90_000;
  scheduled();
  assert.ok(dialog.open);
  pin.value = "0123";
  submit();
  now += 121_000;
  handlers.visibilitychange();
  assert.ok(dialog.open);
  elements.endLock.checked = true;
  pin.value = "0123";
  submit();
  assert.equal(scheduled, undefined);
  assert.equal(dialog.open, false);
  assert.equal(pin.value, "");
});
