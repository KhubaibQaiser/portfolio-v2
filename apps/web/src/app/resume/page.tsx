import type { Metadata, ResolvingMetadata } from "next";
import { StudioTitle } from "@/features/studio/studio";
import Link from "next/link";
import { Download, ArrowUpRight } from "lucide-react";
import {
  ResumePdfDownloadLink,
  ResumeViewTracker,
} from "@/components/analytics/resume-analytics";
import { TrackedExternalLink } from "@/components/analytics/tracked-external-link";
import { getResumeData } from "@/lib/resume-data";

import { fetchAbout, fetchHero } from "@/lib/data";
import { studioTitle } from "@/features/studio/data";
import { buildPageMetadata } from "@/lib/seo";

export async function generateMetadata(
  _props: object,
  parent: ResolvingMetadata,
): Promise<Metadata> {
  const [about, hero] = await Promise.all([fetchAbout(), fetchHero()]);
  return buildPageMetadata(parent, {
    title: "Resume",
    description: `${studioTitle(hero.subtitle)} resume with ${about.years_experience}+ years of experience in React, Next.js, TypeScript, AWS, and React Native.`,
    path: "/resume",
  });
}

export const revalidate = 172800;

export default async function Resume() {
  const r = await getResumeData();
  const visible = (key: string) => r.visibleSections.includes(key);
  return (
    <article className="screen cv">
      <ResumeViewTracker />
      <div className="cv-top">
        <div>
          <span className="meta mint">Resume / {r.name}</span>
          <StudioTitle />
        </div>
        <ResumePdfDownloadLink className="primary">
          <Download size={16} /> Download PDF
        </ResumePdfDownloadLink>
      </div>
      <p>{r.summary}</p>
      <div className="row">
        <Link href="/contact">
          Contact <ArrowUpRight size={16} />
        </Link>
        {r.socialLinks
          .filter((s) => ["linkedin", "github"].includes(s.platform))
          .map((s) => (
            <TrackedExternalLink
              key={s.platform}
              href={s.url}
              destination={s.platform}
              location="resume_page"
            >
              {s.label}
              <ArrowUpRight size={15} />
            </TrackedExternalLink>
          ))}
      </div>
      <div className="cv-grid">
        <section>
          <h2>Experience</h2>
          {r.experience.map((job, i) => (
            <details key={job.sourceId ?? i} open={i === 0}>
              <summary>
                <small>{job.period}</small>
                <h3>{job.company}</h3>
                {job.role}
              </summary>
              <p>
                {job.location} · {job.contractType}
              </p>
              <ul>
                {job.bullets.map((b, i) => (
                  <li key={i}>{b}</li>
                ))}
              </ul>
              <p className="tech">{job.tech}</p>
            </details>
          ))}
          {visible("projects") && r.projects.length > 0 && (
            <>
              <h2>Projects</h2>
              {r.projects.map((project) => (
                <details key={project.name}>
                  <summary>
                    {project.name} {project.status && <small>{project.status}</small>}
                  </summary>
                  <ul>
                    {project.bullets.map((b, i) => (
                      <li key={i}>{b}</li>
                    ))}
                  </ul>
                </details>
              ))}
            </>
          )}
          {visible("references") && r.referencesLine && <p>{r.referencesLine}</p>}
        </section>
        <section>
          <h2>Skills</h2>
          {r.skills.map((s) => (
            <div key={s.category}>
              <h3>{s.category}</h3>
              <p>{s.items.join(" · ")}</p>
            </div>
          ))}
          <h2>Education</h2>
          {r.education.map((e) => (
            <div key={e.degree}>
              <h3>{e.degree}</h3>
              <p>
                {e.institution} · {e.year}
              </p>
            </div>
          ))}
          {visible("certifications") && r.certifications.length > 0 && (
            <>
              <h2>Certifications</h2>
              {r.certifications.map((c) => (
                <p key={c.name}>
                  {c.name} {c.issuer}
                </p>
              ))}
            </>
          )}
          {visible("languages") && r.languages.length > 0 && (
            <>
              <h2>Languages</h2>
              <p>{r.languages.map((l) => l.name + " (" + l.level + ")").join(" · ")}</p>
            </>
          )}
          {visible("remote") && r.remoteWorkLine && (
            <>
              <h2>Remote work</h2>
              <p>{r.remoteWorkLine}</p>
            </>
          )}
        </section>
      </div>
    </article>
  );
}
