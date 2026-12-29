import type { Project } from "@portfolio/shared/schemas";
import {
  projectVideoSource,
  type VideoSource,
} from "@portfolio/shared/schemas/project-video";
import { projectHeroImages } from "@/lib/project-hero-images";
import { splitPlainTextParagraphs } from "@/lib/plain-text";

export type Slide =
  | { kind: "image"; title: string; image: string }
  | { kind: "video"; title: string; image: string | null; source: VideoSource };

type StoryInput = Pick<
  Project,
  | "title"
  | "slug"
  | "summary"
  | "description"
  | "github_url"
  | "highlight"
  | "cover_url"
  | "gallery"
  | "videos"
  | "chapters"
>;

// The published GymOS README assets are an editorial fallback for the original
// record. Explicit CMS arrays (including an empty array) replace these defaults.
const diagrams = new Map([
  ["What it is", ["coach-journey.webp", "Coach workflow"]],
  ["Core idea", ["hybridImg.webp", "Nutrition engine and optional language model"]],
  ["Coach in control", ["meal-plan.webp", "Meal plan lifecycle"]],
  ["Architecture", ["gymos-runtime.webp", "GymOS runtime architecture"]],
]);
function originalGym(p: StoryInput) {
  return (
    p.slug === "gymos" && p.github_url === "https://github.com/KhubaibQaiser/fitness-app"
  );
}

export function cardArtwork(p: StoryInput) {
  const thumbnail =
    p.cover_url ||
    p.gallery?.[0]?.url ||
    p.videos?.find((v) => v.poster_url)?.poster_url ||
    p.chapters?.find((c) => c.image_url)?.image_url ||
    (originalGym(p) && !p.videos ? "/studio/gymos/gym-video.jpg" : null);
  const metric = p.summary.match(
    /\b[\d,.]+[KM]?\+? (?:daily impressions|engineers|countries|teams|users|downloads)\b/i,
  )?.[0];
  return { thumbnail, highlight: p.highlight || metric || null };
}

export function projectStory(p: StoryInput) {
  const gym = originalGym(p);
  const paragraphs = splitPlainTextParagraphs(p.description);
  const chapters = paragraphs.map((body, i) => {
    const label = paragraphs.length > 1 ? body.match(/^([\w ,–-]{2,36})\.\s+/) : null;
    const title = label?.[1] || (i === 0 ? "Overview" : "");
    const diagram = gym && !p.chapters ? diagrams.get(title) : null;
    return {
      title,
      body: label ? body.slice(label[0].length) : body,
      image: diagram ? { url: "/studio/gymos/" + diagram[0], alt: diagram[1]! } : null,
    };
  });
  const images = projectHeroImages(p);
  for (const c of p.chapters ?? []) {
    const image = c.image_url
      ? {
          url: c.image_url,
          alt: images.find((img) => img.url === c.image_url)?.alt || c.title,
        }
      : null;
    chapters.push({ title: c.title, body: c.body, image });
  }
  const slides: Slide[] = [];
  for (const video of p.videos ??
    (gym
      ? [
          {
            title: "GymOS product walkthrough",
            url: "https://youtu.be/3KDY6SXwLZM",
            poster_url: "/studio/gymos/gym-video.jpg",
          },
        ]
      : [])) {
    const source = projectVideoSource(video.url);
    if (source)
      slides.push({
        kind: "video",
        title: video.title,
        source,
        image: video.poster_url || p.cover_url || null,
      });
  }
  const seen = new Set<string>();
  for (const image of [...images, ...chapters.map((c) => c.image)]) {
    if (!image || seen.has(image.url)) continue;
    slides.push({ kind: "image", title: image.alt, image: image.url });
    seen.add(image.url);
  }
  return { slides, chapters };
}
