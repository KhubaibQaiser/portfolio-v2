import { expect, test } from "vitest";
import { preferLite } from "@/features/studio/quality";

test("unknown specs and a capped core count alone preserve full detail", () => {
  expect(preferLite({})).toBe(false);
  expect(preferLite({ hardwareConcurrency: 4 })).toBe(false);
  expect(preferLite({ hardwareConcurrency: 8, deviceMemory: 4 })).toBe(false);
  expect(preferLite({ hardwareConcurrency: 4, deviceMemory: 8 })).toBe(false);
});
test("low RAM or a combination of limited CPU and memory favors lite", () => {
  expect(preferLite({ hardwareConcurrency: 1 })).toBe(true);
  expect(preferLite({ deviceMemory: 2, hardwareConcurrency: 8 })).toBe(true);
  expect(preferLite({ hardwareConcurrency: 4, deviceMemory: 4 })).toBe(true);
});
