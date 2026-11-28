"use client";

import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  Users,
  Users2,
  DollarSign,
  Briefcase,
  UserPlus,
  Cpu,
  Settings,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  GripVertical,
  LayoutTemplate,
  Newspaper,
  Plus,
  RotateCcw,
  MoreHorizontal,
  Check,
  X,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { ServerUser } from "@/lib/auth/types";
import { getInitials } from "@/lib/auth/types";

const W_EXPANDED = 240;
const W_COLLAPSED = 56;
const STORAGE_KEY = "rivalmap:sidebar:v2";

type NavId =
  | "financial"
  | "governance"
  | "hiring"
  | "technology"
  | "news"
  | "canvas";

type NavItem = {
  id: NavId;
  name: string;
  icon: React.ElementType;
  href: string;
};

const WORKSPACE_ITEMS = [
  { id: "intel", name: "Executive Briefing", icon: Activity, href: "/" },
  { id: "competitors", name: "Providers & Competitors", icon: Users, href: "/competitors" },
  { id: "add", name: "Add Provider", icon: Plus, href: "/onboarding/competitor/new" },
  { id: "team", name: "Team", icon: Users2, href: "/team" },
  { id: "settings", name: "Workspace Settings", icon: Settings, href: "/settings" },
] as const;

const INTELLIGENCE_ITEMS: Record<NavId, NavItem> = {
  financial: { id: "financial", name: "Financial Intelligence", icon: DollarSign, href: "/financials" },
  governance: { id: "governance", name: "Governance & Leadership", icon: Briefcase, href: "/governance" },
  hiring: { id: "hiring", name: "Talent & Workforce", icon: UserPlus, href: "/hiring" },
  technology: { id: "technology", name: "Digital & Technology", icon: Cpu, href: "/technology" },
  news: { id: "news", name: "Market Developments", icon: Newspaper, href: "/news" },
  canvas: { id: "canvas", name: "Opportunity Canvas", icon: LayoutTemplate, href: "/canvas" },
};

const DEFAULT_ORDER: NavId[] = [
  "financial",
  "governance",
  "hiring",
  "technology",
  "news",
  "canvas",
];

const isNavId = (value: unknown): value is NavId =>
  typeof value === "string" && value in INTELLIGENCE_ITEMS;

function normalizeOrder(value: unknown): NavId[] {
  const incoming = Array.isArray(value) ? value.filter(isNavId) : [];
  const unique = [...new Set(incoming)];
  return [...unique, ...DEFAULT_ORDER.filter((id) => !unique.includes(id))];
}

function getActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

function emitNavigationDebug(type: string, details: Record<string, unknown>) {
  try {
    if (window.localStorage.getItem("rivalmap:nav-debug") !== "1") return;
    window.dispatchEvent(new CustomEvent("rivalmap:navigation-debug", { detail: { type, details } }));
  } catch {
    // Diagnostics must never interfere with navigation.
  }
}

function NavItem({
  item,
  isCollapsed,
  isEditing = false,
  draggable = false,
  onDragStart,
  onDragOver,
  onDrop,
  onNavigate,
}: {
  item: { name: string; icon: React.ElementType; href: string };
  isCollapsed: boolean;
  isEditing?: boolean;
  draggable?: boolean;
  onDragStart?: () => void;
  onDragOver?: (event: React.DragEvent<HTMLAnchorElement>) => void;
  onDrop?: () => void;
  onNavigate?: (event: React.MouseEvent<HTMLAnchorElement>) => void;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const isActive = getActive(pathname, item.href);

  const handleNavigation = (event: React.MouseEvent<HTMLAnchorElement>) => {
    if (isEditing) {
      event.preventDefault();
      return;
    }
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

    event.preventDefault();
    onNavigate?.(event);
    if (typeof window === "undefined" || pathname === item.href) return;

    const startedAt = performance.now();
    const startingPath = window.location.pathname;
    emitNavigationDebug("ROUTER_PUSH_ATTEMPT", {
      label: item.name, href: item.href, pathname, startingPath, mode: "client-router",
    });

    try {
      router.push(item.href);
    } catch (error) {
      emitNavigationDebug("ROUTER_PUSH_THROW", {
        label: item.name, href: item.href,
        error: error instanceof Error ? error.message : String(error),
      });
      window.location.assign(item.href);
      return;
    }

    // If the client router does not update the URL, use the browser's native
    // navigation. This keeps a broken soft-navigation from becoming a dead click.
    window.setTimeout(() => {
      if (window.location.pathname === startingPath) {
        emitNavigationDebug("ROUTER_PUSH_STALLED_FALLBACK", {
          label: item.name, href: item.href, currentPath: window.location.pathname,
          elapsedMs: Math.round(performance.now() - startedAt), action: "window.location.assign",
        });
        window.location.assign(item.href);
      }
    }, 900);
  };

  const prefetchRoute = () => {
    if (isEditing) return;
    try {
      router.prefetch(item.href);
      emitNavigationDebug("ROUTE_PREFETCH_REQUESTED", { label: item.name, href: item.href });
    } catch (error) {
      emitNavigationDebug("ROUTE_PREFETCH_FAILED", {
        label: item.name, href: item.href,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  };

  return (
    <a
      href={isEditing ? "#" : item.href}
      data-rm-nav-item={item.name}
      data-rm-nav-href={item.href}
      data-rm-nav-editing={isEditing ? "true" : "false"}
      onClick={handleNavigation}
      onMouseEnter={prefetchRoute}
      onFocus={prefetchRoute}
      title={!isEditing && isCollapsed ? item.name : undefined}
      draggable={draggable}
      onDragStart={onDragStart ? () => onDragStart() : undefined}
      onDragOver={onDragOver}
      onDrop={onDrop}
      className={cn(
        "relative flex min-w-0 items-center transition-all duration-200 group select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2",
        isCollapsed ? "justify-center h-10 w-full rounded-xl" : "h-11 w-full px-3 gap-3 rounded-xl",
        isEditing ? "cursor-grab active:cursor-grabbing" : "",
        isActive && !isEditing
          ? "bg-[var(--sidebar-active-bg)] text-[var(--sidebar-active-fg)] shadow-sm"
          : "text-[var(--sidebar-muted)] hover:bg-[var(--sidebar-hover-bg)] hover:text-[var(--sidebar-fg)]"
      )}
      aria-current={isActive ? "page" : undefined}
      aria-disabled={isEditing}
    >

      {isEditing && !isCollapsed && (
        <GripVertical className="w-4 h-4 text-[var(--sidebar-subtle)] shrink-0" strokeWidth={2} />
      )}

      <item.icon
        className={cn(
          "w-[18px] h-[18px] shrink-0 transition-colors",
          isActive && !isEditing
            ? "text-[var(--accent)]"
            : "text-[var(--sidebar-subtle)] group-hover:text-[var(--accent)]"
        )}
        strokeWidth={isActive ? 2.5 : 2}
      />

      {!isCollapsed && (
        <span className="truncate text-[13px] font-semibold leading-none">{item.name}</span>
      )}
    </a>
  );
}

export default function Sidebar({
  isCollapsed,
  setIsCollapsed,
  serverUser,
  mounted = false,
}: {
  isCollapsed: boolean;
  setIsCollapsed: (val: boolean) => void;
  serverUser?: ServerUser | null;
  mounted?: boolean;
}) {
  const [accountOpen, setAccountOpen] = useState(false);

  const handleNavigate = useCallback(() => {
    setAccountOpen(false);
    // On narrow screens the sidebar is a modal drawer. Close it immediately so
    // the newly selected page is not left hidden behind the backdrop.
    if (typeof window !== "undefined" && window.matchMedia("(max-width: 767px)").matches) {
      setIsCollapsed(true);
    }
  }, [setIsCollapsed]);
  const displayName = serverUser?.member?.profile.fullName ?? serverUser?.email ?? "—";
  const displayRole = serverUser?.member?.role?.trim() ?? "";
  const displayRoleLabel = displayRole ? displayRole.toUpperCase() : "WORKSPACE MEMBER";
  const displayInitials = getInitials(
    serverUser?.member?.profile.fullName ?? null,
    serverUser?.email
  );

  const [order, setOrder] = useState<NavId[]>(DEFAULT_ORDER);
  const [isEditing, setIsEditing] = useState(false);
  const [draggedId, setDraggedId] = useState<NavId | null>(null);
  const [hasSaved, setHasSaved] = useState(false);

  const orderedItems = useMemo(
    () => order.map((id) => INTELLIGENCE_ITEMS[id]),
    [order]
  );

  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (!stored) return;
      const parsed = JSON.parse(stored) as { order?: unknown };
      setOrder(normalizeOrder(parsed?.order));
    } catch {
      // Ignore malformed local preference data.
    }
  }, []);

  const persist = useCallback(async (nextOrder: NavId[]) => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ order: nextOrder, updatedAt: new Date().toISOString() })
    );

    // Service-role Supabase credentials MUST stay server-side.
    // The API route should authenticate the current user and then persist this preference.
    try {
      await fetch("/api/preferences/sidebar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ order: nextOrder }),
        keepalive: true,
      });
      setHasSaved(true);
      window.setTimeout(() => setHasSaved(false), 1400);
    } catch {
      // localStorage remains the fast fallback if the server save is unavailable.
    }
  }, []);

  const updateOrder = useCallback(
    (nextOrder: NavId[]) => {
      setOrder(nextOrder);
      void persist(nextOrder);
    },
    [persist]
  );

  const move = (id: NavId, direction: -1 | 1) => {
    const index = order.indexOf(id);
    const target = index + direction;
    if (index < 0 || target < 0 || target >= order.length) return;
    const next = [...order];
    [next[index], next[target]] = [next[target], next[index]];
    updateOrder(next);
  };

  const resetOrder = () => updateOrder([...DEFAULT_ORDER]);

  const handleDrop = (targetId: NavId) => {
    if (!draggedId || draggedId === targetId) return;
    const next = [...order];
    const from = next.indexOf(draggedId);
    const to = next.indexOf(targetId);
    if (from < 0 || to < 0) return;
    next.splice(from, 1);
    next.splice(to, 0, draggedId);
    setDraggedId(null);
    updateOrder(next);
  };

  return (
    <>
      {/* Mobile overlay — cinematic fade-in, only client-side */}
      {mounted && !isCollapsed && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          className="fixed inset-0 z-40 bg-black/70 backdrop-blur-[3px] md:hidden"
          onClick={() => setIsCollapsed(true)}
        />
      )}
      
      <motion.aside
        initial={false}
        animate={{
          width: isCollapsed ? W_COLLAPSED : W_EXPANDED,
        }}
        transition={{
          type: "tween",
          duration: 0.16,
          ease: "easeOut",
        }}
        className={cn(
          "h-screen bg-[var(--sidebar)] text-[var(--sidebar-fg)] flex flex-col shrink-0 z-50 relative",
          "fixed md:relative top-0 left-0",
          "border-r border-[var(--sidebar-border)] shadow-sm md:shadow-none",
          "max-md:!w-[220px]",
          isCollapsed ? "max-md:-translate-x-full" : "max-md:translate-x-0"
        )}
        style={{
          transitionProperty: 'transform',
          transitionDuration: '0.18s',
          transitionTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
        }}
      >
      {/* Brand */}
      <div
        className={cn(
          "h-[64px] flex items-center shrink-0 border-b border-[var(--sidebar-border)]",
          isCollapsed ? "justify-center px-2" : "px-5 gap-3"
        )}
      >
        <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[var(--accent)] to-[var(--accent-strong)] flex items-center justify-center text-white font-black text-[14px] shadow-lg shadow-[#E64A19]/20 shrink-0">
          R
        </div>
        {!isCollapsed && (
          <>
            <span
              className="text-[17px] font-black text-[var(--sidebar-fg)] tracking-tight flex-1"
              style={{ fontFamily: "var(--font-display, sans-serif)" }}
            >
              RivalMap
            </span>
            {/* Close button — visible on mobile only */}
            <button
              type="button"
              onClick={() => setIsCollapsed(true)}
              className="md:hidden w-8 h-8 rounded-xl flex items-center justify-center text-[var(--sidebar-muted)] hover:text-[var(--sidebar-fg)] hover:bg-[var(--sidebar-hover-bg)] transition-colors shrink-0"
              aria-label="Close sidebar"
            >
              <X className="w-4 h-4" />
            </button>
          </>
        )}
      </div>

      {/* Navigation */}
      <div className={cn("min-h-0 flex-1 overflow-y-auto overscroll-contain scrollbar-hide py-5", isCollapsed ? "px-2" : "px-3")}>
        {/* Workspace */}
        <section className="mb-8">
          {!isCollapsed ? (
            <div className="px-3 mb-3 text-[10px] font-bold tracking-[0.2em] text-[var(--sidebar-subtle)] uppercase">
              Main
            </div>
          ) : (
            <div className="h-px bg-[var(--sidebar-border)] mx-2 mb-3" />
          )}

          <div className="space-y-0.5">
            {WORKSPACE_ITEMS.map((item) => (
              <NavItem key={item.id} item={item} isCollapsed={isCollapsed} onNavigate={handleNavigate} />
            ))}
          </div>
        </section>

        {/* Intelligence */}
        <section>
          <div className="flex items-center justify-between px-3 mb-3">
            {!isCollapsed ? (
              <span className="text-[10px] font-bold tracking-[0.2em] text-[var(--sidebar-subtle)] uppercase">
                Intelligence
              </span>
            ) : (
              <div className="h-px bg-[var(--sidebar-border)] w-full" />
            )}
          </div>

          <div className="space-y-0.5">
            {orderedItems.map((item) => (
              <div key={item.id} className="relative group">
                <NavItem
                  item={item}
                  isCollapsed={isCollapsed}
                  isEditing={isEditing}
                  onNavigate={handleNavigate}
                  draggable={!isCollapsed && isEditing}
                  onDragStart={() => setDraggedId(item.id)}
                  onDragOver={(event) => {
                    if (!isEditing) return;
                    event.preventDefault();
                    event.dataTransfer.dropEffect = "move";
                  }}
                  onDrop={() => handleDrop(item.id)}
                />

                {isEditing && !isCollapsed && (
                  <div className="absolute right-1 top-1/2 -translate-y-1/2 hidden group-hover:flex items-center gap-0.5 rounded-md bg-white shadow-sm border border-gray-200 p-0.5">
                    <button
                      type="button"
                      onClick={() => move(item.id, -1)}
                      disabled={order[0] === item.id}
                      className="w-5 h-5 rounded text-gray-400 hover:text-gray-700 hover:bg-gray-50 disabled:opacity-20"
                      title="Move up"
                    >
                      <ChevronDown className="w-3 h-3 rotate-180 mx-auto" />
                    </button>
                    <button
                      type="button"
                      onClick={() => move(item.id, 1)}
                      disabled={order[order.length - 1] === item.id}
                      className="w-5 h-5 rounded text-gray-400 hover:text-gray-700 hover:bg-gray-50 disabled:opacity-20"
                      title="Move down"
                    >
                      <ChevronDown className="w-3 h-3 mx-auto" />
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Footer */}
      <div className={cn("relative border-t border-[var(--sidebar-border)] shrink-0 bg-[var(--sidebar-footer-bg)]", isCollapsed ? "px-2 py-3" : "px-4 py-4")}>
        {!isCollapsed && isEditing && (
          <div className="mb-3 rounded-xl border border-[var(--accent)]/20 bg-[var(--accent-soft)] px-3 py-2.5">
            <div className="flex items-start gap-2.5">
              <GripVertical className="w-4 h-4 text-[var(--accent)] mt-0.5 shrink-0" />
              <div className="min-w-0">
                <p className="text-[12px] font-semibold text-[var(--sidebar-fg)]">Customize navigation</p>
                <p className="text-[11px] text-[var(--sidebar-muted)] leading-relaxed mt-1">
                  Drag modules into your preferred order.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Account */}
        <button
          type="button"
          onClick={() => setAccountOpen((open) => !open)}
          aria-label="Open account details"
          aria-expanded={accountOpen}
          className={cn(
            "w-full flex items-center rounded-2xl transition-colors hover:bg-[var(--sidebar-hover-bg)] mb-2",
            isCollapsed ? "justify-center h-10" : "px-2 py-2 gap-3",
            accountOpen && "bg-[var(--sidebar-hover-bg)]"
          )}
          title={isCollapsed ? displayName : undefined}
        >
          <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-[var(--accent)] to-[var(--accent-strong)] text-white flex items-center justify-center font-bold shrink-0 text-[11px] shadow-sm">
            {displayInitials}
          </div>
          {!isCollapsed && (
            <div className="min-w-0 text-left flex-1">
              <div className="text-[13px] font-semibold text-[var(--sidebar-fg)] truncate leading-tight">
                {displayName}
              </div>
              <div className="text-[11px] font-extrabold tracking-wide text-[var(--sidebar-muted)] truncate mt-0.5">
                {displayRoleLabel}
              </div>
            </div>
          )}
          {!isCollapsed && <ChevronRight className="w-4 h-4 text-[var(--sidebar-subtle)]" />}
        </button>

        {accountOpen && (
          <div className={cn(
            "absolute z-[100] w-56 rounded-xl border border-[var(--sidebar-border)] bg-white p-3 shadow-xl",
            isCollapsed ? "left-14 bottom-20" : "left-4 right-4 bottom-24"
          )}>
            <p className="truncate text-[12px] font-extrabold text-[var(--sidebar-fg)]">{displayName}</p>
            <p className="mt-0.5 text-[10px] text-[var(--sidebar-muted)]">{serverUser?.email ?? "Signed-in workspace member"}</p>
            <p className="mt-2 inline-flex rounded-md bg-[var(--sidebar-hover-bg)] px-2 py-1 text-[10px] font-extrabold tracking-wide text-[var(--sidebar-muted)]">
              {displayRoleLabel}
            </p>
            <div className="mt-3 border-t border-[var(--sidebar-border)] pt-2">
              <Link href="/team" onClick={() => handleNavigate()} className="flex items-center justify-between rounded-lg px-2 py-2 text-[11px] font-bold text-[var(--sidebar-fg)] hover:bg-[var(--sidebar-hover-bg)]">
                Manage workspace <ChevronRight className="h-3.5 w-3.5" />
              </Link>
              <button type="button" onClick={() => setAccountOpen(false)} className="mt-1 w-full rounded-lg px-2 py-2 text-left text-[10px] font-semibold text-[var(--sidebar-muted)] hover:bg-[var(--sidebar-hover-bg)] hover:text-[var(--sidebar-fg)]">
                Close account card
              </button>
            </div>
          </div>
        )}

        {!isCollapsed && (
          <div className="mt-2 flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsCollapsed(true)}
              className="flex-1 h-9 flex items-center gap-2 px-3 rounded-xl text-[12px] font-medium text-[var(--sidebar-muted)] hover:bg-[var(--sidebar-hover-bg)] hover:text-[var(--sidebar-fg)] transition-colors hidden md:flex"
            >
              <ChevronLeft className="w-4 h-4" />
              Collapse
            </button>

            <button
              type="button"
              onClick={() => setIsEditing((value) => !value)}
              className={cn(
                "h-9 w-9 rounded-xl flex items-center justify-center transition-colors",
                isEditing
                  ? "bg-[var(--accent)] text-white"
                  : "text-[var(--sidebar-muted)] hover:bg-[var(--sidebar-hover-bg)] hover:text-[var(--sidebar-fg)]"
              )}
              title="Customize navigation"
              aria-label="Customize navigation"
            >
              {isEditing ? <Check className="w-4 h-4" /> : <MoreHorizontal className="w-4 h-4" />}
            </button>
          </div>
        )}

        {isCollapsed && (
          <button
            type="button"
            onClick={() => setIsCollapsed(false)}
            title="Expand sidebar"
            className="mt-2 w-full h-10 rounded-xl flex items-center justify-center text-[var(--sidebar-muted)] hover:bg-[var(--sidebar-hover-bg)] hover:text-[var(--sidebar-fg)] transition-colors hidden md:flex"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        )}

        {isEditing && !isCollapsed && (
          <div className="mt-3 flex items-center justify-between px-1">
            <button
              type="button"
              onClick={resetOrder}
              className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[var(--sidebar-muted)] hover:text-[var(--sidebar-fg)] transition-colors"
            >
              <RotateCcw className="w-3 h-3" />
              Reset default
            </button>
            <span className="text-[10px] text-[var(--sidebar-subtle)]">
              {hasSaved ? "Saved" : "Autosaves"}
            </span>
          </div>
        )}

        {isEditing && !isCollapsed && (
          <button
            type="button"
            onClick={() => setIsEditing(false)}
            className="mt-3 w-full h-8 rounded-lg text-[11px] font-bold text-[var(--sidebar-muted)] hover:bg-[var(--sidebar-hover-bg)] hover:text-[var(--sidebar-fg)] transition-colors border border-[var(--sidebar-border)]"
          >
            Done
          </button>
        )}
      </div>
    </motion.aside>
    </>
  );
}
