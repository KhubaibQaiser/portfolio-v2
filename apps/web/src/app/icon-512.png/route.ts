import icon from "@/features/studio/assets/cube-512.png";
export const dynamic = "force-static";
export function GET() {
  return new Response(null, { status: 307, headers: { Location: icon.src } });
}
