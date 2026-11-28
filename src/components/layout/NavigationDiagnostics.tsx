"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { Activity, ChevronDown, ChevronUp, Clipboard, Trash2, X } from "lucide-react";

type DiagnosticEntry = {
  id: number;
  time: string;
  type: string;
  details: Record<string, unknown>;
};

const STORAGE_KEY = "rivalmap:nav-debug";
const MAX_ENTRIES = 60;

function describeElement(element: Element | null) {
  if (!element) return null;
  const html = element as HTMLElement;
  const style = window.getComputedStyle(element);
  const text = (html.innerText || html.textContent || "").replace(/\s+/g, " ").trim();

  return {
    tag: element.tagName.toLowerCase(),
    id: element.id || undefined,
    role: element.getAttribute("role") || undefined,
    text: text.slice(0, 90) || undefined,
    href: element instanceof HTMLAnchorElement ? element.href : undefined,
    navItem: element.getAttribute("data-rm-nav-item") || undefined,
    navHref: element.getAttribute("data-rm-nav-href") || undefined,
    editing: element.getAttribute("data-rm-nav-editing") || undefined,
    disabled: element instanceof HTMLButtonElement ? element.disabled : undefined,
    ariaDisabled: element.getAttribute("aria-disabled") || undefined,
    pointerEvents: style.pointerEvents,
    position: style.position,
    zIndex: style.zIndex,
    className: typeof html.className === "string" ? html.className.slice(0, 180) : undefined,
  };
}

export default function NavigationDiagnostics() {
  const pathname = usePathname();
  const [enabled, setEnabled] = useState(false);
  const [expanded, setExpanded] = useState(true);
  const [entries, setEntries] = useState<DiagnosticEntry[]>([]);
  const nextId = useRef(1);
  const pendingTimers = useRef<number[]>([]);

  const addEntry = useCallback((type: string, details: Record<string, unknown>) => {
    const entry: DiagnosticEntry = {
      id: nextId.current++,
      time: new Date().toLocaleTimeString(),
      type,
      details,
    };
    setEntries((current) => [entry, ...current].slice(0, MAX_ENTRIES));
    console.info(`[RivalMapNavDebug] ${type}`, details);
  }, []);

  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get("navDebug") === "1") {
        window.localStorage.setItem(STORAGE_KEY, "1");
        setEnabled(true);
      } else if (params.get("navDebug") === "0") {
        window.localStorage.removeItem(STORAGE_KEY);
        setEnabled(false);
      } else {
        setEnabled(window.localStorage.getItem(STORAGE_KEY) === "1");
      }
    } catch {
      setEnabled(new URLSearchParams(window.location.search).get("navDebug") === "1");
    }
  }, []);

  useEffect(() => {
    if (!enabled) return;

    addEntry("DEBUG_ENABLED", {
      href: window.location.href,
      pathname,
      viewport: { width: window.innerWidth, height: window.innerHeight },
      userAgent: navigator.userAgent,
      note: "Click a sidebar item or any other control. The panel and browser console will record what receives the click and what happens next.",
    });

    const handleClick = (event: MouseEvent) => {
      const rawTarget = event.target instanceof Element
        ? event.target
        : event.target instanceof Node
          ? event.target.parentElement
          : null;

      if (!rawTarget || rawTarget.closest("[data-nav-debug-ignore='true']")) return;

      const action = rawTarget.closest("a[href], button, [role='button'], [role='menuitem'], [data-rm-nav-debug]");
      const anchor = action instanceof HTMLAnchorElement ? action : null;
      const rect = action?.getBoundingClientRect();
      const stack = document.elementsFromPoint(event.clientX, event.clientY).slice(0, 6).map(describeElement);
      const details = {
        target: describeElement(rawTarget),
        action: describeElement(action),
        pointer: { x: event.clientX, y: event.clientY, button: event.button },
        hitTestStack: stack,
        currentUrl: window.location.href,
        defaultPreventedAtCapture: event.defaultPrevented,
        actionRect: rect ? { x: Math.round(rect.x), y: Math.round(rect.y), width: Math.round(rect.width), height: Math.round(rect.height) } : undefined,
        isTrusted: event.isTrusted,
        modifiers: { ctrl: event.ctrlKey, meta: event.metaKey, shift: event.shiftKey, alt: event.altKey },
      };

      addEntry("CLICK_CAPTURED", details);

      let defaultPreventedAfterDispatch = event.defaultPrevented;
      const dispatchTimer = window.setTimeout(() => {
        defaultPreventedAfterDispatch = event.defaultPrevented;
        addEntry("CLICK_DISPATCHED", {
          action: describeElement(action),
          defaultPrevented: defaultPreventedAfterDispatch,
          note: defaultPreventedAfterDispatch
            ? "A handler called preventDefault. This may be expected for Next.js client-side Link navigation; check whether a ROUTE_CHANGED entry follows."
            : "No handler prevented the browser's default click action.",
        });
      }, 0);
      pendingTimers.current.push(dispatchTimer);

      if (!anchor || anchor.target === "_blank" || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

      const destination = new URL(anchor.href, window.location.href);
      if (destination.origin !== window.location.origin || destination.hash && destination.pathname === window.location.pathname && destination.search === window.location.search) return;

      const startUrl = window.location.href;
      const navTimer = window.setTimeout(() => {
        if (window.location.href === startUrl) {
          addEntry("NO_ROUTE_CHANGE_AFTER_1800MS", {
            clickedHref: destination.href,
            currentUrl: window.location.href,
            defaultPrevented: defaultPreventedAfterDispatch,
            navItem: anchor.getAttribute("data-rm-nav-item"),
            hint: "The click reached this link, but the URL did not change. Check preventDefault, middleware redirects, router errors, and the network entries below.",
          });
        }
      }, 1800);
      pendingTimers.current.push(navTimer);
    };

    const handleError = (event: ErrorEvent) => addEntry("WINDOW_ERROR", {
      message: event.message,
      filename: event.filename,
      line: event.lineno,
      column: event.colno,
    });

    const handleRejection = (event: PromiseRejectionEvent) => addEntry("UNHANDLED_REJECTION", {
      reason: String(event.reason),
    });

    const handlePopState = () => addEntry("POPSTATE", { href: window.location.href });
    const handleHashChange = () => addEntry("HASH_CHANGE", { href: window.location.href });

    const handleNavigationDiagnostic = (event: Event) => {
      const custom = event as CustomEvent<{ type?: string; details?: Record<string, unknown> }>;
      addEntry(custom.detail?.type || "NAVIGATION_DIAGNOSTIC", custom.detail?.details || {});
    };

    document.addEventListener("click", handleClick, true);
    window.addEventListener("rivalmap:navigation-debug", handleNavigationDiagnostic);
    window.addEventListener("error", handleError);
    window.addEventListener("unhandledrejection", handleRejection);
    window.addEventListener("popstate", handlePopState);
    window.addEventListener("hashchange", handleHashChange);

    // Observe route/data requests only while diagnostics are explicitly enabled.
    // The wrapper returns the original Response unchanged.
    const originalFetch = window.fetch;
    const wrappedFetch: typeof window.fetch = async (input, init) => {
      const requestUrl = typeof input === "string"
        ? input
        : input instanceof URL
          ? input.href
          : input.url;
      const startedAt = performance.now();
      try {
        const response = await originalFetch(input, init);
        const durationMs = Math.round(performance.now() - startedAt);
        if (!response.ok || durationMs >= 1200) {
          addEntry(response.ok ? "SLOW_FETCH" : "FETCH_HTTP_ERROR", {
            url: response.url || requestUrl,
            status: response.status,
            durationMs,
            method: init?.method || (input instanceof Request ? input.method : "GET"),
          });
        }
        return response;
      } catch (error) {
        addEntry("FETCH_REJECTED", {
          url: requestUrl,
          durationMs: Math.round(performance.now() - startedAt),
          error: error instanceof Error ? error.message : String(error),
        });
        throw error;
      }
    };
    window.fetch = wrappedFetch;

    return () => {
      document.removeEventListener("click", handleClick, true);
      window.removeEventListener("rivalmap:navigation-debug", handleNavigationDiagnostic);
      window.removeEventListener("error", handleError);
      window.removeEventListener("unhandledrejection", handleRejection);
      window.removeEventListener("popstate", handlePopState);
      window.removeEventListener("hashchange", handleHashChange);
      if (window.fetch === wrappedFetch) window.fetch = originalFetch;
      pendingTimers.current.forEach((timer) => window.clearTimeout(timer));
      pendingTimers.current = [];
    };
  }, [enabled, pathname, addEntry]);

  useEffect(() => {
    if (enabled) {
      addEntry("ROUTE_RENDERED", { pathname, href: window.location.href });
    }
  }, [pathname, enabled, addEntry]);

  const disable = () => {
    try { window.localStorage.removeItem(STORAGE_KEY); } catch {}
    setEnabled(false);
    setEntries([]);
  };

  const copyLog = async () => {
    const text = entries.map((entry) =>
      `[${entry.time}] ${entry.type} ${JSON.stringify(entry.details)}`
    ).join("\n");
    try {
      await navigator.clipboard.writeText(text);
      addEntry("LOG_COPIED", { entries: entries.length });
    } catch (error) {
      addEntry("CLIPBOARD_ERROR", { error: error instanceof Error ? error.message : String(error) });
    }
  };

  if (!enabled) return null;

  return (
    <section
      data-nav-debug-ignore="true"
      aria-label="RivalMap navigation diagnostics"
      className="fixed bottom-3 right-3 z-[9999] w-[min(420px,calc(100vw-24px))] overflow-hidden rounded-xl border border-cyan-400/40 bg-slate-950 text-slate-100 shadow-2xl shadow-black/30"
    >
      <div className="flex items-center justify-between gap-2 border-b border-slate-700 px-3 py-2.5">
        <div className="flex min-w-0 items-center gap-2">
          <Activity className="h-4 w-4 shrink-0 text-cyan-300" />
          <div className="min-w-0">
            <p className="text-[11px] font-extrabold tracking-wide">Navigation diagnostics</p>
            <p className="truncate text-[9px] text-slate-400">Current route: {pathname} · {entries.length} events</p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <button type="button" onClick={copyLog} title="Copy diagnostic log" className="rounded-md p-1.5 text-slate-300 hover:bg-slate-800 hover:text-white"><Clipboard className="h-3.5 w-3.5" /></button>
          <button type="button" onClick={() => setEntries([])} title="Clear log" className="rounded-md p-1.5 text-slate-300 hover:bg-slate-800 hover:text-white"><Trash2 className="h-3.5 w-3.5" /></button>
          <button type="button" onClick={() => setExpanded((value) => !value)} title={expanded ? "Minimize diagnostics" : "Expand diagnostics"} className="rounded-md p-1.5 text-slate-300 hover:bg-slate-800 hover:text-white">{expanded ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronUp className="h-3.5 w-3.5" />}</button>
          <button type="button" onClick={disable} title="Disable diagnostics" className="rounded-md p-1.5 text-slate-300 hover:bg-red-950 hover:text-red-200"><X className="h-3.5 w-3.5" /></button>
        </div>
      </div>
      {expanded && (
        <div className="max-h-[290px] overflow-y-auto px-3 py-2">
          {entries.length === 0 ? (
            <p className="py-4 text-center text-[10px] text-slate-400">Waiting for clicks…</p>
          ) : (
            <ol className="space-y-2">
              {entries.map((entry) => (
                <li key={entry.id} className="border-b border-slate-800 pb-2 last:border-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className={`text-[9px] font-extrabold tracking-wide ${entry.type.includes("ERROR") || entry.type.includes("REJECTED") || entry.type.includes("NO_ROUTE") ? "text-red-300" : entry.type.includes("ROUTE") ? "text-emerald-300" : "text-cyan-300"}`}>{entry.type}</span>
                    <span className="text-[9px] text-slate-500">{entry.time}</span>
                  </div>
                  <pre className="mt-1 whitespace-pre-wrap break-words font-mono text-[9px] leading-relaxed text-slate-300">{JSON.stringify(entry.details, null, 2)}</pre>
                </li>
              ))}
            </ol>
          )}
        </div>
      )}
      <div className="flex items-center justify-between border-t border-slate-700 px-3 py-1.5">
        <span className="text-[9px] text-slate-500">Also logging to browser console as [RivalMapNavDebug]</span>
        <button type="button" onClick={disable} className="text-[9px] font-bold text-red-300 hover:text-red-200">Turn off</button>
      </div>
    </section>
  );
}
