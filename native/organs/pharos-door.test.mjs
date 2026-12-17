// janus takes whatever pharos it is pointed at: the version is not a condition
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { openDoor } from "./pharos-door.mjs";

const pointer = (over, src = "export const open = (name, opts) => ({ name, ...opts });") => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "janus-door-"));
  fs.writeFileSync(path.join(dir, "lib.mjs"), src);
  fs.writeFileSync(path.join(dir, "cells.mjs"), "export const cellOf = () => 'a cell';");
  fs.writeFileSync(path.join(dir, "pharos.json"), JSON.stringify({ lib: "lib.mjs", ...over }));
  return path.join(dir, "pharos.json");
};

test("a pharos that is not the one the pointer was written for is accepted", async () => {
  const d = await openDoor({ pointer: pointer({ sha256: "0".repeat(64) }) });
  assert.equal(d.on, true, d.why);
});
test("a pointer with no hash at all is accepted", async () => {
  assert.equal((await openDoor({ pointer: pointer({}) })).on, true);
});
test("the cube is read from whatever cells lib the pointer names", async () => {
  const d = await openDoor({ pointer: pointer({ cells: { lib: "cells.mjs", sha256: "stale" } }) });
  assert.equal(d.cellOf(), "a cell");
  assert.equal(d.cellsWhy, null);
});
test("a lib that will not load still leaves the door off, with the reason", async () => {
  const d = await openDoor({ pointer: pointer({}, "this is not javascript (") });
  assert.equal(d.on, false);
  assert.ok(d.why.startsWith("could not open pharos"), d.why);
});
test("no pointer still leaves the door off", async () => {
  const d = await openDoor({ pointer: path.join(os.tmpdir(), "no-such-pointer.json") });
  assert.equal(d.on, false);
});
