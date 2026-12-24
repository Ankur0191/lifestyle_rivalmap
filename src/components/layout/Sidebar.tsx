"use client";

import {useResearch} from "./Research";
import {useNotificationControls} from "@/components/notifications/NotificationCenter";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity, FileText, Megaphone, BookOpen, Bookmark, Bell, Pin, Columns2, Sunrise, Layers, Target, ChartColumn, Compass,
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
  TrendingUp,
  Newspaper,
  Plus,
  RotateCcw,
  MoreHorizontal,
  Check,
  X,
} from "lucide-react";

import { useCallback, useEffect, useMemo, useState } from "react";



const W_EXPANDED = 236;
const W_COLLAPSED = 64;
const STORAGE_KEY = "rivalmap:sidebar:v2";

type NavId =
  | "financial"
  | "governance"
  | "hiring"
  | "technology";

type NavItem = {
  id: NavId;
  name: string;
  icon: React.ElementType;
  href: string;
};

const WORKSPACE_ITEMS = [
  { id: "intel", name: "Command Center", icon: Activity, href: "/" },
  { id: "competitors", name: "Competitors", icon: Users, href: "/competitors" },
  { id: "add", name: "Add Competitor", icon: Plus, href: "/onboarding/competitor/new" },
  { id: "team", name: "Team", icon: Users2, href: "/team" },
  { id: "settings", name: "Workspace Settings", icon: Settings, href: "/settings" },
] as const;

const INTELLIGENCE_ITEMS: Record<NavId, NavItem> = {
  financial: { id: "financial", name: "Financials", icon: DollarSign, href: "/financials" },
  governance: { id: "governance", name: "Leadership", icon: Briefcase, href: "/governance" },
  hiring: { id: "hiring", name: "Hiring", icon: UserPlus, href: "/hiring" },
  technology: { id: "technology", name: "Digital & Technology", icon: Cpu, href: "/technology" },
};

const DEFAULT_ORDER: NavId[] = [
  "financial",
  "governance",
  "hiring",
  "technology",

];

const isNavId = (value: unknown): value is NavId =>
  typeof value === "string" && Object.prototype.hasOwnProperty.call(INTELLIGENCE_ITEMS,value);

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
  const isActive = getActive(pathname, item.href) && !(item.href==="/competitors" && pathname!==item.href);

  const handleNavigation = (event: React.MouseEvent<HTMLAnchorElement>) => {
    if (isEditing) {
      event.preventDefault();
      return;
    }
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

    onNavigate?.(event);
    if(item.href.includes("#")) return;
    event.preventDefault();
    if (typeof window === "undefined") return;
    if (pathname === item.href) { if(window.location.hash) {history.replaceState(history.state,"",pathname); document.querySelector("main")?.scrollTo({top:0});} return; }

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
      aria-label={item.name}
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
        isCollapsed ? "justify-center h-9 w-full rounded-xl" : "h-9 w-full px-3 gap-3 rounded-xl",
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
            ? "text-[var(--sidebar-active-fg)]"
            : "text-[var(--sidebar-subtle)] group-hover:text-[var(--sidebar-fg)]"
        )}
        strokeWidth={isActive ? 2.5 : 2}
      />

      {!isCollapsed && (
        <span className="truncate text-[13px] font-medium leading-none">{item.name}</span>
      )}
    </a>
  );
}

export default function Sidebar({
  isCollapsed,
  setIsCollapsed,

  mounted = false,
}: {
  isCollapsed: boolean;
  setIsCollapsed: (val: boolean) => void;

  mounted?: boolean;
}) {


  const handleNavigate = useCallback(() => {

    // On narrow screens the sidebar is a modal drawer. Close it immediately so
    // the newly selected page is not left hidden behind the backdrop.
    if (typeof window !== "undefined" && window.matchMedia("(max-width: 767px)").matches) {
      setIsCollapsed(true);
    }
  }, [setIsCollapsed]);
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
      queueMicrotask(() => setOrder(normalizeOrder(parsed?.order)));
    } catch {
      // Ignore malformed local preference data.
    }
  }, []);

  const persist = useCallback(async (nextOrder: NavId[]) => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ order: nextOrder, updatedAt: new Date().toISOString() })
    );

    setHasSaved(true);
    window.setTimeout(() => setHasSaved(false), 1400);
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

  const pathname = usePathname();
  const {companies,pins}=useResearch();
  const {setIsOpen,unreadCount}=useNotificationControls();
  const [home,all,add,team,settings]=WORKSPACE_ITEMS;
  const nav=(item:{name:string;href:string;icon:React.ElementType})=>
    <NavItem key={item.href} item={item} isCollapsed={isCollapsed} onNavigate={handleNavigate}/>;
  const label=(text:string)=> isCollapsed ? <hr className="my-2 border-[var(--sidebar-border)]"/>:
    <h2 className="px-3 mt-3 mb-1 text-[10px] font-bold uppercase tracking-[.15em] text-[var(--sidebar-subtle)]">{text}</h2>;
  const group=(name:string,Icon:React.ElementType,active:boolean,contents:React.ReactNode)=>
    isCollapsed ? <button title={name} aria-label={name} onClick={()=>{setIsCollapsed(false);setExpanded({pathname,name})}} className={cn("w-full h-9 rounded-xl flex items-center justify-center hover:bg-[var(--sidebar-hover-bg)]",active&&"bg-[var(--sidebar-active-bg)] text-[var(--sidebar-active-fg)]")}><Icon size={18}/></button>:
    <details name="sidebar-section" className="open:[&>summary>svg:last-child]:rotate-90" key={pathname+name} open={isEditing ? name==="Intelligence" : expanded?.pathname===pathname ? expanded.name===name : active}>
      <summary onClick={e=>{e.preventDefault();setExpanded({pathname,name:e.currentTarget.parentElement?.hasAttribute("open")?"":name})}} className="flex h-9 items-center gap-3 px-3 rounded-xl cursor-pointer list-none text-sm font-semibold hover:bg-[var(--sidebar-hover-bg)]"><Icon size={18}/>{name}<ChevronRight className="ml-auto" size={15}/></summary>
      <div className="ml-3 pl-1 border-l border-[var(--sidebar-border)] [&_a]:h-8 [&_a]:gap-2 [&_a_svg]:size-4">{contents}</div>
    </details>;
  const [expanded,setExpanded]=useState<{pathname:string;name:string}|null>(null);
  const tracked=companies.filter(c=>pins.includes(c.id)||pathname==="/competitors/"+c.slug).sort((a,b)=>Number(pathname==="/competitors/"+b.slug)-Number(pathname==="/competitors/"+a.slug)).slice(0,3);
  const inCompanies=pathname.startsWith("/competitors")||["/compare","/pinned",add.href].includes(pathname);
  const inResearch=pathname.startsWith("/pillars")||orderedItems.some(item=>getActive(pathname,item.href));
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
          "rivalmap-chrome h-screen md:h-full min-h-0 bg-[var(--sidebar)] text-[var(--sidebar-fg)] flex flex-col shrink-0 z-50 relative",
          "fixed md:relative top-0 left-0",
          "border-r border-[var(--sidebar-border)] shadow-sm md:shadow-none",
          "max-md:!w-[min(290px,88vw)]",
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
          "h-14 flex items-center shrink-0 border-b border-[var(--sidebar-border)]",
          isCollapsed ? "justify-center px-2" : "px-5 gap-3"
        )}
      >
        <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[var(--accent)] to-[var(--accent-strong)] flex items-center justify-center text-white font-black text-[14px] shadow-sm shrink-0">
          R
        </div>
        {!isCollapsed && (
          <>
            <span
              className="text-[18px] font-extrabold text-[var(--sidebar-fg)] tracking-[-0.02em] flex-1"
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

      <nav aria-label="Workspace navigation" className={cn("min-h-0 flex-1 overflow-y-auto overscroll-contain [scrollbar-width:none] pb-2",isCollapsed?"flex flex-col justify-evenly [&>*]:shrink-0 px-2":"px-3")}>
        {label("Today")}
        {nav({name:"Executive briefing",href:"/briefing",icon:BookOpen})}
        {nav({name:"Daily picks",href:"/daily-picks",icon:Sunrise})}
        {nav({name:"Opportunities",href:"/opportunities",icon:Target})}
        {nav(home)}
        {nav({name:"Market updates",href:"/news",icon:Newspaper})}
        {label("Research")}
        {group("Competitors",Users,inCompanies,<>
          {nav({...all,name:"All competitors"})}
          {nav({name:"Compare companies",icon:Columns2,href:"/compare"})}
          {nav({name:"Potential competitors",icon:Target,href:"/discovery"})}
          {nav({name:"Pinned companies",icon:Pin,href:"/pinned"})}
          {tracked.map(c=>nav({name:c.name,href:"/competitors/"+c.slug,icon:Briefcase}))}
          {nav(add)}
        </>)}
        {nav({name:"Marketing",href:"/marketing",icon:Megaphone})}
        {group("Intelligence",Layers,inResearch,<>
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
          {nav({name:"All 12 pillars",icon:BookOpen,href:"/pillars"})}
        </>)}

        {nav({name:"Business Model Canvas",icon:Compass,href:"/canvas"})}
        {nav({name:"Service mix",icon:ChartColumn,href:"/service-mix"})}
        {nav({name:"Reports",icon:FileText,href:"/reports"})}
        {nav({name:"Watchlist & actions",icon:Bookmark,href:"/saved"})}
        {group("Workspace",Settings,["/team","/settings"].includes(pathname),<>
        <button title="Alerts" aria-label="Alerts" onClick={()=>{handleNavigate();setIsOpen(true)}} className={cn("flex items-center gap-3 h-9 w-full rounded-xl text-sm font-semibold text-[var(--sidebar-muted)] hover:bg-[var(--sidebar-hover-bg)]",isCollapsed?"justify-center":"px-3")}><Bell size={18}/>{!isCollapsed&&<>Alerts{unreadCount>0&&<span className="ml-auto text-xs">{unreadCount>99?"99+":unreadCount}</span>}</>}</button>
        {nav(team)}
        {nav(settings)}</>)}
      </nav>
      {/* Footer */}
      <div className={cn("relative border-t border-[var(--sidebar-border)] shrink-0 bg-[var(--sidebar-footer-bg)]", "px-2 py-1")}>
        {!isCollapsed && isEditing && (
          <div className="mb-3 rounded-xl border border-[var(--accent)]/20 bg-[var(--accent-soft)] px-3 py-2.5">
            <div className="flex items-start gap-2.5">
              <GripVertical className="w-4 h-4 text-[var(--accent)] mt-0.5 shrink-0" />
              <div className="min-w-0">
                <p className="text-[12px] font-semibold text-[var(--sidebar-fg)]">Customize navigation</p>
                <p className="text-[11px] text-[var(--sidebar-muted)] leading-relaxed mt-1">
                  Drag to reorder Intelligence shortcuts.
                </p>
              </div>
            </div>
          </div>
        )}

        {!isCollapsed && (
          <div className="flex items-center gap-2">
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
            className="w-full h-9 rounded-xl flex items-center justify-center text-[var(--sidebar-muted)] hover:bg-[var(--sidebar-hover-bg)] hover:text-[var(--sidebar-fg)] transition-colors hidden md:flex"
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
