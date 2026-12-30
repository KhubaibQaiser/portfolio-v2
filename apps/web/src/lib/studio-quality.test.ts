import { expect, test } from "vitest";
import { createFrameSample, preferLite } from "@/features/studio/quality";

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

test("sample measures only active frame intervals and reports once", () => {
  const sample = createFrameSample();
  for (let i = 0; i <= 40; i++) expect(sample.frame(i * 50)).toBeUndefined();
  sample.suspend();
  for (let i = 0; i < 30; i++) expect(sample.frame(61000 + i * 100)).toBeUndefined();
  expect(sample.frame(64000)).toEqual({
    phase: "sample",
    fps: 14,
    slow_frame_percent: 43,
  });
  expect(sample.done).toBe(true);
  sample.suspend();
  expect(sample.frame(70000)).toBeUndefined();
});
