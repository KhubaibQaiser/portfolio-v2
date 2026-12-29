import type { Metadata } from "next";
import {
  fetchAbout,
  fetchExperience,
  fetchFeaturedProjects,
  fetchHero,
  fetchSiteConfig,
  fetchSkills,
  fetchTestimonials,
} from "@/lib/data";
import { Studio } from "@/features/studio/studio";
import "@/features/studio/studio.css";

export const revalidate = 172800;
export const metadata: Metadata = {
  title: "Interactive studio",
  robots: { index: false, follow: false },
  alternates: { canonical: "/" },
};

export default async function Preview() {
  const [config, hero, about, roles, projects, skills, testimonials] = await Promise.all([
    fetchSiteConfig(),
    fetchHero(),
    fetchAbout(),
    fetchExperience(),
    fetchFeaturedProjects(),
    fetchSkills(),
    fetchTestimonials(),
  ]);
  return (
    <Studio
      data={{
        name: config.name,
        email: config.email,
        title:
          hero.subtitle.find((t) => /AI product engineer/i.test(t)) ??
          "Senior AI Product Engineer",
        intro: hero.value_proposition.replace(
          /^\d+ years building products across teams in \d+ countries\.\s*(?=\S)/i,
          "",
        ),
        location: config.location,
        stack: config.tech_stack,
        years: about.years_experience,
        countries: about.countries_count,
        status: about.status,
        bio: about.bio,
        roles: roles.map(
          ({
            id,
            company,
            role,
            description,
            location,
            location_type,
            start_date,
            end_date,
            tech_tags,
          }) => ({
            id,
            company,
            role,
            description,
            location,
            location_type,
            start_date,
            end_date,
            tech_tags,
          }),
        ),
        projects: projects.map(({ slug, title, role, summary, tech_tags }) => ({
          slug,
          title,
          role,
          summary,
          tech_tags,
        })),
        skills: skills.map(({ name, category }) => ({ name, category })),
        testimonials: testimonials.map(({ id, full_name, role_title, description }) => ({
          id,
          full_name,
          role_title,
          description,
        })),
      }}
    />
  );
}
