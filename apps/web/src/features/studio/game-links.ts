import type { Project } from "@portfolio/shared/schemas";

const reserved = new Set([
  "www",
  "admin",
  "api",
  "mcp",
  "mcp-write",
  "storybook",
  "mail",
  "media",
  "cdn",
  "auth",
  "assets",
  "games",
]);

// Only an explicitly published, matching root URL opts a game into Play.
// No DNS lookups or outgoing requests based on arbitrary CMS input.
export function gameOrigin(p: Pick<Project, "type" | "slug" | "live_url" | "status">) {
  if (
    p.type !== "game" ||
    p.status !== "published" ||
    !p.live_url ||
    !/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(p.slug) ||
    p.slug.startsWith("xn--") ||
    reserved.has(p.slug)
  )
    return null;
  const origin = "https://" + p.slug + ".khubaibqaiser.com";
  return p.live_url === origin || p.live_url === origin + "/" ? origin : null;
}

export type LaunchSource = "games_catalog" | "project_detail";
