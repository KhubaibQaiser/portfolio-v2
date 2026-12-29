export type VideoSource =
  | { type: "embed"; src: string; provider: "YouTube" | "Vimeo" }
  | { type: "file"; src: string };

/** Build player URLs from IDs only. Direct files play in the browser, never on the server. */
export function projectVideoSource(value: string): VideoSource | null {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" || url.username || url.password || url.port) return null;
  const host = url.hostname.replace(/^www\./, "");
  const path = url.pathname.replace(/\/$/, "");
  if (
    ["youtu.be", "youtube.com", "m.youtube.com", "youtube-nocookie.com"].includes(host)
  ) {
    const id =
      host === "youtu.be"
        ? path.slice(1)
        : path === "/watch"
          ? url.searchParams.get("v")
          : path.match(/^\/(?:embed|shorts|live)\/([^/]+)$/)?.[1];
    if (!id || !/^[\w-]{11}$/.test(id)) return null;
    return {
      type: "embed",
      provider: "YouTube",
      src: `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&playsinline=1`,
    };
  }
  if (host === "vimeo.com" || host === "player.vimeo.com") {
    const match = path.match(/^\/(?:video\/)?(\d+)(?:\/([a-zA-Z0-9]+))?$/);
    if (!match) return null;
    const hash = match[2] ?? url.searchParams.get("h");
    if (hash && !/^[a-zA-Z0-9]+$/.test(hash)) return null;
    return {
      type: "embed",
      provider: "Vimeo",
      src: `https://player.vimeo.com/video/${match[1]}?dnt=1&autoplay=1${hash ? "&h=" + hash : ""}`,
    };
  }
  return /\.(?:mp4|webm)$/i.test(path) ? { type: "file", src: url.href } : null;
}
