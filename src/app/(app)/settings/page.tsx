"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Bell,
  Check,
  ChevronDown,
  Globe2,
  Palette,
  RotateCcw,
  Save,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Users,
} from "lucide-react";
import {
  DEFAULT_WORKSPACE_SETTINGS,
  GEOGRAPHIES,
  PRIORITY_TOPICS,
  SERVICE_LINES,
  WORKSPACE_THEMES,
  applyWorkspaceTheme,
  normalizeWorkspaceSettings,
  type PriorityLevel,
  type WorkspaceSettings,
  type WorkspaceThemeId,
} from "@/lib/workspace/settings";
import { getWorkspaceSettings, saveWorkspaceSettings } from "./actions";

type PersistenceMode = "workspace" | "local";

const PRIORITY_OPTIONS: { value: PriorityLevel; label: string }[] = [
  { value: "critical", label: "Critical" },
  { value: "high", label: "High" },
  { value: "normal", label: "Normal" },
  { value: "low", label: "Low" },
];

function SectionHeading({
  icon: Icon,
  eyebrow,
  title,
  description,
}: {
  icon: React.ElementType;
  eyebrow: string;
  title: string;
  description: string;
}) {
  return (
    <div className="mb-5 flex items-start gap-3">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent-strong)]">
        <Icon className="h-4 w-4" />
      </div>
      <div>
        <p className="text-[9px] font-extrabold uppercase tracking-[0.16em] text-[var(--accent)]">{eyebrow}</p>
        <h2 className="mt-1 text-[16px] font-extrabold tracking-tight text-[var(--foreground)]">{title}</h2>
        <p className="mt-1 max-w-3xl text-[11px] leading-relaxed text-slate-500">{description}</p>
      </div>
    </div>
  );
}

function ToggleRow({
  title,
  description,
  checked,
  onChange,
}: {
  title: string;
  description: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-[var(--border)] bg-white px-4 py-3">
      <span className="min-w-0">
        <span className="block text-[12px] font-bold text-slate-800">{title}</span>
        <span className="mt-0.5 block text-[10px] leading-relaxed text-slate-500">{description}</span>
      </span>
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="h-4 w-4 shrink-0 accent-[var(--accent)]"
      />
    </label>
  );
}

export default function WorkspaceSettingsPage() {
  const [settings, setSettings] = useState<WorkspaceSettings>(DEFAULT_WORKSPACE_SETTINGS);
  const [workspaceName, setWorkspaceName] = useState("Workspace");
  const [canManage, setCanManage] = useState(false);
  const [persistence, setPersistence] = useState<PersistenceMode>("workspace");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const response = await getWorkspaceSettings();
        let next = response.settings;
        if (response.persistence === "local") {
          try {
            const cached = window.localStorage.getItem("rivalmap:workspace-settings-cache");
            if (cached) next = normalizeWorkspaceSettings(JSON.parse(cached));
          } catch {
            // Ignore invalid local preview settings and use the safe defaults.
          }
        }
        if (!active) return;
        setSettings(next);
        setWorkspaceName(response.workspaceName);
        setCanManage(response.canManage);
        setPersistence(response.persistence);
        applyWorkspaceTheme(next.theme);
      } catch (cause) {
        if (!active) return;
        setError(cause instanceof Error ? cause.message : "Workspace settings could not be loaded.");
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => { active = false; };
  }, []);

  const selectedTheme = useMemo(
    () => WORKSPACE_THEMES.find((theme) => theme.id === settings.theme) ?? WORKSPACE_THEMES[0],
    [settings.theme]
  );

  const update = (patch: Partial<WorkspaceSettings>) => {
    setSettings((current) => ({ ...current, ...patch }));
    setSaved(false);
    setError(null);
  };

  const toggleListValue = (key: "serviceLines" | "geographies", id: string) => {
    const current = settings[key];
    const next = current.includes(id)
      ? current.length > 1 ? current.filter((item) => item !== id) : current
      : [...current, id];
    if (key === "serviceLines") update({ serviceLines: next });
    else update({ geographies: next });
  };

  const chooseTheme = (theme: WorkspaceThemeId) => {
    update({ theme });
    applyWorkspaceTheme(theme);
  };

  const save = async () => {
    setSaving(true);
    setSaved(false);
    setError(null);
    try {
      const response = await saveWorkspaceSettings(settings);
      const next = normalizeWorkspaceSettings(response.settings);
      setSettings(next);
      setPersistence(response.persistence);
      try {
        window.localStorage.setItem("rivalmap:workspace-settings-cache", JSON.stringify(next));
      } catch {
        // Workspace persistence succeeds even when browser storage is disabled.
      }
      applyWorkspaceTheme(next.theme);
      setSaved(true);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Settings could not be saved.");
    } finally {
      setSaving(false);
    }
  };

  const reset = () => {
    setSettings(DEFAULT_WORKSPACE_SETTINGS);
    applyWorkspaceTheme(DEFAULT_WORKSPACE_SETTINGS.theme);
    setSaved(false);
    setError(null);
  };

  if (loading) {
    return (
      <main className="flex min-h-[60vh] items-center justify-center bg-[var(--background)]">
        <div className="rounded-2xl border border-[var(--border)] bg-white px-5 py-4 text-[12px] font-semibold text-slate-500 shadow-sm">
          Loading workspace settings…
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-full bg-[var(--background)] px-4 py-6 text-[var(--foreground)] sm:px-6 xl:px-8">
      <div className="mx-auto max-w-[1320px] space-y-5">
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="mb-2 flex items-center gap-2 text-[9px] font-black uppercase tracking-[0.18em] text-slate-400">
              <SlidersHorizontal className="h-3.5 w-3.5 text-[var(--accent)]" />
              Workspace / Configuration
            </div>
            <h1 className="text-[26px] font-black tracking-tight text-[var(--foreground)]">Workspace settings</h1>
            <p className="mt-1 max-w-3xl text-[12px] leading-relaxed text-slate-500">
              Configure what Rivalmap monitors, how important signals are ranked, how alerts are delivered and the workspace appearance.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-white px-3 py-2 text-[9px] font-extrabold uppercase tracking-wider text-slate-500">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
              {persistence === "workspace" ? "Workspace-wide" : "Local preview"}
            </span>
            <button
              type="button"
              onClick={reset}
              disabled={!canManage}
              className="inline-flex items-center gap-2 rounded-xl border border-[var(--border)] bg-white px-3 py-2.5 text-[11px] font-bold text-slate-600 transition hover:border-slate-300 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset
            </button>
            <button
              type="button"
              onClick={() => void save()}
              disabled={!canManage || saving}
              className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2.5 text-[11px] font-extrabold text-white shadow-sm transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving ? <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/40 border-t-white" /> : <Save className="h-3.5 w-3.5" />}
              {saving ? "Saving…" : "Save settings"}
            </button>
          </div>
        </header>

        {error && (
          <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-[11px] font-medium text-rose-800">
            {error}
          </div>
        )}
        {saved && (
          <div role="status" className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-[11px] font-bold text-emerald-800">
            <Check className="h-4 w-4" />
            {persistence === "workspace" ? "Workspace settings saved for all members." : "Preview preferences saved in this browser."}
          </div>
        )}
        {!canManage && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-[11px] font-medium text-amber-800">
            You can view these settings, but only the workspace CEO can change workspace-wide settings. Role-specific defaults and personal overrides are managed separately.
          </div>
        )}

        <section className="rounded-2xl border border-[var(--border)] bg-white p-5 shadow-sm sm:p-6">
          <SectionHeading
            icon={Users}
            eyebrow="Workspace profile"
            title={workspaceName}
            description="These preferences apply to this workspace. Membership and billing controls remain managed separately."
          />
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl bg-slate-50 px-4 py-3">
              <p className="text-[9px] font-extrabold uppercase tracking-wider text-slate-400">Workspace</p>
              <p className="mt-1 text-[12px] font-bold text-slate-800">{workspaceName}</p>
            </div>
            <div className="rounded-xl bg-slate-50 px-4 py-3">
              <p className="text-[9px] font-extrabold uppercase tracking-wider text-slate-400">Preference scope</p>
              <p className="mt-1 text-[12px] font-bold text-slate-800">Shared with workspace members</p>
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-[var(--border)] bg-white p-5 shadow-sm sm:p-6">
          <SectionHeading
            icon={Palette}
            eyebrow="Appearance"
            title="Choose a workspace theme"
            description="Choose the light or dark appearance that suits your workflow. Selecting a theme previews it immediately; saving applies it across the workspace."
          />
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {WORKSPACE_THEMES.map((theme) => {
              const active = settings.theme === theme.id;
              return (
                <button
                  key={theme.id}
                  type="button"
                  disabled={!canManage}
                  onClick={() => chooseTheme(theme.id)}
                  aria-pressed={active}
                  className={[
                    "rounded-2xl border p-3 text-left transition-all",
                    active ? "border-[var(--accent)] ring-2 ring-[var(--accent-soft)]" : "border-slate-200 hover:border-slate-300",
                    !canManage ? "cursor-not-allowed opacity-70" : "",
                  ].join(" ")}
                >
                  <div className="overflow-hidden rounded-xl border border-slate-100 p-2" style={{ background: theme.preview[0] }}>
                    <div className="flex gap-2">
                      <div className="w-1/4 rounded-md p-2" style={{ background: "#FFFFFF" }}>
                        <div className="mb-2 h-2 rounded" style={{ background: theme.preview[2] }} />
                        <div className="mb-1 h-1 rounded bg-slate-200" />
                        <div className="h-1 rounded bg-slate-100" />
                      </div>
                      <div className="flex-1 space-y-2 rounded-md bg-white p-2">
                        <div className="h-2 w-2/3 rounded" style={{ background: theme.preview[2] }} />
                        <div className="h-7 rounded-md" style={{ background: theme.preview[0], border: "1px solid " + theme.preview[2] }} />
                        <div className="flex gap-1">
                          <div className="h-3 flex-1 rounded" style={{ background: theme.preview[2] }} />
                          <div className="h-3 flex-1 rounded" style={{ background: theme.preview[0] }} />
                        </div>
                      </div>
                    </div>
                    <div className="mt-2 flex h-5 items-center rounded-md px-2 text-[8px] font-extrabold text-white" style={{ background: theme.accent }}>
                      RIVALMAP WORKSPACE
                    </div>
                  </div>
                  <div className="mt-3 flex items-center justify-between gap-2">
                    <span className="text-[12px] font-extrabold text-slate-800">{theme.name}</span>
                    {active && <span className="inline-flex items-center gap-1 text-[9px] font-black uppercase tracking-wider text-[var(--accent)]"><Check className="h-3 w-3" /> Selected</span>}
                  </div>
                  <p className="mt-1 text-[10px] leading-relaxed text-slate-500">{theme.description}</p>
                </button>
              );
            })}
          </div>
          <p className="mt-3 text-[10px] text-slate-400">Current preview: {selectedTheme.name}. Theme changes remain a preview until you save.</p>
        </section>

        <section className="rounded-2xl border border-[var(--border)] bg-white p-5 shadow-sm sm:p-6">
          <SectionHeading
            icon={Sparkles}
            eyebrow="Monitoring scope"
            title="Service lines"
            description="Choose the areas of the lifestyle and concierge market that matter to this workspace. Keep at least one service line enabled."
          />
          <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
            {SERVICE_LINES.map((item) => {
              const checked = settings.serviceLines.includes(item.id);
              return (
                <label key={item.id} className="flex cursor-pointer items-center gap-3 rounded-xl border border-slate-200 px-3.5 py-3 transition hover:border-[var(--accent)]">
                  <input type="checkbox" checked={checked} disabled={!canManage || (checked && settings.serviceLines.length === 1)} onChange={() => toggleListValue("serviceLines", item.id)} className="h-4 w-4 accent-[var(--accent)]" />
                  <span className="text-[11px] font-bold leading-relaxed text-slate-700">{item.label}</span>
                </label>
              );
            })}
          </div>
          <div className="mb-3 mt-6 flex items-center gap-2">
            <Globe2 className="h-4 w-4 text-[var(--accent)]" />
            <h3 className="text-[12px] font-extrabold text-slate-800">Geographic coverage</h3>
          </div>
          <div className="flex flex-wrap gap-2">
            {GEOGRAPHIES.map((item) => {
              const checked = settings.geographies.includes(item.id);
              return (
                <label key={item.id} className={["inline-flex cursor-pointer items-center gap-2 rounded-full border px-3 py-2 text-[10px] font-bold transition", checked ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-strong)]" : "border-slate-200 text-slate-500", !canManage ? "cursor-not-allowed opacity-70" : ""].join(" ")}>
                  <input type="checkbox" checked={checked} disabled={!canManage || (checked && settings.geographies.length === 1)} onChange={() => toggleListValue("geographies", item.id)} className="h-3.5 w-3.5 accent-[var(--accent)]" />
                  {item.label}
                </label>
              );
            })}
          </div>
        </section>

        <section className="rounded-2xl border border-[var(--border)] bg-white p-5 shadow-sm sm:p-6">
          <SectionHeading
            icon={SlidersHorizontal}
            eyebrow="Signal ranking"
            title="Monitoring priorities"
            description="Set the importance assigned to each signal type so analysts apply a consistent priority policy across the workspace."
          />
          <div className="overflow-hidden rounded-xl border border-slate-200">
            {PRIORITY_TOPICS.map((topic, index) => (
              <div key={topic.id} className={["grid gap-2 px-3.5 py-3 sm:grid-cols-[minmax(0,1fr)_150px] sm:items-center sm:px-4", index % 2 ? "bg-slate-50/70" : "bg-white"].join(" ")}>
                <div>
                  <p className="text-[11px] font-extrabold text-slate-800">{topic.label}</p>
                  <p className="mt-0.5 text-[10px] leading-relaxed text-slate-500">{topic.description}</p>
                </div>
                <label className="flex items-center gap-2">
                  <span className="w-14 text-[9px] font-bold uppercase tracking-wider text-slate-400">Priority</span>
                  <span className="relative flex-1">
                    <select
                      value={settings.prioritySettings[topic.id]}
                      disabled={!canManage}
                      onChange={(event) => update({ prioritySettings: { ...settings.prioritySettings, [topic.id]: event.target.value as PriorityLevel } })}
                      className="w-full appearance-none rounded-lg border border-slate-200 bg-white px-3 py-2 pr-8 text-[10px] font-extrabold text-slate-700 outline-none focus:border-[var(--accent)] disabled:opacity-60"
                    >
                      {PRIORITY_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  </span>
                </label>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-2xl border border-[var(--border)] bg-white p-5 shadow-sm sm:p-6">
          <SectionHeading
            icon={Bell}
            eyebrow="Notifications"
            title="Alert preferences"
            description="Control which workspace alerts appear in the in-app notification centre and which signal levels deserve immediate attention."
          />
          <div className="grid gap-2 sm:grid-cols-2">
            <ToggleRow title="In-app notifications" description="Show new intelligence and updates in the notification centre." checked={settings.notifications.inApp} onChange={(inApp) => update({ notifications: { ...settings.notifications, inApp } })} />
            <ToggleRow title="Critical signal alerts" description="Highlight signals marked Critical as soon as they are detected." checked={settings.notifications.criticalAlerts} onChange={(criticalAlerts) => update({ notifications: { ...settings.notifications, criticalAlerts } })} />
            <ToggleRow title="High-priority alerts" description="Highlight signals marked High in the workspace feed." checked={settings.notifications.highAlerts} onChange={(highAlerts) => update({ notifications: { ...settings.notifications, highAlerts } })} />
            <ToggleRow title="Weekly intelligence digest" description="Enable a weekly summary preference for the workspace." checked={settings.notifications.weeklyDigest} onChange={(weeklyDigest) => update({ notifications: { ...settings.notifications, weeklyDigest } })} />
          </div>
        </section>

        <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] py-4">
          <p className="text-[10px] text-slate-400">
            {persistence === "workspace" ? "Changes are shared with all workspace members after saving." : "Preview mode stores these settings only in this browser until a workspace database is connected."}
          </p>
          <button
            type="button"
            onClick={() => void save()}
            disabled={!canManage || saving}
            className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2.5 text-[11px] font-extrabold text-white shadow-sm transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5" />
            {saving ? "Saving…" : "Save workspace settings"}
          </button>
        </footer>
      </div>
    </main>
  );
}
