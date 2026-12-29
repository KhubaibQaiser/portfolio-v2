import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, expect, test } from "vitest";
import {
  packageServerDependencies,
  verifyServerDependencies,
} from "./open-next-lambda-deps";

const roots: string[] = [];
function fixture() {
  const root = mkdtempSync(path.join(tmpdir(), "lambda-deps-"));
  roots.push(root);
  return root;
}
afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
});

test("requires the OpenNext server output before adding packages", () => {
  expect(() => packageServerDependencies(fixture())).toThrow(/entry point/);
});

test("a helper installed above the ZIP cannot satisfy the Lambda check", () => {
  const root = fixture();
  const server = path.join(root, "server");
  mkdirSync(server);
  const helpers = path.join(root, "node_modules", "@swc", "helpers", "_");
  mkdirSync(helpers, { recursive: true });
  writeFileSync(path.join(helpers, "_interop_require_default.js"), "module.exports = {}");
  expect(() => verifyServerDependencies(server)).toThrow(/@swc.*outside the Lambda/);
});
