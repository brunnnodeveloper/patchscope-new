import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { test } from "node:test";

test("a rejected initial review releases the watcher and lets Node exit", () => {
  const moduleUrl = new URL("../scripts/cli-watch.mjs", import.meta.url);
  const script = `
    import { watchRepository } from "${moduleUrl.href}";
    import assert from "node:assert/strict";
    await assert.rejects(watchRepository(".", async () => {
      throw new Error("Review failed");
    }), /Review failed/);
  `;
  const result = spawnSync(process.execPath, ["--input-type=module", "-e", script], {
    cwd: new URL("./", import.meta.url), timeout: 5000, encoding: "utf8",
  });
  assert.ifError(result.error);
  assert.equal(result.status, 0, result.stderr);
});
