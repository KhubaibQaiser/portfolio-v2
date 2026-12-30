// @vitest-environment jsdom
import { afterEach, expect, test, vi } from "vitest";
import { playGame } from "@/features/studio/arcade";

afterEach(() => {
  vi.unstubAllGlobals();
});

test("opening the arcade is not a play and resuming keeps the same round", () => {
  vi.stubGlobal("matchMedia", () => ({ matches: true }));
  vi.stubGlobal("requestAnimationFrame", () => 1);
  vi.stubGlobal("cancelAnimationFrame", vi.fn());
  const root = document.createElement("div");
  root.innerHTML =
    '<canvas id="board"></canvas><button id="start"></button><output id="score"></output>';
  const canvas = root.querySelector("canvas")!;
  Object.defineProperty(canvas, "getContext", {
    value: () => ({ fillRect: vi.fn(), beginPath: vi.fn(), arc: vi.fn(), fill: vi.fn() }),
  });
  const onRound = vi.fn();
  const dispose = playGame(root, vi.fn(), onRound);
  const button = root.querySelector("button")!;
  try {
    expect(onRound).not.toHaveBeenCalled();
    button.click();
    button.click();
    button.click();
    expect(button.textContent).toBe("Pause");
  } finally {
    dispose();
  }
  expect(onRound.mock.calls).toEqual([
    ["started", 0],
    ["abandoned", 0],
  ]);
});
