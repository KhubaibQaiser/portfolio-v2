import type { MetadataRoute } from "next";
import { studioTitle } from "@/features/studio/data";
import { fetchHero, fetchSiteConfig } from "@/lib/data";
import small from "@/features/studio/assets/cube-192.png";
import large from "@/features/studio/assets/cube-512.png";

export const dynamic = "force-static";

export const revalidate = 172800;
export async function GET() {
  const [{ name, description }, hero] = await Promise.all([
    fetchSiteConfig(),
    fetchHero(),
  ]);
  const manifest: MetadataRoute.Manifest = {
    name: `${name} — ${studioTitle(hero.subtitle)}`,
    short_name: name,
    description,
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#10101e",
    theme_color: "#10101e",
    icons: [small, large].map(({ src, width, height }) => ({
      src,
      sizes: `${width}x${height}`,
      type: "image/png",
    })),
  };
  return Response.json(manifest, {
    headers: { "Content-Type": "application/manifest+json" },
  });
}
