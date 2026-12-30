"use client";
import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowUpRight,
  Box,
  Lightbulb,
  Map,
  Pause,
  Play,
  SlidersHorizontal,
  UserRound,
  X,
  Zap,
} from "lucide-react";
import { capturePortfolioEvent } from "@/lib/analytics/capture-client";
import { PortfolioEvents } from "@/lib/analytics/events";
import poster from "./assets/room.webp";
import compact from "./assets/compact.webp";
import { preferLite } from "./quality";
import { locationsFor } from "./data";
import { AskButton, FeedbackControls, StudioTitle, useStudio } from "./studio";

type Quality = "auto" | "lite" | "standard" | "off";
type Mode = "loading" | "ready" | "basic" | "invite";
function preferredQuality() {
  try {
    const choice = localStorage.getItem("studio.quality");
    if (choice === "lite" || choice === "standard") return choice;
  } catch {
    /* Storage is optional. */
  }
  return preferLite(navigator) ? "lite" : "standard";
}

export function Room() {
  const {
    data,
    home,
    open,
    feedback: { engine },
  } = useStudio();
  const root = useRef<HTMLDivElement>(null);
  const tools = useRef<HTMLDialogElement>(null);
  const [mode, setMode] = useState<Mode>("loading");
  const [quality, setQuality] = useState<Quality>("auto");
  const [lite, setLite] = useState(false);
  const rate = useRef(1);
  const [speed, setSpeed] = useState(1);
  const hold = useRef<number | undefined>(undefined);
  const popover = useRef<HTMLDivElement>(null);
  const held = useRef(false);
  function showRates() {
    if (popover.current?.showPopover) {
      if (!popover.current.matches(":popover-open")) popover.current.showPopover();
      popover.current
        .querySelector<HTMLButtonElement>('button[aria-pressed="true"]')
        ?.focus();
    } else tools.current?.showModal();
  }
  const rates = (
    <div role="group" aria-label="Simulation speed" className="speed-choices">
      <span>Speed</span>
      {[1, 1.25, 1.5].map((n) => (
        <button
          key={n}
          aria-pressed={speed === n}
          onClick={() => {
            capturePortfolioEvent(PortfolioEvents.studioInteraction, {
              action: "speed",
              speed: n,
            });
            rate.current = n;
            setSpeed(n);
            popover.current?.hidePopover?.();
          }}
        >
          {n}×
        </button>
      ))}
    </div>
  );
  useEffect(() => () => window.clearTimeout(hold.current), []);
  useEffect(() => {
    if (home) return;
    window.clearTimeout(hold.current);
    tools.current?.close();
    root.current?.querySelector<HTMLDialogElement>("#modal")?.close();
    popover.current?.hidePopover?.();
  }, [home]);
  const [paused, setPaused] = useState(false);
  const [focused, setFocused] = useState(false);
  function change(next: Quality) {
    tools.current?.close();
    setMode(next === "off" ? "invite" : "loading");
    setFocused(false);
    capturePortfolioEvent(PortfolioEvents.studioInteraction, {
      action: "quality",
      target: next,
    });
    setQuality(next);
  }
  useEffect(() => {
    const el = root.current!;
    const canvas = el.querySelector<HTMLCanvasElement>("#gl")!;
    const controller = new AbortController();
    let pending: WebGL2RenderingContext | null = null;
    let cancelled = false,
      dispose: (() => void) | undefined;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const connection = (
      navigator as Navigator & {
        connection?: { saveData?: boolean; effectiveType?: string };
      }
    ).connection;
    const defer =
      reduced.matches ||
      connection?.saveData ||
      connection?.effectiveType?.includes("2g");
    const startTime = performance.now();
    function invite(reason: string) {
      setMode("invite");
      capturePortfolioEvent(PortfolioEvents.studioRenderer, { mode: "invite", reason });
    }
    function failed() {
      if (cancelled) return;
      pending?.getExtension("WEBGL_lose_context")?.loseContext();
      pending = null;
      dispose?.();
      dispose = undefined;
      tools.current?.close();
      el.querySelector<HTMLDialogElement>("#modal")?.close();
      setMode("basic");
      capturePortfolioEvent(PortfolioEvents.studioRenderer, { mode: "fallback" });
    }
    async function start() {
      if (!window.WebGL2RenderingContext) return failed();
      if (quality === "off" || (quality === "auto" && defer)) {
        invite(
          quality === "off" ? "off" : reduced.matches ? "reduced_motion" : "connection",
        );
        return;
      }
      const light = (quality === "auto" ? preferredQuality() : quality) === "lite";
      try {
        // Probe on the real canvas, so Three reuses the context. On a software
        // renderer keep the poster interactive until the visitor opts in.
        if (quality === "auto") {
          pending = canvas.getContext("webgl2", {
            failIfMajorPerformanceCaveat: true,
            powerPreference: "low-power",
            antialias: !light,
            alpha: true,
          });
          if (!pending) {
            invite("webgl_caveat");
            return;
          }
        }
        const { mount } = await import("./runtime");
        if (cancelled) return;
        pending = null;
        dispose = await mount(el, {
          signal: controller.signal,
          play: engine.play,
          rate,
          stopPour: engine.stopPour,
          lite: light,
          failed,
          open,
          onFocus: setFocused,
          track: capturePortfolioEvent,
          onPause: setPaused,
          locations: locationsFor(data.roles).map((c) => [c.lon, c.lat]),
        });
        if (cancelled) {
          dispose();
          return;
        }
        setLite(light);
        setMode("ready");
        capturePortfolioEvent(PortfolioEvents.studioRenderer, {
          mode: light ? "lite" : "standard",
          ready_ms: Math.round(performance.now() - startTime),
        });
      } catch {
        failed();
      }
    }
    const frame = requestAnimationFrame(() => void start());
    function respectMotion() {
      if (reduced.matches) {
        tools.current?.close();
        el.querySelector<HTMLDialogElement>("#modal")?.close();
        setQuality("off");
        setMode("invite");
      }
    }
    reduced.addEventListener("change", respectMotion);
    return () => {
      cancelled = true;
      controller.abort();
      pending?.getExtension("WEBGL_lose_context")?.loseContext();
      reduced.removeEventListener("change", respectMotion);
      cancelAnimationFrame(frame);
      dispose?.();
    };
  }, [quality, open, data.roles, engine]);
  return (
    <div className="room" hidden={!home} ref={root} data-renderer={mode}>
      <div className="spread">
        <aside>
          <div className="meta mint">
            <i className="signal" />
            {data.location}
            {data.status !== "unavailable" &&
              !/remote/i.test(data.location) &&
              " · Remote"}
          </div>
          <StudioTitle />
          <p className="stats">
            {data.years} years · {data.countries} countries
          </p>
          <p>{data.intro}</p>
          <Link
            className="primary"
            href="/projects"
            onClick={() =>
              capturePortfolioEvent(PortfolioEvents.primaryNavClick, {
                href: "/projects",
                label: "View projects",
                location: "hero",
              })
            }
          >
            View projects <ArrowUpRight size={18} />
          </Link>
          <noscript>
            <Link href="/resume">Experience</Link>
          </noscript>
        </aside>
        <section id="stage" aria-label="Interactive home studio">
          <div className="room-view">
            <div className="overview" hidden={mode === "ready"}>
              <picture>
                <source media="(max-width: 820px)" srcSet={compact.src} />
                <Image
                  id="poster"
                  alt="A miniature home office with a gym, workspace and globe"
                  src={poster}
                  unoptimized
                  fetchPriority="high"
                  loading="eager"
                />
              </picture>
              <button
                aria-label="AI team"
                className="hot desk"
                onClick={() => open("guides")}
              >
                AI team
              </button>
              <button
                aria-label="Ask AI"
                className="hot mini"
                onClick={() => open("chat")}
              >
                Ask AI
              </button>
              <button
                aria-label="Experience"
                className="hot globe"
                onClick={() => open("experience")}
              >
                Experience
              </button>
              <button aria-label="Play" className="hot tv" onClick={() => open("play")}>
                Play
              </button>
            </div>
            <canvas
              key={quality}
              id="gl"
              aria-label="Drag to orbit, pinch to zoom or use Room controls"
            />
            <div id="pins" className="sim" />
            <div id="desk-session" hidden className="sim" />
          </div>
          <div className="tray sim">
            <div id="context" className="row" />
          </div>
          <div className="room-hint" hidden={focused && mode === "ready"}>
            {mode === "loading" && (
              <span className="splash">
                <Box size={17} />
                Waking up the studio…
              </span>
            )}
            <span id="notice" role="status">
              {mode === "ready"
                ? "Drag to look around · Tap a glowing dot"
                : mode === "basic"
                  ? "Static studio · Portfolio and chat available"
                  : ""}
            </span>
            <span id="action-status" className="sim" hidden />
            <button className="sim" id="end-action" hidden>
              End action
            </button>
            {mode === "invite" && (
              <button className="primary" onClick={() => change(preferredQuality())}>
                Explore in 3D
              </button>
            )}
          </div>
        </section>
      </div>
      <footer>
        <AskButton />
        <div className="row sim">
          <FeedbackControls compact />
          <div className="playback" role="group" aria-label="Playback">
            <button
              id="motion"
              aria-label={paused ? "Resume room" : "Pause room"}
              title={"Hold to change speed · " + speed + "×"}
              aria-description={
                "Current speed " +
                speed +
                "×. Hold or press the up arrow to change speed."
              }
              onPointerDown={(e) => {
                if (!e.isPrimary || e.button !== 0) return;
                held.current = false;
                window.clearTimeout(hold.current);
                hold.current = window.setTimeout(() => {
                  held.current = true;
                  showRates();
                }, 480);
              }}
              onPointerUp={() => window.clearTimeout(hold.current)}
              onPointerCancel={() => window.clearTimeout(hold.current)}
              onPointerLeave={() => window.clearTimeout(hold.current)}
              onContextMenu={(event) => {
                event.preventDefault();
                window.clearTimeout(hold.current);
                showRates();
              }}
              onKeyDown={(event) => {
                if (event.key === "ArrowUp") {
                  event.preventDefault();
                  showRates();
                }
              }}
              onClickCapture={(e) => {
                if (held.current && e.detail > 0) {
                  e.preventDefault();
                  e.stopPropagation();
                  // The initiating pointer release can dismiss an auto popover.
                  requestAnimationFrame(showRates);
                }
                held.current = false;
              }}
            >
              {paused ? <Play size={17} /> : <Pause size={17} />}
            </button>
            <button
              className="rate-label"
              aria-label={`Change speed, ${speed}×`}
              title="Change speed"
              popoverTarget="speed-options"
              onClick={() => {
                if (!popover.current?.showPopover) tools.current?.showModal();
              }}
            >
              {speed}×
            </button>
          </div>
          <div ref={popover} id="speed-options" className="speed-pop" popover="auto">
            {rates}
          </div>
          <button
            onClick={() => tools.current?.showModal()}
            aria-haspopup="dialog"
            aria-label="Room controls"
          >
            <SlidersHorizontal size={17} />
            <span>Room controls</span>
          </button>
        </div>
        {mode !== "ready" && (
          <button onClick={() => open("play")}>
            <Play size={15} />
            Play
          </button>
        )}
      </footer>
      <dialog
        ref={tools}
        className="sim tools"
        aria-labelledby="toolsTitle"
        onClickCapture={(e) => {
          if ((e.target as Element).closest("[data-leave]")) tools.current?.close();
        }}
      >
        <div className="row">
          <h2 id="toolsTitle">Room controls</h2>
          <button
            className="dismiss"
            aria-label="Close"
            onClick={() => tools.current?.close()}
          >
            <X size={18} />
          </button>
        </div>
        <small>
          <span id="simtime" /> · <span id="activity" />
        </small>
        {rates}
        <div className="row fx-settings">
          <FeedbackControls />
        </div>
        <div className="tool-grid" data-leave="">
          <button id="map">
            <Map size={17} />
            Map
          </button>
          <button id="actions">
            <Zap size={17} />
            Actions
          </button>
          <button id="lights">
            <Lightbulb size={17} />
            Lights
          </button>
          <button id="profile">
            <UserRound size={17} />
            Mini me
          </button>
          <button id="guides" onClick={() => open("guides")}>
            AI team
          </button>
          <button onClick={() => open("play")}>Play</button>
          <button id="tour">Tour</button>
          <button id="reset">Room view</button>
          <button id="cycle">Next activity</button>
        </div>
        <div className="row">
          <button id="minus" data-leave="" aria-label="Zoom out">
            −
          </button>
          <button id="plus" data-leave="" aria-label="Zoom in">
            +
          </button>
          <button id="hints">Hotspots</button>
          <button
            aria-pressed={lite}
            onClick={() => {
              const next = lite ? "standard" : "lite";
              try {
                localStorage.setItem("studio.quality", next);
              } catch {
                /* Still apply this visit. */
              }
              change(next);
            }}
          >
            Lite mode
          </button>
          <button onClick={() => change("off")}>Exit 3D</button>
        </div>
      </dialog>
      <dialog id="modal" aria-labelledby="title">
        <div className="row">
          <h2 id="title" />
          <button id="close" aria-label="Close">
            <X size={18} />
          </button>
        </div>
        <div id="content" />
      </dialog>
    </div>
  );
}
