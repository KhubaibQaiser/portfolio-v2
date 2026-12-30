"use client";
import { capturePortfolioEvent } from "@/lib/analytics/capture-client";
import { PortfolioEvents } from "@/lib/analytics/events";
import { useEffect, useMemo, useRef, useState } from "react";
import { cities, locationsFor, cityFor, type StudioData } from "./data";

export function Experience({ data }: { data: StudioData }) {
  const [job, setJob] = useState<number | null>(null),
    [timeline, setTimeline] = useState(false),
    [failed, setFailed] = useState(false);
  const [now, setNow] = useState<Date>();
  const pane = useRef<HTMLDivElement>(null);
  const instance = useRef<{ focus: (i: number) => void; destroy: () => void } | null>(
    null,
  );
  const locations = useMemo(() => locationsFor(data.roles), [data.roles]);
  const selected = job === null ? null : data.roles[job];
  const city = selected ? cityFor(selected.location) : cities[0];
  const index = locations.findIndex((c) => c === city);
  const latest = useRef(0);
  useEffect(() => {
    latest.current = index;
    instance.current?.focus(index);
  }, [index, job]);
  useEffect(() => {
    const tick = () => setNow(new Date());
    tick();
    const timer = setInterval(tick, 15000);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    if (timeline || failed) return;
    if (!window.WebGL2RenderingContext) {
      setFailed(true);
      return;
    }
    let stale = false;
    import("./globe")
      .then(({ globe }) => {
        if (stale || !pane.current) return;
        instance.current = globe(pane.current, locations, () => setFailed(true));
        instance.current.focus(latest.current);
      })
      .catch(() => {
        if (!stale) setFailed(true);
      });
    return () => {
      stale = true;
      instance.current?.destroy();
      instance.current = null;
    };
  }, [timeline, locations, failed]);
  function home() {
    setJob(null);
    instance.current?.focus(0);
  }
  const choose = (i: number) => {
    if (job !== i)
      capturePortfolioEvent(PortfolioEvents.roleViewed, {
        company: data.roles[i]!.company,
        view: timeline || failed ? "timeline" : "globe",
      });
    setJob(i);
    const j = locations.findIndex((c) => c === cityFor(data.roles[i]!.location));
    instance.current?.focus(j);
  };
  const companies = data.roles.map((r, i) => (
    <button key={r.id} aria-pressed={i === job} onClick={() => choose(i)}>
      {r.company}
      {(timeline || failed) && (
        <small>
          {r.start_date} – {r.end_date || "Present"}
        </small>
      )}
    </button>
  ));
  return (
    <>
      <div className="segments">
        <button
          disabled={failed}
          aria-pressed={!timeline && !failed}
          onClick={() => setTimeline(false)}
        >
          Globe
        </button>
        <button aria-pressed={timeline || failed} onClick={() => setTimeline(true)}>
          Timeline
        </button>
      </div>
      <div className="atlasBody">
        {timeline || failed ? (
          <div className="timeline">
            <button onClick={home}>⌖ Home base</button>
            {companies}
          </div>
        ) : (
          <div className="mapFrame" ref={pane}>
            <div id="globePane">
              <canvas aria-label="Drag to rotate the globe. Select a company to explore its role." />
              <svg id="lines" aria-hidden="true">
                {locations.map((c) => (
                  <path key={c.label} />
                ))}
              </svg>
              <div id="sites">
                {locations.map((place, j) => (
                  <div
                    className={"mapTag " + (j === 0 ? "homeTag" : "")}
                    hidden
                    key={place.label}
                  >
                    <b>
                      {j === 0 ? "⌖ Home · " : ""}
                      {place.label}
                    </b>
                    {data.roles.map((r, i) =>
                      cityFor(r.location) === place ? (
                        <button
                          key={r.id}
                          onClick={() => choose(i)}
                          aria-pressed={job === i}
                        >
                          {r.company}
                        </button>
                      ) : null,
                    )}
                  </div>
                ))}
              </div>
            </div>
            <div className="mapTools" role="group" aria-label="Globe controls">
              <button id="zout" aria-label="Zoom globe out">
                −
              </button>
              <button id="zin" aria-label="Zoom globe in">
                +
              </button>
              <button id="rotate">Spin</button>
              <button onClick={home}>Recenter</button>
            </div>
            <div className="mapHint">Drag to rotate · Pinch or scroll to zoom</div>
          </div>
        )}
        <section className="jobPane">
          <div className="meta mint">
            {selected ? selected.location : "⌖ Home · Islamabad, Pakistan"}
            {now && city
              ? " · " +
                now.toLocaleTimeString("en-GB", {
                  timeZone: city.zone,
                  hour: "2-digit",
                  minute: "2-digit",
                })
              : ""}
          </div>
          {!selected && (
            <>
              <h3>
                {data.years} years · {data.countries} countries
              </h3>
              <p>
                My day starts around 10 AM and ends around 2–3 AM in Islamabad. I overlap
                at least four hours with US Pacific and Eastern teams.
              </p>
            </>
          )}
          {!timeline && !failed && <div id="companyNav">{companies}</div>}
          {selected && (
            <article id="story" aria-live="polite">
              <h3>{selected.company}</h3>
              <strong>{selected.role}</strong>
              <br />
              <small>
                {selected.start_date} – {selected.end_date || "Present"} ·{" "}
                {selected.location_type.replace("_", " ")}
              </small>
              <p className="copy">{selected.description}</p>
              <small>{selected.tech_tags.join(" · ")}</small>
            </article>
          )}
        </section>
      </div>
    </>
  );
}
