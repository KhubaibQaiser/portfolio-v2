// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { Gallery } from "@/features/studio/gallery";
import type { Slide } from "@/features/studio/project-story";

const slides: Slide[] = [
  {
    kind: "video",
    image: null,
    title: "Demo",
    source: {
      type: "embed",
      provider: "YouTube",
      src: "https://www.youtube-nocookie.com/embed/3KDY6SXwLZM",
    },
  },
  { kind: "image", image: "/mock.jpg", title: "Architecture" },
  {
    kind: "video",
    image: null,
    title: "Tour",
    source: { type: "file", src: "https://example.com/tour.webm" },
  },
];
afterEach(cleanup);
const button = (name: string) => screen.getByRole("button", { name });

it("does not contact a video provider until play and removes playback when browsing", () => {
  const { container } = render(<Gallery slides={slides} />);
  expect(container.querySelector("iframe,video")).toBeNull();
  fireEvent.click(button("Play video · Demo"));
  expect(container.querySelector("iframe")?.title).toBe("Demo");
  fireEvent.click(button("Next media"));
  expect(container.querySelector("iframe")).toBeNull();
  expect(button("Enlarge Architecture")).toBeTruthy();
  fireEvent.keyDown(button("Next media"), { key: "End" });
  expect(document.activeElement).toBe(button("Show video 3 · Tour"));
  expect(container.querySelector("video")).toBeNull();
  fireEvent.click(button("Play video · Tour"));
  const player = container.querySelector("video")!;
  expect(player.controls).toBe(true);
  fireEvent.keyDown(player, { key: "ArrowLeft" });
  expect(container.querySelector("video")).toBe(player);
  fireEvent.error(player);
  expect(screen.getByRole("alert").textContent).toContain("Video unavailable");
  fireEvent.click(button("Retry"));
  expect(container.querySelector("video")).toBeTruthy();
  fireEvent.click(button("Next media"));
  expect(container.querySelector("iframe,video")).toBeNull();
  expect(button("Play video · Demo")).toBeTruthy();
});

it("swipes horizontally, preserves vertical scrolling and supports image-only projects", () => {
  const { container, rerender } = render(<Gallery slides={slides} />);
  const viewer = container.querySelector(".viewer")!;
  const swipe = (x: number, y: number) => {
    fireEvent.touchStart(viewer, { touches: [{ clientX: 150, clientY: 150 }] });
    fireEvent.touchEnd(viewer, { changedTouches: [{ clientX: x, clientY: y }] });
  };
  swipe(80, 5);
  expect(button("Play video · Demo")).toBeTruthy();
  swipe(40, 150);
  expect(button("Enlarge Architecture")).toBeTruthy();
  rerender(<Gallery key="single" slides={[slides[1]!]} />);
  expect(screen.queryByRole("button", { name: "Next media" })).toBeNull();
  expect(button("Enlarge Architecture")).toBeTruthy();
});
