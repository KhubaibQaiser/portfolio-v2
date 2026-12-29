import type { Metadata } from "next";
import {
  fetchAbout,
  fetchExperience,
  fetchHero,
  fetchSiteConfig,
  fetchSkills,
  fetchTestimonials,
} from "@/lib/data";
import { Room } from "@/features/studio/room";
import { Studio } from "@/features/studio/studio";
import "@/features/studio/studio.css";
import "@/features/studio/screens.css";

export const revalidate = 172800;
export const metadata: Metadata = {
  title: "Interactive studio",
  manifest: "/studio/manifest.webmanifest",
  robots: { index: false, follow: false },
  alternates: { canonical: "/" },
};

export default async function StudioLayout({ children }: { children: React.ReactNode }) {
  const [config, hero, about, roles, skills, testimonials] = await Promise.all([
    fetchSiteConfig(),
    fetchHero(),
    fetchAbout(),
    fetchExperience(),
    fetchSkills(),
    fetchTestimonials(),
  ]);
  return (
    <Studio
      room={<Room />}
      data={{
        name: config.name,
        title:
          hero.subtitle.find((t) => /AI product engineer/i.test(t)) ??
          "Senior AI Product Engineer",
        intro: hero.value_proposition.replace(
          /^\d+ years(?: building products across teams in |\. \d+ companies\. )\d+ countries\.\s*(?=\S)/i,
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
        skills: skills.map(({ name, category }) => ({ name, category })),
        testimonials: testimonials.map(({ id, full_name, role_title, description }) => ({
          id,
          full_name,
          role_title,
          description,
        })),
      }}
    >
      {children}
    </Studio>
  );
}
