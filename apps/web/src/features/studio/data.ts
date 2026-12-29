import type { Experience, Skill, Testimonial, About } from "@portfolio/shared/schemas";
export function studioTitle(subtitles: string[]) {
  return (
    subtitles.find((t) => /AI product engineer/i.test(t)) ?? "Senior AI Product Engineer"
  );
}
export type Job = Pick<
  Experience,
  | "id"
  | "company"
  | "role"
  | "description"
  | "location"
  | "location_type"
  | "start_date"
  | "end_date"
  | "tech_tags"
>;
export interface StudioData {
  name: string;
  title: string;
  intro: string;
  location: string;
  stack: string[];
  years: number;
  countries: number;
  status: About["status"];
  bio: string;
  roles: Job[];
  skills: Pick<Skill, "name" | "category">[];
  testimonials: Pick<Testimonial, "id" | "full_name" | "role_title" | "description">[];
}
export const agents = [
  ["Claude", "claude-color", "How do you approach AI product engineering?"],
  ["ChatGPT", "openai", "Tell me about your career and remote teams."],
  ["Gemini", "gemini-color", "Which frontend projects best demonstrate your skills?"],
  ["Grok", "grok", "How have you used AWS in production?"],
] as const;
// Geographic metadata only. An unmapped CMS location stays in the timeline.
export const cities = [
  { label: "Islamabad", lon: 73.05, lat: 33.69, zone: "Asia/Karachi" },
  { label: "San Francisco", lon: -122.42, lat: 37.77, zone: "America/Los_Angeles" },
  { label: "Jersey City", lon: -74.04, lat: 40.72, zone: "America/New_York" },
  { label: "Austin", lon: -97.74, lat: 30.27, zone: "America/Chicago" },
  { label: "Jakarta", lon: 106.8, lat: -6.2, zone: "Asia/Jakarta" },
] as const;
export function cityFor(location: string) {
  return cities.find((city) =>
    location
      .toLowerCase()
      .split(",")
      .map((x) => x.trim())
      .includes(city.label.toLowerCase()),
  );
}
export function locationsFor(roles: Job[]) {
  return cities.filter(
    (city, index) => index === 0 || roles.some((job) => cityFor(job.location) === city),
  );
}
