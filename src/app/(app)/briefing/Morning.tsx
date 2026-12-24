"use client";

import { useRouter, usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  Bookmark,
  ArrowUpRight,
  Plus,
} from "lucide-react";
import { useOrgContext } from "@/lib/context/OrgContext";
import { createClient, SUPABASE_CONFIGURED } from "@/lib/supabase/client";
import type { Snapshot } from "./page";
import "@fontsource/allura/400.css";
import css from "./Morning.module.css";

type Company = { id: string; name: string };
type Entry = {
  title: string;
  url: string;
  watching?: boolean;
  action?: string;
  due?: string;
};
type List = Record<string, Entry>;
type View = "welcome" | "stories" | "saved" | "closed";

function stories(snapshots: Snapshot[], companies: Company[]) {
  const seen = new Set<string>();
  const candidates = snapshots.flatMap((snapshot) => {
    const company = companies.find((c) => c.id === snapshot.competitor_id);
    if (!company || seen.has(company.id)) return [];
    seen.add(company.id);
    const week = snapshot.periods?.["7"];
    return (week?.cards ?? []).flatMap((card) => {
      const source = card.sources.find((s) =>
        /^https?:\/\//i.test(s.url || ""),
      );
      if (!source?.url || card.priority === "low") return [];
      return [
        {
          ...card,
          company: company.name,
          url: source.url,
          date: source.published_at,
          reviewed: week.morning_reviewed,
          batch: snapshot.generated_at,
        },
      ];
    });
  });
  const batch = snapshots.find(
    (s) => s.periods?.["7"]?.morning_reviewed,
  )?.generated_at;
  const used = new Set<string>();
  return candidates
    .filter((c) => !batch || (c.batch === batch && c.morning_rank))
    .sort(
      (a, b) =>
        (a.morning_rank ?? 9) - (b.morning_rank ?? 9) ||
        a.priority.localeCompare(b.priority) ||
        b.date.localeCompare(a.date),
    )
    .filter((c) => {
      const key = c.headline.trim().toLowerCase();
      if (used.has(key) || used.has(c.url)) return false;
      used.add(key);
      used.add(c.url);
      return true;
    })
    .slice(0, 4);
}

const STORY_MS = 7000;
const INTRO_MS = 8500;

// One open pen path per stroke. A dash pattern restarts at each SVG move,
// so keep each pen lift on its own timeline.
const good =
  "M82 54 C127 -6 42 10 16 75 C-6 133 74 88 83 65 Q51 144 26 134 C4 121 71 78 102 69 C78 85 107 107 116 74 C119 55 93 70 115 77 Q125 80 135 69 C111 86 141 108 149 72 C150 59 128 70 146 77 Q158 80 170 69 C141 80 158 115 180 72 L205 21 Q147 132 212 77";
const morning =
  "M226 91 Q246 44 236 81 L231 92 Q264 45 251 82 L247 92 Q286 44 269 83 Q263 104 299 69 C274 85 302 109 312 73 C312 57 290 71 308 77 Q320 80 333 64 L320 92 Q338 59 351 70 Q359 72 366 66 L354 92 Q392 43 377 84 Q372 106 412 66 Q381 121 430 68 L419 92 Q456 44 441 84 Q437 105 477 69 C448 86 469 108 490 68 Q458 153 440 134 C428 118 495 82 526 73";
const dot = "M416 51 l1 -2";
const evening =
  "M230 78 Q265 57 241 70 C213 95 237 101 265 68 Q246 120 291 67 Q285 86 305 74 Q322 57 310 69 C280 98 309 102 335 67 L323 92 Q359 44 346 82 Q339 108 377 67 Q347 121 395 68 L384 92 Q421 44 406 84 Q402 105 442 69 C413 86 434 108 455 68 Q423 153 405 134 C393 118 460 82 491 73";
const afternoon =
  "M222 89 C211 80 245 56 241 71 Q216 111 246 66 Q220 128 297 30 C317 9 276 57 259 119 Q246 158 257 80 Q277 96 318 41 Q265 125 337 73 Q355 57 341 69 C307 108 357 92 370 65 L358 92 Q377 58 389 70 Q396 75 404 66 L392 92 Q430 43 415 84 Q411 105 445 69 C421 85 450 109 459 73 C460 58 438 72 456 77 Q466 82 484 69 C460 85 489 109 498 73 C499 58 477 72 495 77 Q510 81 523 66 L511 92 Q549 43 534 84 Q529 106 566 69";

function Signature({ greeting, name }: { greeting: string; name: string }) {
  const am = greeting === "Good morning";
  const pm = greeting === "Good afternoon";
  const width = pm ? 580 : am ? 540 : 505;
  const strokes: [string, number, number][] = [
    [good, 100, 1750],
    [am ? morning : pm ? afternoon : evening, 1920, 2480],
    [pm ? "M282 64 L330 61" : am ? dot : "M381 51 l1 -2", 4470, 150],
  ];
  if (name) strokes.push([`M${width - 12} 92 q3 8 -10 15`, 4690, 180]);
  return (
    <h2 aria-label={greeting + (name ? ", " + name : "")}>
      <svg aria-hidden="true" viewBox={`0 0 ${width} 148`}>
        <defs>
          <linearGradient
            id="pen"
            gradientUnits="userSpaceOnUse"
            x2="0"
            y2="140"
          >
            <stop stopColor="#091d50" />
            <stop offset=".42" stopColor="#366bc3" />
            <stop offset=".65" stopColor="#122b63" />
            <stop offset="1" stopColor="#527ed6" />
          </linearGradient>
        </defs>
        {strokes.map(([d, start, duration]) => (
          <path
            key={d}
            pathLength="1"
            d={d}
            style={{
              animationDelay: start + "ms",
              animationDuration: duration + "ms",
            }}
          />
        ))}
      </svg>
      {name === "Ankur" ? (
        <svg aria-hidden="true" className={css.signature} viewBox="0 0 245 148">
          {(
            [
              ["M5 96 C36 99 72 16 89 21 Q69 51 55 96", 4930, 520],
              ["M23 73 Q52 66 89 68", 5500, 170],
              [
                "M89 68 L77 92 Q115 43 100 84 Q95 106 153 28 C168 3 134 55 117 92 C150 44 165 72 130 78 Q138 110 172 67 Q144 123 192 66 Q162 125 219 64 L207 92 Q226 58 239 71",
                5730,
                1320,
              ],
            ] as const
          ).map(([d, start, duration]) => (
            <path
              key={d}
              d={d}
              pathLength="1"
              style={{
                animationDelay: start + "ms",
                animationDuration: duration + "ms",
              }}
            />
          ))}
        </svg>
      ) : (
        name && <span aria-hidden="true">{name}</span>
      )}
    </h2>
  );
}

export default function Morning({
  standalone = false,
  companies,
  snapshots,
  ready,
}: {
  standalone?: boolean;
  companies: Company[];
  snapshots: Snapshot[];
  ready: boolean;
}) {
  const router = useRouter();
  const isDailyPicks = usePathname() === "/daily-picks";
  const { organizationId, userId } = useOrgContext();
  const key =
    userId && organizationId ? "morning:" + organizationId + ":" + userId : "";
  const dialog = useRef<HTMLDialogElement>(null);
  const [view, setView] = useState<View>(standalone?"saved":isDailyPicks?"stories":"closed");
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [penReady, setPenReady] = useState(!SUPABASE_CONFIGURED);
  const [name, setName] = useState("");
  const [list, setList] = useState<List>({});
  const [edit, setEdit] = useState<Entry | null>(null);
  const [error, setError] = useState("");
  const [disabled, setDisabled] = useState(false);

  useEffect(() => {
    if (!key) return;
    const url = new URL(location.href);
    const login = !standalone && url.searchParams.get("morning") === "1";
    const day = new Date().toDateString();
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      let show = login;
      try {
        const off = localStorage.getItem(key + ":off") === "1";
        setDisabled(off);
        setList(JSON.parse(localStorage.getItem(key) || "{}"));
        show = login && !off && localStorage.getItem(key + ":day") !== day;
        if (show) localStorage.setItem(key + ":day", day);
      } catch {
        setError("Device storage unavailable. Changes may not persist.");
      }
      if (login) {
        url.searchParams.delete("morning");
        history.replaceState(history.state, "", url);
      }
      if (show) setView("welcome");
    });
    let fallback: number | undefined;
    if (login && SUPABASE_CONFIGURED) {
      // Start the whole signature together, even on slow profile lookups.
      fallback = window.setTimeout(() => {
        if (active) setPenReady(true);
        fallback = undefined;
      }, 1500);
      void createClient()
        .from("profiles")
        .select("full_name")
        .eq("id", userId!)
        .maybeSingle()
        .then(({ data }) => {
          if (!active || fallback === undefined) return;
          clearTimeout(fallback);
          setPenReady(true);
          setName(data?.full_name?.trim().split(/\s+/)[0] || "");
        });
    }
    return () => {
      clearTimeout(fallback);
      active = false;
    };
  }, [key, userId, standalone]);

  useEffect(() => {
    const el = dialog.current;
    if (view !== "closed") {
      el?.showModal();
      el?.scrollTo(0, 0);
    } else el?.close();
    if (view !== "welcome" || !penReady) return;
    const timer = setTimeout(() => setView("stories"), INTRO_MS);
    return () => clearTimeout(timer);
  }, [view, penReady]);

  function save(entry: Entry) {
    const next = { ...list, [entry.url]: entry };
    if (!entry.watching && !entry.action) delete next[entry.url];
    try {
      localStorage.setItem(key, JSON.stringify(next));
      setList(next);
      setEdit(null);
      setError("");
    } catch {
      setError("Could not save on this device.");
    }
  }
  function close() {
    if (standalone || isDailyPicks) {router.replace("/briefing");return;}
    setEdit(null);
    setIndex(0);
    setPaused(false);
    setView("closed");
  }
  const hour = new Date().getHours();
  const greeting =
    hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const cards = stories(snapshots, companies);
  const current = Math.min(index, Math.max(0, cards.length - 1));
  const playing =
    ready &&
    !paused &&
    !edit &&
    view === "stories" &&
    current < cards.length - 1;
  const url = cards[current]?.url;
  useEffect(() => {
    if (!playing) return;
    const timer = setTimeout(() => setIndex(current + 1), STORY_MS);
    return () => clearTimeout(timer);
  }, [playing, current, url]);
  useEffect(() => {
    if (view !== "stories" || edit) return;
    function keyboard(e: KeyboardEvent) {
      if (e.key === "ArrowRight")
        setIndex(Math.min(current + 1, Math.max(0, cards.length - 1)));
      if (e.key === "ArrowLeft") setIndex(Math.max(current - 1, 0));
    }
    function visibility() {
      if (document.hidden) setPaused(true);
    }
    document.addEventListener("keydown", keyboard);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      document.removeEventListener("keydown", keyboard);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, [view, edit, current, cards.length]);
  const guided = view === "stories" && ready && cards.length > 0;
  const rows: (Entry & { story?: (typeof cards)[number] })[] =
    view === "saved"
      ? Object.values(list)
      : ready
        ? cards.slice(current, current + 1).map((story) => ({
            story,
            title: story.headline,
            url: story.url,
          }))
        : [];
  const content = (
        <div className={css.shell}>
          {!standalone && <header>
            <strong>RivalMap</strong>
            <button onClick={close}>
              {view === "saved" ? "Back" : "Skip"} to briefing →
            </button>
          </header>}
          {view === "welcome" ? (
            <section className={css.welcome}>
              {penReady && (
                <>
                  <Signature greeting={greeting} name={name} />
                  <p>Here’s what needs your attention.</p>
                </>
              )}
              <button
                className={css.primary}
                onClick={() => setView("stories")}
              >
                Review stories →
              </button>
            </section>
          ) : edit ? (
            <form
              key={edit.url}
              onSubmit={(e) => {
                e.preventDefault();
                const data = new FormData(e.currentTarget);
                const action = String(data.get("action")).trim();
                if (action)
                  save({ ...edit, action, due: String(data.get("due")) });
              }}
            >
              <h2>Personal action</h2>
              <p>{edit.title}</p>
              <label>
                Next step
                <input
                  name="action"
                  required
                  pattern=".*\S.*"
                  maxLength={300}
                  defaultValue={edit.action}
                  placeholder="What needs to happen?"
                />
              </label>
              <label>
                Due date
                <input type="date" name="due" defaultValue={edit.due} />
              </label>
              <button type="button" onClick={() => setEdit(null)}>
                Cancel
              </button>
              <button data-activity="Save action" className={css.primary}>Save action</button>
            </form>
          ) : (
            view !== "closed" && (
              <section>
                <h2>
                  {view === "saved"
                    ? "Watchlist & actions"
                    : "Your daily intelligence"}
                </h2>
                <p>
                  {view === "saved"
                    ? "Saved on this device"
                    : "AI summaries · Latest available weekly briefing"}
                </p>
                {view === "stories" && !ready && (
                  <p role="status">Loading your briefing…</p>
                )}
                {view === "stories" && ready && !cards.length && (
                  <p>
                    No priority articles available. You can still explore the
                    full briefing.
                  </p>
                )}
                {view === "saved" && !Object.keys(list).length && (
                  <p>Watch a story or create an action to see it here.</p>
                )}
                {guided && (
                  <div className={css.transport}>
                    <strong>
                      Story {current + 1} of {cards.length}
                    </strong>
                    {cards.map((card, i) => (
                      <button
                        key={card.url}
                        aria-label={"Story " + (i + 1)}
                        aria-current={i === current}
                        onClick={() => setIndex(i)}
                      >
                        <i
                          style={{
                            width:
                              i < current || (i === current && !playing)
                                ? "100%"
                                : "0%",
                            animation:
                              i === current && playing
                                ? css.progress +
                                  " " +
                                  STORY_MS +
                                  "ms linear forwards"
                                : "none",
                          }}
                        />
                      </button>
                    ))}
                    {current < cards.length - 1 && (
                      <button onClick={() => setPaused(!paused)}>
                        {paused ? <Play size={15} /> : <Pause size={15} />}
                        {paused ? "Resume" : "Pause"}
                      </button>
                    )}
                  </div>
                )}
                <div className={guided ? css.stage : css.grid}>
                  {guided && (
                    <button
                      className={css.arrow}
                      aria-label="Previous story"
                      disabled={!current}
                      onClick={() => setIndex(current - 1)}
                    >
                      <ChevronLeft />
                    </button>
                  )}
                  {rows.map((item) => {
                    const entry = list[item.url] || {
                      title: item.title,
                      url: item.url,
                    };
                    return (
                      <article
                        key={item.url}
                        onClick={() => {
                          if (guided) setPaused(true);
                        }}
                      >
                        {item.story && (
                          <>
                            <small>
                              {item.story.company} · {item.story.classification}{" "}
                              · {new Date(item.story.date).toLocaleDateString()}
                            </small>
                            <h3>{item.title}</h3>
                            <p>{item.story.description}</p>
                            <p>
                              <b>Why it matters</b>
                              {item.story.why_it_matters}
                            </p>
                          </>
                        )}
                        {!item.story && <h3>{item.title}</h3>}
                        {entry.action && (
                          <p>
                            {entry.action} {entry.due}{" "}
                            <button
                              data-activity="Complete action"
                              onClick={() =>
                                save({ ...entry, action: "", due: "" })
                              }
                            >
                              Done ✓
                            </button>
                          </p>
                        )}
                        <footer>
                          <button
                            data-activity={entry.watching ? "Unwatch" : "Watch"}
                            aria-pressed={!!entry.watching}
                            onClick={() =>
                              save({ ...entry, watching: !entry.watching })
                            }
                          >
                            <Bookmark size={16} />
                            {entry.watching ? "Watching" : "Watch"}
                          </button>
                          <button data-activity="Edit action" onClick={() => setEdit(entry)}>
                            <Plus size={16} />
                            {entry.action ? "Edit" : "Create"} action
                          </button>
                          <a
                            href={item.url}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            Read source <ArrowUpRight size={16} />
                          </a>
                        </footer>
                      </article>
                    );
                  })}
                  {guided && (
                    <button
                      className={css.arrow}
                      aria-label={
                        current === cards.length - 1
                          ? "Continue to briefing"
                          : "Next story"
                      }
                      onClick={() =>
                        current === cards.length - 1
                          ? close()
                          : setIndex(current + 1)
                      }
                    >
                      <ChevronRight />
                    </button>
                  )}
                </div>
                <aside>
                  <label>
                    <input
                      type="checkbox"
                      checked={disabled}
                      onChange={() => {
                        try {
                          localStorage.setItem(
                            key + ":off",
                            disabled ? "0" : "1",
                          );
                          setDisabled(!disabled);
                        } catch {
                          setError("Could not save preference.");
                        }
                      }}
                    />{" "}
                    Skip daily intro on this device
                  </label>
                  {!standalone && <button onClick={() => setView(view === "saved" ? "stories" : "saved")}>
                    {view === "saved" ? "Daily picks" : "Watchlist & actions"}
                  </button>}
                  <button className={css.primary} onClick={close}>
                    Continue to briefing →
                  </button>
                </aside>
              </section>
            )
          )}
          {error && <p role="alert">{error}</p>}
        </div>
  );
  if(standalone) return <div className={css.dialog+" "+css.inline}>{content}</div>;
  return (
    <>
      <dialog
        ref={dialog}
        className={css.dialog}
        aria-label="Daily intelligence"
        onCancel={close}
      >
        {content}
      </dialog>
    </>
  );
}
