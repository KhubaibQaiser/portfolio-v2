import { studioTitle } from "@/features/studio/data";
import { ImageResponse } from "next/og";
import { fetchHero, fetchSiteConfig } from "@/lib/data";
import { renderOgCard } from "@/lib/og-image";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const revalidate = 172800;

export default async function Image() {
  const [config, hero] = await Promise.all([fetchSiteConfig(), fetchHero()]);

  return new ImageResponse(
    renderOgCard({
      eyebrow: studioTitle(hero.subtitle),
      heading: config.name,
      description: config.description,
    }),
    { ...size },
  );
}
