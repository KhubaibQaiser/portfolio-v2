import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { fetchProjectBySlug, fetchAllProjects } from "@/lib/data";
import { pickRelatedProjects } from "@/lib/related-projects";
import { TrackedExternalLink } from "@/components/analytics/tracked-external-link";
import { SlugViewTracker } from "@/components/analytics/slug-view-tracker";
import { Gallery, Still } from "@/features/studio/gallery";
import { cardArtwork, projectStory } from "@/features/studio/project-story";
import { projectVideoSource } from "@portfolio/shared/schemas/project-video";

export async function generateStaticParams() {
  return (await fetchAllProjects()).map(({ slug }) => ({ slug }));
}

type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const project = await fetchProjectBySlug(slug);
  return {
    title: project?.title ?? "Project unavailable",
    alternates: { canonical: "/projects/" + slug },
  };
}

export default async function Story({ params }: Props) {
  const { slug } = await params;
  const p = await fetchProjectBySlug(slug);
  if (!p) notFound();
  const related = pickRelatedProjects(p, await fetchAllProjects());
  const { slides, chapters } = projectStory(p);
  const liveVideo = p.live_url && projectVideoSource(p.live_url);
  if (
    liveVideo &&
    !slides.some((s) => s.kind === "video" && s.source.src === liveVideo.src)
  ) {
    slides.unshift({
      kind: "video",
      title: p.title + " demo",
      image: p.cover_url,
      source: liveVideo,
    });
  }
  const sources = [
    [p.github_url, "Source", "github"],
    [liveVideo ? null : p.live_url, "Live app", "live_demo"],
    [p.playstore_url, "Play Store", "playstore"],
    [p.appstore_url, "App Store", "appstore"],
  ] as const;
  const { highlight } = cardArtwork(p);
  return (
    <article className="screen study">
      <SlugViewTracker slug={slug} />
      <div className="story-links">
        <Link href="/studio/projects">
          <ArrowLeft size={16} />
          Projects
        </Link>
        {sources.map(
          ([href, label, destination]) =>
            href &&
            /^https?:\/\//i.test(href) && (
              <TrackedExternalLink
                key={destination}
                href={href}
                destination={destination}
                location="project_detail"
              >
                {label}
                <ArrowUpRight size={15} />
              </TrackedExternalLink>
            ),
        )}
      </div>
      <div className="case-hero">
        <div>
          <span className="meta mint">{p.type.replace("-", " ")} / Case study</span>
          <h1>{p.title}</h1>
          <p>{p.summary}</p>
        </div>
        {slides.length ? (
          <Gallery key={slug} slides={slides} />
        ) : highlight ? (
          <div className="result">
            <b>{highlight}</b>
            <small>Impact</small>
          </div>
        ) : null}
      </div>
      <dl className="facts">
        <div>
          <dt>My role</dt>
          <dd>{p.role}</dd>
        </div>
        <div>
          <dt>Tech stack</dt>
          <dd>{p.tech_tags.join(" · ")}</dd>
        </div>
      </dl>
      {chapters.filter((c) => c.title).length > 1 && (
        <nav className="chapters" aria-label="Story chapters">
          {chapters.map(
            (c, i) =>
              c.title && (
                <a key={i} href={"#part-" + i}>
                  {c.title}
                </a>
              ),
          )}
        </nav>
      )}
      {chapters.map((c, i) => (
        <section className="chapter" key={i} id={"part-" + i}>
          <div>
            {c.title && <h2>{c.title}</h2>}
            <p className="copy">{c.body}</p>
          </div>
          {c.image && (
            <figure>
              <Still {...c.image} />
              <figcaption>{c.image.alt}</figcaption>
            </figure>
          )}
        </section>
      ))}
      <div className="story-links">
        <Link className="primary" href="/studio/contact">
          Discuss a project <ArrowUpRight size={16} />
        </Link>
        {related[0] && (
          <Link href={"/studio/projects/" + related[0].slug}>
            Next · {related[0].title} <ArrowUpRight size={16} />
          </Link>
        )}
      </div>
    </article>
  );
}
