import type { MetadataRoute } from "next";
import { fetchAbout, fetchSiteConfig } from "@/lib/data";

export const dynamic = "force-static";
export const revalidate = 172800;

export async function GET() {
  const [config, about] = await Promise.all([fetchSiteConfig(), fetchAbout()]);

  const manifest: MetadataRoute.Manifest = {
    name: `${config.name} — ${config.title}`,
    short_name: config.name.split(" ")[0] ?? config.name,
    description: `${config.title} with ${about.years_experience}+ years of experience. ${config.description}`,
    start_url: "/",
    display: "standalone",
    background_color: "#fafafa",
    theme_color: "#0f1117",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      {
        src: "/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
  return Response.json(manifest, {
    headers: { "Content-Type": "application/manifest+json" },
  });
}
