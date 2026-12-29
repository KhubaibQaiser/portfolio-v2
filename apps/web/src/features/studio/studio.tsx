"use client";
import dynamic from "next/dynamic";
import Link from "next/link";
import Image from "next/image";
import poster from "./assets/room.webp";
import compact from "./assets/compact.webp";
import { icons } from "./icons";
import { useCallback, useEffect, useRef, useState } from "react";
import { SKILL_CATEGORIES } from "@portfolio/shared/constants";
import { firstNameFromDisplayName } from "@/components/layout/site-config-provider";
import { capturePortfolioEvent } from "@/lib/analytics/capture-client";
import { PortfolioEvents } from "@/lib/analytics/events";
import { agents, locationsFor, type StudioData } from "./data";
import { Experience } from "./experience";
const StudioChat = dynamic(() => import("./studio-chat"), {
  loading: () => <p>Opening assistant…</p>,
});

const Contact = dynamic(
  () => import("@/components/sections/contact").then((m) => m.ContactSection),
  { loading: () => <p>Opening contact…</p> },
);
const titles = {
  projects: "Selected products",
  experience: "Experience",
  skills: "Technology",
  about: "About me",
  recommendations: "Recommendations",
  contact: "Contact",
  chat: "AI assistant",
  guides: "Meet the AI team",
  play: "Neon rally",
};
type Panel = keyof typeof titles;
function Arcade() {
  const node = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let dispose: (() => void) | undefined;
    let alive = true;
    import("./arcade")
      .then((m) => {
        if (alive) dispose = m.playGame(node.current);
      })
      .catch(() => {
        if (node.current) node.current.textContent = "Game unavailable. Reload to retry.";
      });
    return () => {
      alive = false;
      dispose?.();
    };
  }, []);
  return (
    <div ref={node}>
      <p>Clear 15 tiles in three lives. Drag, tap or use the arrow keys.</p>
      <canvas id="board" width="420" height="330" tabIndex={0} aria-label="Paddle game" />
      <div className="row">
        <button id="start" className="primary">
          Serve
        </button>
        <span id="score" role="status" />
      </div>
    </div>
  );
}
function Reading({ data, panel }: { data: StudioData; panel: Panel }) {
  switch (panel) {
    case "projects":
      return (
        <>
          {data.projects.map((p) => (
            <article className="item" key={p.slug}>
              <small>{p.role}</small>
              <h3>{p.title}</h3>
              <p>{p.summary}</p>
              <small>{p.tech_tags.join(" · ")}</small>
              <Link prefetch={false} href={"/projects/" + p.slug}>
                View project ↗
              </Link>
            </article>
          ))}
          <Link prefetch={false} href="/projects">
            All projects ↗
          </Link>
        </>
      );
    case "about":
      return <p className="copy">{data.bio}</p>;
    case "skills":
      return (
        <>
          {Object.entries(SKILL_CATEGORIES).map(([key, label]) => {
            const list = data.skills.filter((s) => s.category === key);
            return list.length ? (
              <div key={key} className="item">
                <h3>{label}</h3>
                <p>{list.map((s) => s.name).join(" · ")}</p>
              </div>
            ) : null;
          })}
        </>
      );
    case "recommendations":
      return (
        <>
          {data.testimonials.map((t) => (
            <article key={t.id} className="item">
              <h3>{t.full_name}</h3>
              <small>{t.role_title}</small>
              <p className="copy">{t.description}</p>
            </article>
          ))}
        </>
      );
    case "contact":
      return <Contact email={data.email} />;
    case "experience":
      return <Experience data={data} />;
    case "play":
      return <Arcade />;
    default:
      return null;
  }
}
function Clock() {
  const [now, setNow] = useState<Date>();
  useEffect(() => {
    const update = () => setNow(new Date());
    update();
    const timer = setInterval(update, 15000);
    return () => clearInterval(timer);
  }, []);
  const at = (timeZone?: string) =>
    now?.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone }) ??
    "– –";
  return (
    <div className="tz">
      Islamabad, Pakistan &nbsp; <time>{at("Asia/Karachi")}</time>
      <br />
      Your time &nbsp; <time>{at()}</time>
    </div>
  );
}
export function Studio({ data }: { data: StudioData }) {
  const root = useRef<HTMLDivElement>(null),
    dialog = useRef<HTMLDialogElement>(null);
  const [panel, setPanel] = useState<Panel | null>(null),
    [guide, setGuide] = useState<number>();
  const [mode, setMode] = useState<"loading" | "ready" | "basic" | "invite">("invite");
  const [quality, setQuality] = useState<boolean | null>(null);
  const [chatLoaded, setChatLoaded] = useState(false);
  const first = firstNameFromDisplayName(data.name);
  const open = useCallback((key: Panel, agent?: number) => {
    setGuide(agent);
    setPanel(key);
    if (key === "chat") setChatLoaded(true);
    capturePortfolioEvent(PortfolioEvents.studioPanel, { panel: key });
  }, []);
  useEffect(() => {
    if (panel) {
      dialog.current?.showModal();
      if (dialog.current) dialog.current.scrollTop = 0;
    }
  }, [panel]);
  useEffect(() => {
    const el = root.current!;
    const lite = quality;
    let cancelled = false,
      dispose: (() => void) | undefined;
    function failed() {
      if (cancelled) return;
      dispose?.();
      dispose = undefined;
      setMode("basic");
      capturePortfolioEvent(PortfolioEvents.studioRenderer, { mode: "fallback" });
    }
    const timer = setTimeout(async () => {
      try {
        if (!window.WebGL2RenderingContext) {
          failed();
          return;
        }
        if (lite === null) return;
        const { mount } = await import("./runtime");
        if (cancelled) return;
        dispose = mount(el, {
          lite,
          open,
          failed,
          locations: locationsFor(data.roles).map((c) => [c.lon, c.lat]),
        });
        setMode("ready");
        capturePortfolioEvent(PortfolioEvents.studioRenderer, {
          mode: lite ? "lite" : "standard",
        });
      } catch {
        failed();
      }
    }, 100);
    return () => {
      cancelled = true;
      clearTimeout(timer);
      dispose?.();
    };
  }, [data.roles, quality, open]);
  const links: Panel[] = [
    "projects",
    "experience",
    "skills",
    ...(data.testimonials.length ? ["recommendations" as const] : []),
    "about",
  ];
  return (
    <div className="studio dark" ref={root} data-renderer={mode}>
      <header>
        <div className="logo">
          <i>&lt;{first[0]}/&gt;</i>
          {data.name}
        </div>
        <div className="row">
          <Link prefetch={false} href="/resume">
            Résumé ↗
          </Link>
          <button className="primary" onClick={() => open("contact")}>
            Get in touch ↗
          </button>
        </div>
      </header>
      <div className="spread">
        <aside>
          <div className="meta mint">
            {data.status === "unavailable"
              ? data.location
              : "● Open to remote teams worldwide"}
          </div>
          <h1>{data.title}</h1>
          <h2 className="stats">
            {data.years} years · {data.countries} countries
          </h2>
          <p>{data.intro}</p>
          <small>{data.stack.slice(0, 5).join(" · ")}</small>
          <div className="links">
            {links.map((key) => (
              <button key={key} onClick={() => open(key)}>
                {key === "projects"
                  ? "Products"
                  : key === "skills"
                    ? "Stack"
                    : titles[key]}
                <span>{key === "experience" ? "◎" : "↗"}</span>
              </button>
            ))}
          </div>
          <Clock />
          <noscript>
            <Link prefetch={false} href="/#experience">
              Experience
            </Link>
            <Link prefetch={false} href="/projects">
              Projects
            </Link>
            <Link prefetch={false} href="/#contact">
              Contact
            </Link>
          </noscript>
        </aside>
        <section id="stage" aria-label="Interactive home studio">
          <div className="overview" hidden={mode === "ready"}>
            <picture>
              <source media="(max-width: 820px)" srcSet={compact.src} />
              <Image
                id="poster"
                alt="A miniature home office with a gym, workspace and globe"
                src={poster}
                width={1060}
                height={746}
                unoptimized
                fetchPriority="high"
                loading="eager"
              />
            </picture>
            <button className="hot desk" onClick={() => open("projects")}>
              Products
            </button>
            <button className="hot mini" onClick={() => open("chat")}>
              Ask {first}
            </button>
            <button className="hot globe" onClick={() => open("experience")}>
              Experience
            </button>
            <button className="hot tv" onClick={() => open("play")}>
              Play
            </button>
          </div>
          <canvas
            id="gl"
            aria-label="Drag to orbit, pinch to zoom or use Map for accessible controls"
          />
          {(mode === "invite" || mode === "loading") && (
            <button
              className="primary enter"
              disabled={mode === "loading"}
              onClick={() => {
                setQuality(innerWidth <= 820 || navigator.hardwareConcurrency <= 4);
                setMode("loading");
              }}
            >
              {mode === "loading" ? "Opening studio…" : "Explore in 3D"}
            </button>
          )}
          <div id="simtime" className="sim" />
          <div id="pins" className="sim" />
          <div className="bar sim">
            <button id="map">Map</button>
            <button id="profile">Mini me</button>
            <button id="lights">Lights</button>
            <button onClick={() => open("play")}>▷ Play</button>
            <button id="reset">Home</button>
          </div>
          <div className="tray sim">
            <button id="cycle">Auto</button>
            <span id="activity">Saying hello</span>
            <button id="actions">Actions</button>
            <button id="motion">Pause</button>
            <button id="minus" aria-label="Zoom out">
              −
            </button>
            <button id="plus" aria-label="Zoom in">
              +
            </button>
          </div>
        </section>
      </div>
      <footer>
        <div className="row">
          <button
            aria-label={`Ask ${first} · Open AI chat`}
            className="primary"
            onClick={() => open("chat")}
          >
            ✦ Ask {first}
          </button>
          <button id="guides" onClick={() => open("guides")}>
            AI team
          </button>
          <button className="sim" id="visit">
            Join in
          </button>
        </div>
        <span id="notice" role="status">
          {mode === "ready"
            ? "Drag to orbit · Tap a label to explore"
            : mode === "basic"
              ? "Static studio · Portfolio and chat available"
              : mode === "invite"
                ? "Browse my work or step inside"
                : "Preparing studio…"}
        </span>
        <div className="row sim">
          <button id="tour">▷ Tour</button>
          <button id="hints">Labels</button>
          <button
            aria-pressed={!!quality}
            onClick={() => {
              setMode("loading");
              setQuality(!quality);
            }}
          >
            {quality ? "Lite ✓" : "Lite"}
          </button>
          <button
            onClick={() => {
              setQuality(null);
              setMode("invite");
            }}
          >
            Exit 3D
          </button>
        </div>
      </footer>
      <dialog id="modal" aria-labelledby="title">
        <div className="row">
          <h2 id="title" />
          <button id="close" aria-label="Close">
            ×
          </button>
        </div>
        <div id="content" />
      </dialog>
      <dialog
        ref={dialog}
        className={panel === "experience" ? "career" : ""}
        aria-labelledby="panelHeading"
        onClose={() => setPanel(null)}
      >
        <div className="row">
          <h2 id="panelHeading">
            {panel === "chat" ? "Ask " + first : panel ? titles[panel] : ""}
          </h2>
          <button
            className="dismiss"
            onClick={() => dialog.current?.close()}
            aria-label="Close"
          >
            ×
          </button>
        </div>
        {panel === "guides" && (
          <>
            <p>Four ways to start a conversation with the same portfolio assistant.</p>
            {agents.map(([name, icon, q], i) => (
              <button className="agent" key={name} onClick={() => open("chat", i)}>
                <Image width={30} height={30} alt="" src={icons[icon]!} unoptimized />
                <span>
                  <b>{name}</b>
                  <br />
                  {q}
                </span>
              </button>
            ))}
          </>
        )}
        {chatLoaded && (
          <div hidden={panel !== "chat"}>
            <StudioChat active={panel === "chat"} guide={guide} name={first} />
          </div>
        )}
        {panel && <Reading panel={panel} data={data} />}
      </dialog>
    </div>
  );
}
