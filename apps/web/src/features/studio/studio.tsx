"use client";
import dynamic from "next/dynamic";
import Link from "next/link";
import Image from "next/image";
import {
  Box,
  ArrowLeft,
  Sparkles,
  X,
  Volume2,
  VolumeX,
  Vibrate,
  Maximize2,
  Minimize2,
} from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { icons } from "./icons";
import {
  createContext,
  useContext,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { SKILL_CATEGORIES } from "@portfolio/shared/constants";
import { firstNameFromDisplayName } from "@/components/layout/site-config-provider";
import { capturePortfolioEvent } from "@/lib/analytics/capture-client";
import { PortfolioEvents } from "@/lib/analytics/events";
import { agents, type StudioData } from "./data";
import { useFeedback } from "./feedback";
import { Experience } from "./experience";
const StudioChat = dynamic(() => import("./studio-chat"), {
  loading: () => <p>Opening assistant…</p>,
});

const titles = {
  experience: "Experience",
  skills: "Technology",
  about: "About me",
  recommendations: "Recommendations",
  chat: "AI assistant",
  guides: "Meet the AI team",
  play: "Neon rally",
};
type Panel = keyof typeof titles;
export function FeedbackControls({ compact = false }: { compact?: boolean }) {
  const {
    feedback: { settings, supported, toggle },
  } = useStudio();
  const Speaker = settings.sound ? Volume2 : VolumeX;
  return (
    <>
      {supported.sound && (
        <button
          className="fx-control"
          data-feedback=""
          aria-label="Sound effects"
          title={settings.sound ? "Mute sound effects" : "Enable sound effects"}
          aria-pressed={settings.sound}
          onClick={() => toggle("sound")}
        >
          <Speaker size={18} aria-hidden />
          {!compact && <span>Sound</span>}
        </button>
      )}
      {!compact && supported.haptics && (
        <button
          className="fx-control"
          data-feedback=""
          aria-pressed={settings.haptics}
          onClick={() => toggle("haptics")}
        >
          <Vibrate size={18} aria-hidden /> Haptics
        </button>
      )}
    </>
  );
}
function Arcade() {
  const {
    feedback: { engine },
  } = useStudio();
  const node = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let dispose: (() => void) | undefined;
    let alive = true;
    import("./arcade")
      .then((m) => {
        if (alive)
          dispose = m.playGame(
            node.current,
            engine.play,
            (phase: string, score: number) =>
              capturePortfolioEvent(PortfolioEvents.arcadeRound, { phase, score }),
          );
      })
      .catch(() => {
        if (node.current) node.current.textContent = "Game unavailable. Reload to retry.";
      });
    return () => {
      alive = false;
      dispose?.();
    };
  }, [engine]);
  return (
    <div ref={node}>
      <p>Clear 15 tiles in three lives. Drag, tap or use the arrow keys.</p>
      <canvas id="board" width="420" height="330" tabIndex={0} aria-label="Paddle game" />
      <div className="row">
        <button id="start" data-feedback="" className="primary">
          Serve
        </button>
        <span id="score" role="status" />
        <FeedbackControls />
      </div>
    </div>
  );
}
function Reading({ data, panel }: { data: StudioData; panel: Panel }) {
  switch (panel) {
    case "about":
      return <p className="copy">{data.bio}</p>;
    case "skills":
      return (
        <>
          {data.stack.length > 0 && <p className="tech">{data.stack.join(" · ")}</p>}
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
    case "experience":
      return <Experience data={data} />;
    case "play":
      return <Arcade />;
    default:
      return null;
  }
}
type StudioContextValue = {
  home: boolean;
  feedback: ReturnType<typeof useFeedback>;
  data: StudioData;
  open: (key: Panel, agent?: number) => void;
};
const StudioContext = createContext<StudioContextValue | null>(null);
export function useStudio() {
  const studio = useContext(StudioContext);
  if (!studio) throw new Error("Missing studio layout");
  return studio;
}
export function AskButton() {
  const { data, open } = useStudio();
  const first = firstNameFromDisplayName(data.name);
  return (
    <button
      className="assistant-trigger"
      aria-label={`Ask ${first}’s AI · Open AI chat`}
      onClick={() => open("chat")}
    >
      <Sparkles size={18} />
      <span>
        Ask <span>{first}’s </span>AI
      </span>
    </button>
  );
}

export function StudioTitle() {
  return <h1>{useStudio().data.title}</h1>;
}

export function Studio({
  room,
  data,
  children,
}: {
  room: React.ReactNode;
  data: StudioData;
  children: React.ReactNode;
}) {
  function trackNav(label: string, href: string, location = "header") {
    capturePortfolioEvent(PortfolioEvents.primaryNavClick, { label, href, location });
  }
  const router = useRouter();
  const path = usePathname();
  const home = path === "/";
  // Direct visits to a resume or project should never initialize WebGL.
  const [visited, setVisited] = useState(home);
  if (home && !visited) setVisited(true);
  const feedback = useFeedback(home);
  const dialog = useRef<HTMLDialogElement>(null);
  const [panel, setPanel] = useState<Panel | null>(null),
    [guide, setGuide] = useState<number>();
  const [expanded, setExpanded] = useState(false);
  const [chatLoaded, setChatLoaded] = useState(false);
  const first = firstNameFromDisplayName(data.name);
  const open = useCallback((key: Panel, agent?: number) => {
    setGuide(agent);
    setPanel(key);
    if (key === "chat") setChatLoaded(true);
    capturePortfolioEvent(PortfolioEvents.studioPanel, { panel: key });
  }, []);
  useEffect(() => {
    const el = dialog.current,
      viewport = window.visualViewport;
    if (panel !== "chat" || !el || !viewport) return;
    const resize = () => {
      el.style.setProperty("--viewport-height", viewport.height + "px");
      el.style.setProperty("--viewport-top", viewport.offsetTop + "px");
    };
    resize();
    viewport.addEventListener("resize", resize);
    viewport.addEventListener("scroll", resize);
    return () => {
      viewport.removeEventListener("resize", resize);
      viewport.removeEventListener("scroll", resize);
      el.style.removeProperty("--viewport-height");
      el.style.removeProperty("--viewport-top");
    };
  }, [panel]);
  useEffect(() => {
    if (panel) {
      dialog.current?.showModal();
      if (dialog.current) dialog.current.scrollTop = 0;
    }
  }, [panel]);
  useEffect(() => {
    dialog.current?.close();
  }, [path]);
  // Old portfolio links used fragments, which never reach server redirects.
  useEffect(() => {
    if (!home) return;
    const followFragment = () => {
      const key = window.location.hash.slice(1);
      switch (key) {
        case "games":
        case "projects":
        case "resume":
        case "contact":
          router.replace("/" + key + window.location.search);
          break;
        case "experience":
        case "skills":
        case "about":
        case "recommendations":
        case "chat":
          open(key);
          window.history.replaceState(
            window.history.state,
            "",
            "/" + window.location.search,
          );
      }
    };
    followFragment();
    window.addEventListener("hashchange", followFragment);
    return () => window.removeEventListener("hashchange", followFragment);
  }, [home, open, router]);
  return (
    <StudioContext value={{ home, data, open, feedback }}>
      <div
        className="studio dark"
        onClickCapture={(event) => {
          const control = (event.target as Element).closest("button,a");
          if (
            home &&
            control &&
            event.isTrusted &&
            !control.hasAttribute("data-feedback")
          )
            feedback.engine.play("tap");
        }}
      >
        <header>
          <Link href="/" className="logo" onClick={() => trackNav("Home", "/")}>
            <Box size={27} aria-hidden />
            {data.name}
          </Link>
          <nav aria-label="Portfolio">
            <Link
              href="/projects"
              onClick={() => trackNav("Projects", "/projects")}
              aria-current={
                path.startsWith("/projects") || path === "/games" ? "page" : undefined
              }
            >
              Projects
            </Link>
            <button
              aria-haspopup="dialog"
              onClick={() => {
                trackNav("Experience", "/#experience");
                open("experience");
              }}
            >
              Experience
            </button>
            <Link
              href="/resume"
              onClick={() => trackNav("Resume", "/resume")}
              aria-current={path === "/resume" ? "page" : undefined}
            >
              Resume
            </Link>
            <Link
              href="/contact"
              onClick={() => trackNav("Contact", "/contact")}
              aria-current={path === "/contact" ? "page" : undefined}
            >
              Contact
            </Link>
          </nav>
        </header>
        {visited && room}
        {children}
        {!home && (
          <footer>
            <AskButton />
            <Link href="/" onClick={() => trackNav("Back to studio", "/", "footer")}>
              <ArrowLeft size={16} />
              Back to studio
            </Link>
          </footer>
        )}
        <dialog
          ref={dialog}
          className={
            panel === "experience" ? "career" : panel === "chat" ? "chat-panel" : ""
          }
          data-expanded={(panel === "chat" && expanded) || undefined}
          aria-labelledby="panelHeading"
          onClose={() => {
            setPanel(null);
            setExpanded(false);
          }}
        >
          <div className="row">
            <h2 id="panelHeading">
              {panel === "chat" ? "Ask " + first : panel ? titles[panel] : ""}
            </h2>
            {panel === "chat" && (
              <button
                className="expand-chat"
                type="button"
                aria-label={
                  expanded ? "Restore chat window" : "Expand chat to full screen"
                }
                title={expanded ? "Restore chat window" : "Expand chat to full screen"}
                onClick={() => setExpanded((v) => !v)}
              >
                {expanded ? <Minimize2 size={19} /> : <Maximize2 size={19} />}
              </button>
            )}
            <button
              className="dismiss"
              onClick={() => dialog.current?.close()}
              aria-label="Close"
            >
              <X size={20} />
            </button>
          </div>
          {panel === "experience" && (
            <div className="profile-links">
              <button onClick={() => open("skills")}>Skills</button>
              <button onClick={() => open("about")}>About me</button>
              {data.testimonials.length > 0 && (
                <button onClick={() => open("recommendations")}>Recommendations</button>
              )}
            </div>
          )}
          {panel && ["skills", "about", "recommendations"].includes(panel) && (
            <button onClick={() => open("experience")}>
              <ArrowLeft size={16} />
              Experience
            </button>
          )}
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
            <div className="chat-body" hidden={panel !== "chat"}>
              <StudioChat active={panel === "chat"} guide={guide} name={first} />
            </div>
          )}
          {panel && <Reading panel={panel} data={data} />}
        </dialog>
      </div>
    </StudioContext>
  );
}
