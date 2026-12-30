/** Keep the original short LinkedIn launch link measurable alongside tagged links. */
export function launchSource(params: URLSearchParams) {
  if (params.get("ref") === "linkedin-studio" && !params.has("utm_source")) {
    return "linkedin";
  }
  if (params.get("utm_campaign") !== "studio_launch") return;
  const source = params.get("utm_source")?.toLowerCase();
  if (source && ["instagram", "linkedin", "x", "youtube"].includes(source)) {
    return source;
  }
}
