"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Palette } from "lucide-react";
import Link from "next/link";
import {
  applyWorkspaceTheme,
  isWorkspaceTheme,
  WORKSPACE_THEMES,
  type WorkspaceThemeId,
} from "@/lib/workspace/settings";

export default function WorkspaceThemeSwitcher() {
  const [open, setOpen] = useState(false);
  const [activeTheme, setActiveTheme] = useState<WorkspaceThemeId>("executive-light");
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const syncTheme = () => {
      const current = document.documentElement.dataset.theme;
      if (isWorkspaceTheme(current)) setActiveTheme(current);
    };
    syncTheme();

    const onPointerDown = (event: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };

    window.addEventListener("rivalmap:workspace-theme-change", syncTheme);
    window.addEventListener("storage", syncTheme);
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("rivalmap:workspace-theme-change", syncTheme);
      window.removeEventListener("storage", syncTheme);
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  const chooseTheme = (theme: WorkspaceThemeId) => {
    applyWorkspaceTheme(theme);
    setActiveTheme(theme);
    setOpen(false);
  };

  return (
    <div className="relative" ref={rootRef}>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-label="Change workspace theme"
        aria-haspopup="dialog"
        aria-expanded={open}
        title="Change appearance"
        className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-[var(--sidebar-muted)] transition hover:bg-[var(--sidebar-hover-bg)] hover:text-[var(--accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2"
      >
        <Palette className="h-[18px] w-[18px]" />
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Choose a workspace theme"
          className="absolute right-0 top-12 z-[120] w-[min(90vw,360px)] overflow-hidden rounded-2xl border border-[var(--border)] bg-white shadow-2xl"
        >
          <div className="border-b border-[var(--border)] px-4 py-3">
            <p className="text-[13px] font-extrabold text-[var(--foreground)]">Workspace appearance</p>
            <p className="mt-0.5 text-[10px] leading-relaxed text-[var(--text-secondary)]">Switch instantly. Your pages and data stay the same.</p>
          </div>
          <div className="grid max-h-[min(62vh,480px)] grid-cols-2 gap-2 overflow-y-auto p-3">
            {WORKSPACE_THEMES.map((theme) => {
              const selected = activeTheme === theme.id;
              return (
                <button
                  key={theme.id}
                  type="button"
                  onClick={() => chooseTheme(theme.id)}
                  aria-pressed={selected}
                  className={`group rounded-xl border p-2 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${selected ? "border-[var(--accent)] bg-[var(--accent-soft)]" : "border-[var(--border)] hover:border-[var(--accent)]"}`}
                >
                  <span className="flex h-12 overflow-hidden rounded-lg border" style={{ background: theme.preview[0], borderColor: theme.preview[2] }}>
                    <span className="w-2/5 border-r" style={{ background: theme.preview[0], borderColor: theme.preview[2] }} />
                    <span className="flex-1 p-2">
                      <span className="block h-2 w-3/4 rounded-full" style={{ background: theme.preview[1] }} />
                      <span className="mt-2 block h-2 w-full rounded-full" style={{ background: theme.preview[2] }} />
                    </span>
                  </span>
                  <span className="mt-2 flex items-center justify-between gap-1">
                    <span className="min-w-0 truncate text-[10px] font-extrabold text-[var(--foreground)]">{theme.name}</span>
                    {selected && <Check className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />}
                  </span>
                </button>
              );
            })}
          </div>
          <div className="border-t border-[var(--border)] px-4 py-2">
            <Link href="/settings#appearance" onClick={() => setOpen(false)} className="text-[10px] font-bold text-[var(--accent)] hover:underline">All workspace preferences</Link>
          </div>
        </div>
      )}
    </div>
  );
}
