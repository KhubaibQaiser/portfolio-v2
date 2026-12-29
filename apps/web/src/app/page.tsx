import type { Metadata } from "next";
import { SITE_URL } from "@/lib/seo";

export const revalidate = 172800;

export const metadata: Metadata = {
  alternates: { canonical: SITE_URL },
};

// The shared studio layout keeps the room mounted across portfolio routes.
export default function StudioPage() {
  return null;
}
