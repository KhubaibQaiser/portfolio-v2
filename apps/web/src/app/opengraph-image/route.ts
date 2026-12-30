import preview from "@/features/studio/assets/studio-preview.jpg";

export const dynamic = "force-static";

// Old shares can still request the original image URL with a stale query string.
export function GET() {
  return new Response(null, { status: 307, headers: { Location: preview.src } });
}
