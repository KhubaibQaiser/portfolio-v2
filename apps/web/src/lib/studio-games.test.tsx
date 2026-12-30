// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { projectFixtures } from "@portfolio/data/fixtures";
import { gameOrigin } from "@/features/studio/game-links";
import { GameStory, PlayGame } from "@/features/studio/game-actions";
import { cardArtwork, projectStory } from "@/features/studio/project-story";
import { capturePortfolioEvent } from "@/lib/analytics/capture-client";
import { PortfolioEvents } from "@/lib/analytics/events";

vi.mock("@/lib/analytics/capture-client", () => ({ capturePortfolioEvent: vi.fn() }));
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const origin = "https://gulli-danda.khubaibqaiser.com";
const game = {
  ...projectFixtures[0]!,
  type: "game" as const,
  status: "published" as const,
  title: "Gulli Danda",
  slug: "gulli-danda",
  cover_url: null,
  live_url: origin + "/",
};

it("allows matching HTTPS game roots only", () => {
  expect(gameOrigin(game)).toBe(origin);
  expect(gameOrigin({ ...game, live_url: origin })).toBe(origin);
  expect(gameOrigin({ ...game, type: "web" })).toBeNull();
  expect(gameOrigin({ ...game, status: "draft" })).toBeNull();
  for (const live_url of [
    null,
    origin + "/play",
    origin + "?source=x",
    origin + ".example.org",
    origin + "@example.org",
    origin + ":443",
    "http://gulli-danda.khubaibqaiser.com",
    "https://other.khubaibqaiser.com",
    "https://gulli-danda-pk.pages.dev/",
  ])
    expect(gameOrigin({ ...game, live_url })).toBeNull();
  for (const slug of [
    "admin",
    "mcp-write",
    "www",
    "-game",
    "game-",
    "xn--abc",
    "a".repeat(64),
  ])
    expect(
      gameOrigin({ ...game, slug, live_url: "https://" + slug + ".khubaibqaiser.com" }),
    ).toBeNull();
});

it("uses released media until the CMS supplies replacements", () => {
  expect(cardArtwork(game).thumbnail).toBe("/arcade/gulli-danda/cover.jpg");
  expect(projectStory(game).slides.map((s) => s.kind)).toEqual([
    "video",
    "image",
    "image",
  ]);
  expect(projectStory({ ...game, videos: [], gallery: [] }).slides).toEqual([]);
  expect(projectStory({ ...game, type: "mobile" }).slides).toEqual([]);
  expect(projectStory({ ...game, slug: "new-game" }).slides).toEqual([]);
  expect(
    cardArtwork({ ...game, cover_url: "https://example.org/poster.jpg" }).thumbnail,
  ).toBe("https://example.org/poster.jpg");
});

it.each(["games_catalog", "project_detail"] as const)(
  "tags a single Play action from %s",
  (source) => {
    render(
      <>
        <PlayGame origin={origin} title={game.title} slug={game.slug} source={source} />
        <GameStory slug={game.slug} title={game.title} />
      </>,
    );
    const play = screen.getByRole("link", { name: /Play now/ });
    expect(play.getAttribute("href")).toBe(origin + "/?source=" + source);
    expect(play.getAttribute("rel")).toContain("noopener");
    expect(screen.getByRole("link", { name: /Game story/ }).getAttribute("href")).toBe(
      "/projects/gulli-danda",
    );
    fireEvent.click(play);
    expect(capturePortfolioEvent).toHaveBeenCalledExactlyOnceWith(
      PortfolioEvents.outboundLink,
      {
        slug: game.slug,
        destination: "game_play",
        location: source,
        link_domain: "gulli-danda.khubaibqaiser.com",
      },
    );
  },
);
