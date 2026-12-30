"use client";

import Link from "next/link";
import { ArrowUpRight, Gamepad2 } from "lucide-react";
import { TrackedExternalLink } from "@/components/analytics/tracked-external-link";
import { capturePortfolioEvent } from "@/lib/analytics/capture-client";
import { PortfolioEvents } from "@/lib/analytics/events";
import type { LaunchSource } from "./game-links";

export function PlayGame({
  origin,
  slug,
  title,
  source,
}: {
  origin: string;
  slug: string;
  title: string;
  source: LaunchSource;
}) {
  return (
    <TrackedExternalLink
      className="primary"
      href={origin + "/?source=" + source}
      destination="game_play"
      location={source}
      slug={slug}
      aria-label={"Play now · " + title + " (opens in a new tab)"}
    >
      <Gamepad2 size={20} aria-hidden /> Play now <ArrowUpRight size={16} aria-hidden />
    </TrackedExternalLink>
  );
}

export function GameStory({ slug, title }: { slug: string; title: string }) {
  return (
    <Link
      href={"/projects/" + slug}
      className="game-story"
      aria-label={"Game story · " + title}
      onClick={() =>
        capturePortfolioEvent(PortfolioEvents.projectSelected, {
          slug,
          filter: "game",
          location: "games_catalog",
        })
      }
    >
      Game story <ArrowUpRight size={16} aria-hidden />
    </Link>
  );
}
