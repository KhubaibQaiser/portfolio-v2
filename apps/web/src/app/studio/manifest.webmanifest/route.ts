import type { MetadataRoute } from "next";
import { fetchSiteConfig } from "@/lib/data";
import small from "@/features/studio/assets/cube-192.png";
import large from "@/features/studio/assets/cube-512.png";

export const dynamic = "force-static";

export async function GET() {
  const { name } = await fetchSiteConfig();
  const manifest: MetadataRoute.Manifest = {
    name: `${name} — Interactive Studio`,
    short_name: "Studio",
    start_url: "/studio",
    scope: "/studio",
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
