"use client";

import { useEffect, useRef } from "react";
import { capturePortfolioEvent } from "@/lib/analytics/capture-client";
import { PortfolioEvents } from "@/lib/analytics/events";

type SlugViewTrackerProps = {
  slug: string;
};

export function SlugViewTracker({ slug }: SlugViewTrackerProps) {
  const viewed = useRef<string | null>(null);
  useEffect(() => {
    if (viewed.current === slug) return;
    viewed.current = slug;
    capturePortfolioEvent(PortfolioEvents.projectViewed, { slug });
  }, [slug]);

  return null;
}
