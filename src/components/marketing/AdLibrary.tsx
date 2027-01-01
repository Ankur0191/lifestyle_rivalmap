"use client";
import CompanyLogo from "@/components/ui/CompanyLogo";
import { useEffect, useRef, useState } from "react";
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Globe2,
  Search,
  Sparkles,
  X,
  PlayCircle,
  Layers3,
} from "lucide-react";

import { brand, type Ad, type Catalog } from "./catalog";
import s from "./ads.module.css";

type Source = "google" | "meta";
const names = { google: "Google Ads", meta: "Meta Ads" };
const markets = new Intl.DisplayNames(["en"], { type: "region" });
const market = (code: string) => markets.of(code) || code;
function date(value?: string) {
  if (!value || !Number.isFinite(Date.parse(value))) return "Undisclosed";
  return new Date(value).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}
const fmt = (ad: Ad) => (ad.video_url ? "Video" : ad.format || "Ad");
const title = (ad: Ad) =>
  ad.headline ||
  ad.ocr?.text ||
  ad.description ||
  ad.domain ||
  ad.advertiser ||
  brand(ad.competitor);
function Logo({ source }: { source: Source }) {
  return source === "google" ? (
    <svg aria-hidden viewBox="0 0 32 29" width="24" height="24">
      <path
        stroke="#fbbc04"
        strokeWidth="10"
        strokeLinecap="round"
        d="M16 6 6 23"
      />
      <path
        stroke="#4285f4"
        strokeWidth="10"
        strokeLinecap="round"
        d="M16 6 26 23"
      />
      <circle cx="6" cy="23" r="5" fill="#34a853" />
    </svg>
  ) : (
    <svg aria-hidden width="27" height="24" viewBox="0 0 32 24">
      <path
        d="M16 11C13 7 11 4 8 4 4 4 2 11 2 16 2 22 8 22 11 17L20 6C25 0 30 9 30 16 30 22 24 22 21 17Z"
        stroke="#1783ff"
        strokeWidth="3.5"
        strokeLinejoin="round"
        fill="none"
      />
    </svg>
  );
}
function Preview({ ad, large = false }: { ad: Ad; large?: boolean }) {
  // Reset errors when the creative or its candidate URLs change.
  return <CreativePreview key={JSON.stringify([ad.id, ad.preview_url, ad.image_url, ad.proxy_url, ad.video_url])} ad={ad} large={large} />;
}
function CreativePreview({ ad, large }: { ad: Ad; large: boolean }) {
  const candidates = [...new Set([ad.preview_url, ad.image_url, ad.proxy_url].filter((v): v is string => !!v))];
  const [attempt, setAttempt] = useState(0);
  const [videoError, setVideoError] = useState(false);
  const src = candidates[attempt];
  const text = ad.headline || ad.description || ad.ocr?.text;
  return (
    <div className={large ? s.large : s.media}>
      {large && ad.video_url && !videoError ? (
        <video controls playsInline preload="none" poster={src} src={ad.video_url} onError={() => setVideoError(true)} />
      ) : src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={src} loading={large ? "eager" : "lazy"} decoding="async"
          referrerPolicy="no-referrer" src={src}
          onError={() => setAttempt((i) => i + 1)}
          alt={brand(ad.competitor) + " advertisement"} />
      ) : (
        <div className={s.placeholder}>
          <small>{fmt(ad)} · {ad.ad_id}</small>
          <strong>{brand(ad.competitor)}</strong>
          {text && <span className={s.previewCopy} dir="auto">{text}</span>}
          <small>{candidates.length ? "Original image could not be loaded" : fmt(ad).toLowerCase() === "text" ? "Text ad" : "No creative image provided"}</small>
        </div>
      )}
      {!large && src && ad.video_url && <PlayCircle size={35} className={s.play} />}
      {large && videoError && <small>Video unavailable. Open the original ad.</small>}
    </div>
  );
}
const languages = new Intl.DisplayNames(["en"], { type: "language" });
function evidence(a: Ad) {
  const o = a.ocr;
  if (!o) return a.image_url || a.preview_url ? "Text pending" : "No image";
  if (o.status === "empty") return "No readable text";
  if (o.status === "unavailable") return "Image unavailable";
  const lang = o.lang ? languages.of(o.lang) : null;
  return [o.status === "partial" ? "Partial text" : "Text extracted", lang]
    .filter(Boolean)
    .join(" · ");
}
function Breakdown({
  source,
  ads,
  total,
}: {
  source: Source;
  ads: Ad[];
  total: number;
}) {
  const [note, setNote] = useState("");
  const [answer, setAnswer] = useState(""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  async function ask() {
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/marketing/breakdown", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ source, ids: ads.map((a) => a.id) }),
        signal: AbortSignal.timeout(145000),
      });
      if (!response.ok || response.redirected)
        throw Error("Breakdown unavailable. Check your session and try again.");
      const result = await response.json();
      if (!result.body) throw Error("No analysis returned.");
      setNote(
        result.cached
          ? "Saved analysis"
          : result.saved
            ? "Analysis saved"
            : "Analysis could not be saved",
      );
      setAnswer(result.body);
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Analysis unavailable. Try again.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className={s.analysis}>
      <small>
        OpenAI ·{" "}
        {ads.length === 1
          ? "Selected ad"
          : ads.length + " visible ads of " + total}{" "}
        · English · {ads.filter((a) => a.ocr?.text).length} of {ads.length} with
        image text
        {note && " · " + note}
      </small>
      {!answer && (
        <button type="button" className={s.ai} onClick={ask} disabled={busy}>
          <Sparkles size={16} />
          {busy
            ? "Analyzing evidence…"
            : error
              ? "Try again"
              : ads.length === 1
                ? "Analyse this ad"
                : "Analyse visible ads"}
        </button>
      )}
      {error && <p role="alert">{error}</p>}
      <div aria-live="polite">
        {answer
          .split("\n")
          .filter(Boolean)
          .map((line, i) => {
            const text = line
              .replace(/^#+\s*/, "")
              .replaceAll("**", "")
              .replace(/^[-*] /, "• ");
            return /^#/.test(line) ? (
              <h3 key={i}>{text}</h3>
            ) : (
              <p key={i}>{text}</p>
            );
          })}
      </div>
    </section>
  );
}
function Panel({
  source,
  data,
  index,
  close,
  move,
}: {
  source: Source;
  data: Catalog;
  index: number;
  close: () => void;
  move: (i: number) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    d.showModal();
    return () => d.close();
  }, []);
  useEffect(() => {
    ref.current?.scrollTo(0, 0);
  }, [index]);
  const a = data.items[index];
  return (
    <dialog
      ref={ref}
      aria-label={a ? "Ad details" : "AI breakdown"}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
      className={s.panel}
    >
      <div>
        <header className={s.top}>
          <Logo source={source} />
          <strong>{names[source]}</strong>
          <span className={s.push} />
          {a && (
            <>
              <button
                aria-label="Previous ad"
                disabled={!index}
                onClick={() => move(index - 1)}
              >
                <ChevronLeft size={18} />
              </button>
              <button
                aria-label="Next ad"
                disabled={index === data.items.length - 1}
                onClick={() => move(index + 1)}
              >
                <ChevronRight size={18} />
              </button>
            </>
          )}
          <button aria-label="Close" onClick={close}>
            <X size={19} />
          </button>
        </header>
        <div className={s.inner} key={index}>
          {a ? (
            <>
              <h2 className="flex items-center gap-2"><CompanyLogo name={brand(a.competitor)} size={32} compact />{brand(a.competitor)}</h2>
              <p>
                {a.advertiser} · {fmt(a)}
              </p>
              <Preview ad={a} large />
              {a.ocr?.text ? (
                <details className={s.transcript} open>
                  <summary>
                    {evidence(a)} · {a.video_url ? "Poster" : "Image"} text
                  </summary>
                  <p dir="auto" lang={a.ocr.lang || undefined}>
                    {a.ocr.text}
                  </p>
                  <small>
                    {a.ocr.status === "partial"
                      ? "Some words are uncertain. Check the original before relying on numbers."
                      : "Automatically transcribed. Check the original for exact wording."}
                  </small>
                </details>
              ) : (
                <p>{evidence(a)} · Breakdown uses available ad copy.</p>
              )}
              {a.headline && <h3>{a.headline}</h3>}
              {a.description && <p>{a.description}</p>}
              <div className={s.links}>
                {a.source_url && (
                  <a href={a.source_url} target="_blank" rel="noreferrer">
                    Original ad <ArrowUpRight size={15} />
                  </a>
                )}
                {a.landing_url && (
                  <a href={a.landing_url} target="_blank" rel="noreferrer">
                    {a.cta || "Landing page"} <ArrowUpRight size={15} />
                  </a>
                )}
              </div>
              <dl>
                {Object.entries({
                  "Library ID": a.ad_id,
                  Status: a.status === "unknown" ? "Undisclosed" : a.status,
                  "Market filters":
                    a.markets.map(market).join(", ") ||
                    "Global search · country unknown",
                  Platforms: a.platforms.join(", "),
                  "First shown": a.first_shown && date(a.first_shown),
                  "Last shown": a.last_shown && date(a.last_shown),
                  Started: a.started_on && date(a.started_on),
                  Ended: a.ended_on && date(a.ended_on),
                  "First observed": date(a.first_seen),
                  "Last observed": date(a.last_seen),
                  "Matched by": a.match?.replaceAll("_", " "),
                }).map(([label, value]) =>
                  value ? (
                    <div key={label}>
                      <dt>{label}</dt>
                      <dd>{value}</dd>
                    </div>
                  ) : null,
                )}
              </dl>
            </>
          ) : (
            <>
              <h2>Campaign breakdown</h2>
              <p>
                This compares the visible ads. They may belong to different
                campaigns. References follow the order below.
              </p>
            </>
          )}
          <Breakdown
            source={source}
            ads={a ? [a] : data.items}
            total={data.total}
          />
          {!a &&
            data.items.map((ad, i) => (
              <button
                key={ad.id}
                className={s.reference}
                onClick={() => move(i)}
              >
                [{i + 1}] {brand(ad.competitor)} · {title(ad).slice(0, 48)}{" "}
                <ChevronRight size={16} />
              </button>
            ))}
        </div>
      </div>
    </dialog>
  );
}
const empty = {
  q: "",
  brand: "",
  country: "",
  format: "",
  status: "",
  sort: "",
  page: "1",
};
const pages = new Map<string, { at: number; data: Catalog }>();
export default function AdLibrary({ org }: { org: string }) {
  const [source, setSource] = useState<Source>("google"),
    [filters, setFilters] = useState(empty),
    [modal, setModal] = useState<number | null>(null),
    [retry, setRetry] = useState(0);
  const query = new URLSearchParams({ source, ...filters }).toString(),
    key = org + ":" + query + ":" + retry;
  const [state, setState] = useState<{
    key: string;
    data?: Catalog;
    error?: boolean;
  }>();
  const data = state?.key === key ? state.data : undefined;
  const previous = state?.key.startsWith(org + ":source=" + source + "&")
    ? state.data
    : undefined;
  const start = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const controller = new AbortController();
    if (modal !== null) return;
    const cached = pages.get(key);
    const refresh = async () => {
      try {
        const r = await fetch("/api/marketing/ads?" + query, {
          signal: controller.signal,
        });
        if (!r.ok || r.redirected) throw Error();
        const data: Catalog = await r.json();
        if (controller.signal.aborted) return;
        if (pages.size >= 24) pages.delete(pages.keys().next().value!);
        pages.set(key, { at: Date.now(), data });
        setState({ key, data });
      } catch {
        if (!controller.signal.aborted && !pages.has(key))
          setState({ key, error: true });
      }
    };
    const timer = setTimeout(
      () => {
        if (cached) setState({ key, data: cached.data });
        if (!cached || Date.now() - cached.at > 60000) void refresh();
      },
      cached ? 0 : filters.q ? 250 : 0,
    );
    const interval = setInterval(() => {
      if (!document.hidden && modal === null) void refresh();
    }, 180000);
    return () => {
      clearTimeout(timer);
      clearInterval(interval);
      controller.abort();
    };
  }, [key, query, filters.q, modal]);
  function change(k: string, v: string) {
    setFilters((f) => ({ ...f, page: "1", [k]: v }));
  }
  function select(
    k: keyof typeof empty,
    label: string,
    values: string[],
    display = (v: string) => v,
  ) {
    return (
      <select
        aria-label={label}
        value={filters[k]}
        onChange={(e) => change(k, e.target.value)}
      >
        <option value="">{label}</option>
        {values.map((v) => (
          <option key={v} value={v}>
            {display(v)}
          </option>
        ))}
      </select>
    );
  }
  return (
    <div className={s.shell}>
      <div className={s.top}>
        <div className={s.switcher}>
          {(["google", "meta"] as const).map((v) => (
            <button
              key={v}
              aria-pressed={source === v}
              onClick={() => {
                setSource(v);
                setFilters(empty);
              }}
            >
              <Logo source={v} />
              {names[v]}
            </button>
          ))}
        </div>
        <span className={s.push} />
        {data?.latest && <small>Last observed {date(data.latest)}</small>}
        <button
          className={s.ai}
          disabled={!data?.items.length}
          onClick={() => setModal(-1)}
        >
          <Sparkles size={16} />
          AI breakdown
        </button>
      </div>
      <div className={s.metrics}>
        {[
          ["Distinct ads", data?.total],
          ["Competitors", data?.brands],
          ["Identified markets", data?.markets],
          ["Country unknown", data?.unknown],
        ].map(([label, n]) => (
          <div key={label}>
            <small>{label}</small>
            <strong>{n?.toLocaleString("en-US") ?? "—"}</strong>
          </div>
        ))}
      </div>
      <div ref={start} className={s.filters}>
        <label>
          <Search size={17} />
          <input
            placeholder="Search ads and image text"
            aria-label="Search ads and image text"
            value={filters.q}
            onChange={(e) => change("q", e.target.value)}
          />
        </label>
        {select("brand", "All competitors", previous?.competitors || [], brand)}
        {select(
          "country",
          "All markets",
          [...(previous?.countries || []), "unknown"],
          (v) => (v === "unknown" ? "Country unknown" : market(v)),
        )}
        {select("format", "All formats", previous?.formats || [])}
        {select("status", "All statuses", previous?.statuses || [], (v) =>
          v === "unknown" ? "Undisclosed" : v,
        )}
        {select("sort", "Featured", ["recent", "new"], (v) =>
          v === "recent" ? "Last observed" : "First observed",
        )}
        {Object.entries(filters).some(([k, v]) => k !== "page" && v) && (
          <button onClick={() => setFilters(empty)}>Reset</button>
        )}
      </div>
      <p className={s.note}>
        <Globe2 size={15} />
        Markets reflect library searches. Global results without a country stay
        unassigned.
      </p>
      {state?.key === key && state.error ? (
        <div className={s.notice} role="alert">
          Ads couldn’t be loaded.{" "}
          <button onClick={() => setRetry(retry + 1)}>Retry</button>
        </div>
      ) : !data ? (
        <div role="status" className={s.notice}>
          Loading {names[source]}…
        </div>
      ) : !data.items.length ? (
        <div className={s.notice}>
          {data.latest
            ? "No matching ads. Try another filter."
            : "No ads collected for this platform yet."}
        </div>
      ) : (
        <>
          <div className={s.grid}>
            {data.items.map((a, i) => (
              <button key={a.id} className={s.card} onClick={() => setModal(i)}>
                <div className={s.row}>
                  <CompanyLogo name={brand(a.competitor)} size={26} compact />
                  <strong>{brand(a.competitor)}</strong>
                  <span className={s.push} />
                  {a.status !== "unknown" && (
                    <span
                      className={a.status === "active" ? s.active : s.badge}
                    >
                      {a.status}
                    </span>
                  )}
                  <ArrowUpRight size={17} />
                </div>
                <Preview ad={a} />
                <div className={s.copy}>
                  <small>
                    <Layers3 size={13} />
                    {fmt(a)} ·{" "}
                    {a.markets.length
                      ? a.markets.map(market).join(", ")
                      : "Country unknown"}
                  </small>
                  <strong dir="auto">{title(a)}</strong>
                  {(a.image_url || a.preview_url || a.ocr?.text) && (
                    <span className={s.evidence} data-state={a.ocr?.status}>
                      {evidence(a)}
                    </span>
                  )}
                  <small>
                    {a.last_shown
                      ? "Last shown " + date(a.last_shown)
                      : a.started_on
                        ? "Started " + date(a.started_on)
                        : "Observed " + date(a.last_seen)}
                  </small>
                </div>
              </button>
            ))}
          </div>
          <div className={s.pager}>
            <button
              disabled={data.page <= 1}
              onClick={() => {
                change("page", String(data.page - 1));
                start.current?.scrollIntoView();
              }}
            >
              Previous
            </button>
            Page {data.page} of {data.pages}
            <button
              disabled={data.page >= data.pages}
              onClick={() => {
                change("page", String(data.page + 1));
                start.current?.scrollIntoView();
              }}
            >
              Next
            </button>
          </div>
          {modal !== null && (
            <Panel
              data={data}
              source={source}
              index={modal}
              move={setModal}
              close={() => setModal(null)}
            />
          )}
        </>
      )}
    </div>
  );
}
