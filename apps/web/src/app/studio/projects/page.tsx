import { fetchAllProjects } from "@/lib/data";
import { Catalog } from "@/features/studio/catalog";
import { cardArtwork } from "@/features/studio/project-story";

export const metadata = {
  title: "Studio · Projects",
  alternates: { canonical: "/projects" },
};
export default async function Projects() {
  const projects = await fetchAllProjects();
  return (
    <div className="screen catalog">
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
