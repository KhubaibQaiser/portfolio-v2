import { expect, it, vi } from "vitest";
import { projectFixtures } from "@portfolio/data/fixtures";
import { cardArtwork, projectStory } from "@/features/studio/project-story";

// Model Next's static image module rather than Vite's plain URL string.
vi.mock("@/features/studio/assets/gymos/coach-journey.webp", () => ({
  default: { src: "/_next/static/media/coach-journey.123.webp" },
}));
vi.mock("@/features/studio/assets/gymos/hybridImg.webp", () => ({
  default: { src: "/_next/static/media/hybridImg.123.webp" },
}));
vi.mock("@/features/studio/assets/gymos/gym-video.jpg", () => ({
  default: { src: "/_next/static/media/gym-video.123.jpg" },
}));

const p = {
  ...projectFixtures[0]!,
  cover_url: null,
  gallery: [],
  description: "Overview.",
};
const video = {
  title: "Watch",
  url: "https://vimeo.com/1234",
  poster_url: "https://cdn.example.com/video.jpg",
};
const image = { url: "https://cdn.example.com/gallery.jpg", alt: "App" };
it("prioritizes cover, gallery and poster and extracts a result from published text", () => {
  const project = { ...p, videos: [video] };
  expect(
    cardArtwork({ ...project, cover_url: "cover", gallery: [image] }).thumbnail,
  ).toBe("cover");
  expect(cardArtwork({ ...project, gallery: [image] }).thumbnail).toBe(image.url);
  expect(cardArtwork(project).thumbnail).toBe(video.poster_url);
  expect(
    cardArtwork({ ...p, summary: "Reached 150K+ daily impressions." }).highlight,
  ).toBe("150K+ daily impressions");
});
it("keeps ordered videos, deduplicates chapter images, and skips unsupported sources", () => {
  const story = projectStory({
    ...p,
    videos: [
      video,
      { ...video, url: "javascript:alert(1)" },
      { ...video, url: "https://example.org/lesson.mp4" },
    ],
    gallery: [image],
    chapters: [{ title: "Details", body: "More information", image_url: image.url }],
  });
  expect(story.slides.map((s) => s.kind)).toEqual(["video", "video", "image"]);
  expect(story.chapters[1]?.image?.alt).toBe("App");
});
it("only adds editorial media to the matching legacy record and respects explicit removal", () => {
  const gym = {
    ...p,
    slug: "gymos",
    description: "What it is. A coaching app.\n\nCore idea. Rules.",
    github_url: "https://github.com/KhubaibQaiser/fitness-app",
  };
  const { slides, chapters } = projectStory(gym);
  expect(slides.map((slide) => slide.image)).toEqual([
    "/_next/static/media/gym-video.123.jpg",
    "/_next/static/media/coach-journey.123.webp",
    "/_next/static/media/hybridImg.123.webp",
  ]);
  expect(chapters[0]?.image?.url).toBe(slides[1]?.image);
  expect(cardArtwork(gym).thumbnail).toBe(slides[0]?.image);
  expect(projectStory({ ...gym, github_url: null }).slides).toEqual([]);
  expect(projectStory({ ...gym, chapters: [], videos: [] }).slides).toEqual([]);
});
