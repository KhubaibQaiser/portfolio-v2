import type { Metadata, ResolvingMetadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, Gamepad2, Joystick } from "lucide-react";
import type { Project } from "@portfolio/shared/schemas";
import { GameStory, PlayGame } from "@/features/studio/game-actions";
import { gameOrigin } from "@/features/studio/game-links";
import { Film } from "@/features/studio/gallery";
import { cardArtwork, projectStory } from "@/features/studio/project-story";
import { fetchAllProjects } from "@/lib/data";
import { itemListJsonLd } from "@/lib/json-ld";
import { buildPageMetadata, SITE_URL } from "@/lib/seo";
import "./games.css";

export const revalidate = 172800;

async function collection() {
  const games = (await fetchAllProjects()).filter((p) => p.type === "game");
  // Keep CMS sort order within each group, with playable titles first.
  return games.sort((a, b) => Number(!!gameOrigin(b)) - Number(!!gameOrigin(a)));
}

export async function generateMetadata(
  _props: object,
  parent: ResolvingMetadata,
): Promise<Metadata> {
  const [first] = await collection();
  const poster = first && cardArtwork(first).thumbnail;
  return buildPageMetadata(parent, {
    title: "Games",
    description: "Play browser games, watch gameplay and explore how I built each game.",
    path: "/games",
    image: poster ? { url: poster, alt: first!.title } : undefined,
  });
}

// Original pixel motifs for projects that predate the media library.
const motifs: Record<string, string> = {
  "martian-multiples":
    "M3 1h1v1H3zM9 1h1v1H9zM4 2h1v1H4zM8 2h1v1H8zM3 3h7v1h1v1h1v4h-1V7h-1v3H3V7H2v2H1V5h1V4h1zM4 5v1h1V5zM8 5v1h1V5zM3 10v1H1v-1zM10 10h2v1h-2z",
  "maze-runner": "M1 1h11v10H8V9h2V8H7v3H1V4h2v5h2V6h5V3H1zM4 4h5v1H4z",
  "number-battle":
    "M1 1h2v1h1v1h1v1h1v2H5v1L1 3zM10 1h2v2L9 6H7V4h1V3h1V2h1zM6 5h1v1h1v1h1v1h1V7h1V6h1v2h-1v1h-1v1h1v1H9v-1H8V9H7V8H6v1H5v1H4v1H2v-1h1V9H2V8H1V6h1v1h1v1h1V7h1V6h1z",
};

function Cartridge({ game }: { game: Project }) {
  const { thumbnail } = cardArtwork(game);
  const mark = Object.hasOwn(motifs, game.slug) && motifs[game.slug];
  return (
    <div className="cartridge" aria-hidden="true">
      {thumbnail ? (
        <Image src={thumbnail} alt="" fill sizes="(max-width: 720px) 92vw, 375px" />
      ) : mark ? (
        <svg viewBox="0 0 13 12" fill="currentColor" shapeRendering="crispEdges">
          <path d={mark} fillRule="evenodd" />
        </svg>
      ) : (
        <Gamepad2 strokeWidth={1.5} />
      )}
    </div>
  );
}

function Game({ game, spotlight }: { game: Project; spotlight: boolean }) {
  const origin = gameOrigin(game);
  const preview = spotlight && projectStory(game).slides.find((s) => s.kind === "video");
  return (
    <article className={spotlight ? "spotlight" : "game-card"}>
      {spotlight ? (
        <div className="cabinet">
          <div className="viewer">
            {preview && preview.kind === "video" ? (
              <Film previewSlug={game.slug} slide={preview} />
            ) : (
              <Cartridge game={game} />
            )}
          </div>
          <div className="console-trim" aria-hidden="true">
            <i />
            <b />
            <i />
          </div>
        </div>
      ) : (
        <Cartridge game={game} />
      )}
      <div className="game-copy">
        {origin && (
          <span className="meta mint">
            <span className="power-led" />
            Playable in browser
          </span>
        )}
        <h2>{game.title}</h2>
        <p>{game.summary}</p>
        <div className="row">
          {origin && (
            <PlayGame
              origin={origin}
              title={game.title}
              slug={game.slug}
              source="games_catalog"
            />
          )}
          <GameStory slug={game.slug} title={game.title} />
        </div>
      </div>
    </article>
  );
}

export default async function GamesPage() {
  const games = await collection();
  const first = games[0];
  const featured = first && gameOrigin(first) ? first : null;
  const rest = games.slice(featured ? 1 : 0);
  const list = itemListJsonLd({
    siteUrl: SITE_URL,
    name: "Games",
    items: games.map(({ slug, title }) => ({ slug, name: title })),
  });
  return (
    <div className="screen arcade">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(list).replace(/</g, "\\u003c"),
        }}
      />
      <div className="arcade-title">
        <h1>
          <Joystick aria-hidden /> Games
        </h1>
        <Link href="/projects">
          <ArrowLeft size={16} aria-hidden /> All projects
        </Link>
      </div>
      {featured && <Game game={featured} spotlight />}
      {rest.length > 0 && (
        <section aria-label="Game library">
          {featured && <h2 className="library-title">More games</h2>}
          <div className="game-library">
            {rest.map((game) => (
              <Game key={game.id} game={game} spotlight={false} />
            ))}
          </div>
        </section>
      )}
      {!first && <p>No games published yet.</p>}
    </div>
  );
}
