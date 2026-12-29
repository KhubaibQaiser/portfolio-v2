"use client";
import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { SmoothScroll } from "@portfolio/ui/smooth-scroll";

// The studio handles orbit and pinch gestures and owns its navigation and chat.
export function SiteFrame({
  header,
  children,
  footer,
}: {
  header: ReactNode;
  children: ReactNode;
  footer: ReactNode;
}) {
  const path = usePathname();
  if (path === "/studio" || path.startsWith("/studio/")) return children;
  return (
    <SmoothScroll>
      {header}
      {children}
      {footer}
    </SmoothScroll>
  );
}
