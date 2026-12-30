"use client";
import Image from "next/image";
import { useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Expand, Play, X } from "lucide-react";
import { capturePortfolioEvent } from "@/lib/analytics/capture-client";
import { PortfolioEvents } from "@/lib/analytics/events";
import type { Slide } from "./project-story";

export function Still({ url, alt }: { url: string; alt: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [zoom, setZoom] = useState(false);
  const [visible, setVisible] = useState(false);
  return (
    <>
      <button
        className="still"
        aria-label={"Enlarge " + alt}
        onClick={() => {
          setVisible(true);
          dialog.current?.showModal();
        }}
      >
        <Image src={url} alt={alt} fill sizes="(max-width: 760px) 96vw, 630px" />
        <span>
          <Expand size={18} />
        </span>
      </button>
      <dialog
        className="lightbox"
        aria-label={alt}
        ref={dialog}
        onClose={() => {
          setVisible(false);
          setZoom(false);
        }}
      >
        <div className="row">
          <button onClick={() => setZoom(!zoom)}>
            {zoom ? "Fit image" : "Actual size"}
          </button>
          <button
            className="dismiss"
            aria-label="Close image"
            onClick={() => dialog.current?.close()}
          >
            <X size={20} />
          </button>
        </div>
        {visible && (
          <div className="magnify" tabIndex={0}>
            {/* Only fetch the original when the visitor asks for a full-size diagram. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className={zoom ? "actual" : ""} src={url} alt={alt} />
          </div>
        )}
      </dialog>
    </>
  );
}

export function Film({
  slide,
  previewSlug,
}: {
  slide: Extract<Slide, { kind: "video" }>;
  previewSlug?: string;
}) {
  const [playing, setPlaying] = useState(false);
  const [error, setError] = useState(false);
  if (error)
    return (
      <div role="alert">
        Video unavailable. <button onClick={() => setError(false)}>Retry</button>
      </div>
    );
  if (!playing)
    return (
      <button
        className="film"
        onClick={() => {
          if (previewSlug)
            capturePortfolioEvent(PortfolioEvents.gamePreview, {
              slug: previewSlug,
              location: "games_catalog",
            });
          setPlaying(true);
        }}
        aria-label={(previewSlug ? "Watch gameplay · " : "Play video · ") + slide.title}
      >
        {slide.image && (
          <Image fill src={slide.image} alt="" sizes="(max-width: 760px) 96vw, 630px" />
        )}
        <span>
          <Play size={16} fill="currentColor" />
          {previewSlug ? "Watch gameplay" : "Play video"}
        </span>
      </button>
    );
  return slide.source.type === "embed" ? (
    <iframe
      title={slide.title}
      src={slide.source.src}
      allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
      allowFullScreen
      referrerPolicy="strict-origin-when-cross-origin"
    />
  ) : (
    <video
      aria-label={slide.title}
      controls
      autoPlay
      playsInline
      onError={() => setError(true)}
      src={slide.source.src}
    />
  );
}

export function Gallery({ slides }: { slides: Slide[] }) {
  const [index, setIndex] = useState(0);
  const current = slides[index]!;
  const thumbs = useRef<HTMLDivElement>(null);
  const start = useRef<{ x: number; y: number } | null>(null);
  const videos = slides.filter((s) => s.kind === "video").length;
  function select(i: number, focus = false) {
    const next = (i + slides.length) % slides.length;
    setIndex(next);
    const thumbnail = thumbs.current?.querySelectorAll("button")[next];
    if (focus) thumbnail?.focus({ preventScroll: true });
    if (thumbnail && thumbs.current)
      thumbs.current.scrollLeft =
        thumbnail.offsetLeft - (thumbs.current.clientWidth - thumbnail.clientWidth) / 2;
  }
  return (
    <section
      className="gallery"
      aria-label="Project media"
      aria-roledescription="carousel"
      onKeyDown={(e) => {
        if ((e.target as Element).closest("video,dialog")) return;
        const key = {
          ArrowLeft: index - 1,
          ArrowRight: index + 1,
          Home: 0,
          End: slides.length - 1,
        }[e.key];
        if (key !== undefined) {
          e.preventDefault();
          select(key, true);
        }
      }}
    >
      <div
        className="viewer"
        key={index}
        onTouchStart={(e) => {
          const t = e.touches[0]!;
          start.current =
            e.touches.length === 1 && !(e.target as Element).closest("video,dialog")
              ? { x: t.clientX, y: t.clientY }
              : null;
        }}
        onTouchEnd={(e) => {
          if (!start.current) return;
          const t = e.changedTouches[0]!,
            dx = t.clientX - start.current.x;
          if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(t.clientY - start.current.y))
            select(index + (dx < 0 ? 1 : -1));
          start.current = null;
        }}
      >
        {current.kind === "video" ? (
          <Film slide={current} />
        ) : (
          <Still url={current.image} alt={current.title} />
        )}
      </div>
      <div className="media-caption">
        <div aria-live="polite">
          <strong>{current.title}</strong>
          <small>
            {index + 1} / {slides.length} ·{" "}
            {videos > 0 && (
              <>
                {videos} video{videos !== 1 ? "s" : ""} ·{" "}
              </>
            )}
            {slides.length - videos} image{slides.length - videos !== 1 ? "s" : ""}
          </small>
        </div>
        {slides.length > 1 && (
          <>
            <button aria-label="Previous media" onClick={() => select(index - 1)}>
              <ChevronLeft size={17} />
            </button>
            <button aria-label="Next media" onClick={() => select(index + 1)}>
              <ChevronRight size={17} />
            </button>
          </>
        )}
      </div>
      {slides.length > 1 && (
        <div className="thumbs" ref={thumbs}>
          {slides.map((s, i) => (
            <button
              key={i}
              aria-label={`Show ${s.kind} ${i + 1} · ${s.title}`}
              aria-pressed={i === index}
              onClick={() => select(i)}
            >
              {s.image && <Image fill src={s.image} alt="" sizes="96px" />}
              {s.kind === "video" && (
                <span>
                  <Play size={17} fill="currentColor" />
                </span>
              )}
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
