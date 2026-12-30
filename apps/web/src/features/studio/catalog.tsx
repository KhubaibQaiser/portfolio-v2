"use client";
import { capturePortfolioEvent } from "@/lib/analytics/capture-client";
import { PortfolioEvents } from "@/lib/analytics/events";
import Link from "next/link";
import Image from "next/image";
import { useState } from "react";
import { ArrowUpRight, Gamepad2 } from "lucide-react";
import type { Project } from "@portfolio/shared/schemas";

type Card = Pick<Project, "slug" | "type" | "title" | "summary" | "role"> & {
  thumbnail: string | null;
  highlight: string | null;
};
function Artwork({ project }: { project: Card }) {
  const [failed, setFailed] = useState(false);
  const label = project.highlight || project.type.replace("-", " ");
  return (
    <div className="artwork">
      {project.thumbnail && !failed ? (
        <Image
          src={project.thumbnail}
          alt=""
          fill
          sizes="(max-width: 580px) 38vw, (max-width: 900px) 48vw, 380px"
          onError={() => setFailed(true)}
        />
      ) : (
        <div className="result">
          <b>{label}</b>
          <small>{project.highlight ? "Impact" : "Project type"}</small>
        </div>
      )}
    </div>
  );
}
export function Catalog({ projects }: { projects: Card[] }) {
  const [filter, setFilter] = useState("all");
  const categories = ["all", ...new Set(projects.map((p) => p.type))];
  const visible = projects.filter((p) => filter === "all" || p.type === filter);
  return (
    <>
      <div className="catalog-heading">
        <h1>Projects</h1>
        {categories.includes("game") && (
          <Link
            className="arcade-entry"
            href="/games"
            onClick={() =>
              capturePortfolioEvent(PortfolioEvents.primaryNavClick, {
                label: "Games",
                href: "/games",
                location: "projects",
              })
            }
          >
            <Gamepad2 size={20} aria-hidden /> Games{" "}
            <ArrowUpRight size={16} aria-hidden />
          </Link>
        )}
      </div>
      <div className="filters" role="group" aria-label="Project type">
        {categories.map((type) => (
          <button
            key={type}
            aria-pressed={type === filter}
            onClick={() => {
              if (filter !== type)
                capturePortfolioEvent(PortfolioEvents.projectFilter, { type });
              setFilter(type);
            }}
          >
            {type.replace("-", " ")}
          </button>
        ))}
        <small aria-live="polite">
          {visible.length} project{visible.length === 1 ? "" : "s"}
        </small>
      </div>
      <div className="collections">
        {visible.map((p) => (
          <Link
            key={p.slug}
            className="project-card"
            onClick={() =>
              capturePortfolioEvent(PortfolioEvents.projectSelected, {
                slug: p.slug,
                filter,
              })
            }
            href={"/projects/" + p.slug}
            prefetch={false}
          >
            <Artwork project={p} />
            <div className="card-copy">
              <h2>
                {p.title}
                <ArrowUpRight size={18} />
              </h2>
              <p>{p.summary}</p>
              <small>{p.role}</small>
            </div>
          </Link>
        ))}
      </div>
      {!projects.length && <p>No projects published yet.</p>}
    </>
  );
}
