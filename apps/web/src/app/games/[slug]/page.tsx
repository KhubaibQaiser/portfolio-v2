import { notFound, permanentRedirect } from "next/navigation";
import { fetchProjectBySlug } from "@/lib/data";

export const revalidate = 172800;

export default async function GameAlias({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const project = await fetchProjectBySlug(slug);
  if (project?.type !== "game") notFound();
  permanentRedirect("/projects/" + project.slug);
}
