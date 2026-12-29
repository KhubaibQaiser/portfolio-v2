import { describe, expect, it } from "vitest";
import { projectContentPatchSchema, projectSchema } from "./project";
import { projectVideoSource } from "./project-video";

describe("project media", () => {
  it.each([
    "youtu.be/3KDY6SXwLZM?t=18",
    "www.youtube.com/watch?v=3KDY6SXwLZM",
    "youtube.com/shorts/3KDY6SXwLZM",
    "www.youtube-nocookie.com/embed/3KDY6SXwLZM",
  ])("normalizes %s", (path) => {
    expect(projectVideoSource("https://" + path)).toMatchObject({
      src: "https://www.youtube-nocookie.com/embed/3KDY6SXwLZM?autoplay=1&playsinline=1",
    });
  });
  it("retains unlisted Vimeo hashes and signed media URLs", () => {
    expect(projectVideoSource("https://vimeo.com/123456/abcdef")?.src).toContain(
      "video/123456?dnt=1&autoplay=1&h=abcdef",
    );
    const src = "https://cdn.example.org/archive/movie.webm?key=abc";
    expect(projectVideoSource(src)).toEqual({ type: "file", src });
  });
  it.each([
    "https://youtube.com.evil.com/watch?v=3KDY6SXwLZM",
    "https://youtu.be/invalid",
    "https://vimeo.com/123/a/b",
    "http://example.org/a.mp4",
    "javascript:alert(1)",
    "https://evil.com/?file=x.mp4",
    "https://user:pass@example.org/x.mp4",
  ])("rejects %s", (url) => {
    expect(projectSchema.shape.videos.safeParse([{ title: "Video", url }]).success).toBe(
      false,
    );
  });
  it("limits story size and keeps new fields Admin-only", () => {
    expect(
      projectSchema.shape.chapters.safeParse(
        Array(11).fill({ title: "Heading", body: "Story" }),
      ).success,
    ).toBe(false);
    for (const key of ["videos", "highlight", "chapters"])
      expect(projectContentPatchSchema.safeParse({ [key]: [] }).success).toBe(false);
  });
});
