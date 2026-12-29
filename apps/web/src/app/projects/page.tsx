import type { Metadata, ResolvingMetadata } from "next";
import { Catalog } from "@/features/studio/catalog";
import { cardArtwork } from "@/features/studio/project-story";

import { fetchAllProjects, fetchSiteConfig } from "@/lib/data";
import { itemListJsonLd } from "@/lib/json-ld";
import { buildPageMetadata, SITE_URL } from "@/lib/seo";

export async function generateMetadata(
  _props: object,
  parent: ResolvingMetadata,
): Promise<Metadata> {
  const projects = await fetchAllProjects();
  return buildPageMetadata(parent, {
    title: "Projects",
    description: `${projects.length}+ web, mobile, and game case studies spanning React, Next.js, React Native, and AWS.`,
    path: "/projects",
  });
}

export const revalidate = 172800;

export default async function ProjectsPage() {
  const [projects, config] = await Promise.all([fetchAllProjects(), fetchSiteConfig()]);

  const listSchema = itemListJsonLd({
    siteUrl: SITE_URL,
    name: `${config.name} projects`,
    items: projects.map((project) => ({ name: project.title, slug: project.slug })),
  });

  return (
    <div className="screen catalog">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(listSchema) }}
      />
      <h1>Projects</h1>
      <Catalog
        projects={projects.map((p) => ({
          slug: p.slug,
          title: p.title,
          role: p.role,
          type: p.type,
          summary: p.summary,
          ...cardArtwork(p),
        }))}
      />
    </div>
  );
}
