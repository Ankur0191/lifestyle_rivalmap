"use client";

import { BrainCircuit, ScanSearch } from "lucide-react";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import {
  Activity,
  Bell,
  BellRing,
  CalendarClock,
  Check,
  CheckCheck,
  Clock3,
  Cpu,
  ExternalLink,
  RotateCcw,
  Sparkles,
  SlidersHorizontal,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { createClient, SUPABASE_CONFIGURED } from "@/lib/supabase/client";
import { useOrgContext } from "@/lib/context/OrgContext";
import type {
  IntelligenceNotificationRow,
  IntelligenceNotificationUserStateRow,
} from "@/lib/supabase/types";
import type { SupabaseClient } from "@supabase/supabase-js";

type ConnectionState = "connecting" | "live" | "offline";
type SoundPreset = "chime" | "soft" | "pulse";
type TrayFilter = "all" | "unread" | "reminders" | "dismissed";

type CompetitorReference = { name: string; domain: string | null };
type PillarUnreadCounts = Record<"digital" | "service" | "operational", number>;

type NotificationContextValue = {
  notifications: IntelligenceNotificationRow[];
  competitorsById: Record<string, CompetitorReference>;
  unreadCountsByPillar: PillarUnreadCounts;
  unreadCount: number;
  connectionState: ConnectionState;
  connectionMessage: string | null;
  soundEnabled: boolean;
  soundPreset: SoundPreset;
  soundVolume: number;
  notificationUserStates: Record<string, IntelligenceNotificationUserStateRow>;
  isOpen: boolean;
  latestIncoming: IntelligenceNotificationRow | null;
  latestIncomingIsReminder: boolean;
  setIsOpen: (open: boolean) => void;
  toggleSound: () => void;
  setSoundPreset: (preset: SoundPreset) => void;
  setSoundVolume: (volume: number) => void;
  testSound: () => void;
  markRead: (id: string) => Promise<void>;
  markAllRead: () => Promise<void>;
  dismissNotification: (id: string) => Promise<boolean>;
  restoreNotification: (id: string) => Promise<boolean>;
  setReminder: (id: string, reminderAt: string | null) => Promise<boolean>;
  dismissIncoming: () => void;
};

const NotificationContext = createContext<NotificationContextValue | null>(null);
const NOTIFICATION_LIMIT = 50;

function createDatabaseClient() {
  // The checked-in generated types describe the retired notification tables.
  // This cast updates only TypeScript metadata; the browser still uses the
  // signed-in user's publishable-key client and is protected by RLS.
  return createClient() as unknown as SupabaseClient;
}

function isTechnologyChangeAlert(row: Record<string, unknown>): boolean {
  const title = String(row.title ?? "");
  const eventType = String(row.event_type ?? row.notification_type ?? "").toLowerCase().replace(/[_-]+/g, " ");
  return /^technology\\s+(added|removed|version changed|changed|detected|updated)\\b/i.test(title) ||
    eventType === "technology change" ||
    eventType === "technology added" ||
    eventType === "technology removed" ||
    eventType === "technology version changed";
}

function mapIntelligenceNotification(row: Record<string, unknown>): IntelligenceNotificationRow {
  const rawPillar = isTechnologyChangeAlert(row) ? "digital" : String(row.pillar ?? "operational").toLowerCase();
  const pillar = rawPillar === "digital" || rawPillar === "service" || rawPillar === "operational"
    ? rawPillar
    : "operational";
  return {
    id: String(row.id ?? ""),
    organization_id: String(row.organization_id ?? ""),
    competitor_id: String(row.competitor_id ?? ""),
    pillar: pillar as IntelligenceNotificationRow["pillar"],
    event_type: String(row.event_type ?? "intelligence"),
    title: String(row.title ?? "Competitive intelligence update"),
    summary: typeof row.summary === "string" ? row.summary : null,
    source_url: typeof row.source_url === "string" ? row.source_url : null,
    action_url: null,
    labels: [],
    source_table: "intelligence_notifications",
    entity_type: String(row.entity_type ?? "intelligence_item"),
    entity_id: typeof row.entity_id === "string" ? row.entity_id : null,
    label: row.label === "updated" ? "updated" : "new",
    is_new: Boolean(row.is_new),
    read_at: typeof row.read_at === "string" ? row.read_at : null,
    payload: (row.payload ?? {}) as IntelligenceNotificationRow["payload"],
    created_at: typeof row.created_at === "string" ? row.created_at : new Date().toISOString(),
  };
}

function mapWorkspaceNotification(row: Record<string, unknown>): IntelligenceNotificationRow {
  const rawPillar = isTechnologyChangeAlert(row) ? "digital" : String(row.pillar ?? "operational").toLowerCase();
  const pillar = rawPillar === "digital" || rawPillar === "service" || rawPillar === "operational"
    ? rawPillar
    : "operational";
  const readAt = typeof row.read_at === "string" ? row.read_at : null;
  const actionUrl = typeof row.action_url === "string" ? row.action_url : null;
  const metadata = row.metadata && typeof row.metadata === "object" && !Array.isArray(row.metadata)
    ? row.metadata as Record<string, unknown>
    : {};
  const labels = Array.isArray(metadata.labels)
    ? metadata.labels.filter((value): value is string => typeof value === "string" && value.trim().length > 0)
    : [];

  return {
    id: String(row.id ?? ""),
    organization_id: String(row.organization_id ?? ""),
    competitor_id: typeof metadata.competitor_id === "string" ? metadata.competitor_id : "",
    pillar: pillar as IntelligenceNotificationRow["pillar"],
    event_type: String(row.notification_type ?? "workspace_notification"),
    title: String(row.title ?? "Workspace notification"),
    summary: typeof row.body === "string" ? row.body : null,
    source_url: actionUrl && (actionUrl.startsWith("https://") || actionUrl.startsWith("http://")) ? actionUrl : null,
    action_url: actionUrl && actionUrl.startsWith("/") && !actionUrl.startsWith("//") ? actionUrl : null,
    labels,
    source_table: "notifications",
    entity_type: typeof row.entity_type === "string" ? row.entity_type : "notification",
    entity_id: typeof row.entity_id === "string" ? row.entity_id : null,
    label: readAt ? "updated" : "new",
    is_new: !readAt,
    read_at: readAt,
    payload: metadata as IntelligenceNotificationRow["payload"],
    created_at: typeof row.created_at === "string" ? row.created_at : new Date().toISOString(),
  };
}
function useNotificationContext() {
  const value = useContext(NotificationContext);
  if (!value) {
    throw new Error("Notification components must be inside NotificationProvider.");
  }
  return value;
}

/** Small shared controls for other navigation surfaces (e.g. the sidebar). */
export function useNotificationControls() {
  const { unreadCount, isOpen, setIsOpen } = useNotificationContext();
  return { unreadCount, isOpen, setIsOpen };
}

function formatTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Just now";
  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function toDateTimeLocalValue(value: Date) {
  const pad = (part: number) => String(part).padStart(2, "0");
  return value.getFullYear() + "-" + pad(value.getMonth() + 1) + "-" +
    pad(value.getDate()) + "T" + pad(value.getHours()) + ":" + pad(value.getMinutes());
}

function reminderDateLabel(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Reminder scheduled";
  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function pillarLabel(pillar: IntelligenceNotificationRow["pillar"]) {
  if (pillar === "digital") return "Digital";
  if (pillar === "service") return "Service & Experience";
  return "Operational";
}

function PillarIcon({ pillar }: { pillar: IntelligenceNotificationRow["pillar"] }) {
  if (pillar === "service") return <Sparkles className="h-4 w-4" />;
  if (pillar === "operational") return <Activity className="h-4 w-4" />;
  return <Cpu className="h-4 w-4" />;
}

export function NotificationProvider({ children }: { children: ReactNode }) {
  const { organizationId, userId } = useOrgContext();
  const [notifications, setNotifications] = useState<IntelligenceNotificationRow[]>([]);
  const [notificationUserStates, setNotificationUserStates] = useState<Record<string, IntelligenceNotificationUserStateRow>>({});
  const [competitorsById, setCompetitorsById] = useState<Record<string, CompetitorReference>>({});
  const [unreadCountsByPillar, setUnreadCountsByPillar] = useState<PillarUnreadCounts>({
    digital: 0,
    service: 0,
    operational: 0,
  });
  const [dataOrganizationId, setDataOrganizationId] = useState<string | null>(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const [connectionState, setConnectionState] = useState<ConnectionState>("connecting");
  const [connectionOrganizationId, setConnectionOrganizationId] = useState<string | null>(null);
  const [connectionMessage, setConnectionMessage] = useState<string | null>(null);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [soundPreset, setSoundPreset] = useState<SoundPreset>("chime");
  const [soundVolume, setSoundVolume] = useState(42);
  const [soundPreferenceLoaded, setSoundPreferenceLoaded] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [latestIncoming, setLatestIncoming] = useState<IntelligenceNotificationRow | null>(null);
  const [latestIncomingIsReminder, setLatestIncomingIsReminder] = useState(false);
  const [latestIncomingOrganizationId, setLatestIncomingOrganizationId] = useState<string | null>(null);
  const soundEnabledRef = useRef(false);
  const soundPresetRef = useRef<SoundPreset>("chime");
  const soundVolumeRef = useRef(42);
  const audioContextRef = useRef<AudioContext | null>(null);
  const lastSoundAtRef = useRef(0);

  const playNotificationSound = useCallback(() => {
    if (typeof window === "undefined" || !window.AudioContext) return;
    try {
      const AudioContextConstructor = window.AudioContext;
      const context = audioContextRef.current ?? new AudioContextConstructor();
      audioContextRef.current = context;
      if (context.state === "suspended") void context.resume();

      const preset = soundPresetRef.current;
      const patterns: Record<SoundPreset, Array<{ frequency: number; offset: number; duration: number }>> = {
        chime: [
          { frequency: 659.25, offset: 0, duration: 0.16 },
          { frequency: 880, offset: 0.105, duration: 0.18 },
          { frequency: 1174.66, offset: 0.22, duration: 0.28 },
        ],
        soft: [
          { frequency: 523.25, offset: 0, duration: 0.22 },
          { frequency: 659.25, offset: 0.15, duration: 0.25 },
        ],
        pulse: [
          { frequency: 784, offset: 0, duration: 0.11 },
          { frequency: 784, offset: 0.19, duration: 0.11 },
          { frequency: 1046.5, offset: 0.38, duration: 0.2 },
        ],
      };
      const now = context.currentTime;
      const volume = Math.max(0, Math.min(100, soundVolumeRef.current)) / 100;
      const peakGain = Math.max(0.0001, 0.065 * volume);

      for (const note of patterns[preset]) {
        const oscillator = context.createOscillator();
        const gain = context.createGain();
        const start = now + note.offset;
        const end = start + note.duration;
        oscillator.type = preset === "pulse" ? "triangle" : "sine";
        oscillator.frequency.setValueAtTime(note.frequency, start);
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.exponentialRampToValueAtTime(peakGain, start + 0.018);
        gain.gain.exponentialRampToValueAtTime(0.0001, end);
        oscillator.connect(gain);
        gain.connect(context.destination);
        oscillator.start(start);
        oscillator.stop(end + 0.02);
      }
    } catch (error) {
      console.warn("[RivalMap] Could not play notification sound.", error);
    }
  }, []);

  useEffect(() => {
    let savedEnabled = false;
    let savedPreset: SoundPreset = "chime";
    let savedVolume = 42;
    try {
      savedEnabled = window.localStorage.getItem("rivalmap.notificationSoundEnabled") === "true";
      const presetValue = window.localStorage.getItem("rivalmap.notificationSoundPreset");
      if (presetValue === "soft" || presetValue === "pulse" || presetValue === "chime") savedPreset = presetValue;
      const volumeValue = Number(window.localStorage.getItem("rivalmap.notificationSoundVolume"));
      if (Number.isFinite(volumeValue)) savedVolume = Math.max(0, Math.min(100, volumeValue));
    } catch {
      // Storage can be unavailable in private browsing; keep the session usable.
    }
    soundEnabledRef.current = savedEnabled;
    soundPresetRef.current = savedPreset;
    soundVolumeRef.current = savedVolume;
    // localStorage is browser-only; load preferences after hydration.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSoundEnabled(savedEnabled);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSoundPreset(savedPreset);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSoundVolume(savedVolume);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSoundPreferenceLoaded(true);
  }, []);

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
    soundPresetRef.current = soundPreset;
    soundVolumeRef.current = soundVolume;
    if (!soundPreferenceLoaded) return;
    try {
      window.localStorage.setItem("rivalmap.notificationSoundEnabled", String(soundEnabled));
      window.localStorage.setItem("rivalmap.notificationSoundPreset", soundPreset);
      window.localStorage.setItem("rivalmap.notificationSoundVolume", String(soundVolume));
    } catch {
      // Preferences remain usable for this page session if storage is blocked.
    }
  }, [soundEnabled, soundPreset, soundVolume, soundPreferenceLoaded]);

  // Browsers may suspend Web Audio after a full page reload. A real user gesture
  // resumes the already-enabled context; it does not require toggling sound off/on.
  useEffect(() => {
    if (!soundEnabled || typeof window === "undefined" || !window.AudioContext) return;
    const unlock = () => {
      try {
        const AudioContextConstructor = window.AudioContext;
        const context = audioContextRef.current ?? new AudioContextConstructor();
        audioContextRef.current = context;
        if (context.state === "suspended") void context.resume();
      } catch {
        // A later user gesture can retry if the browser blocks audio.
      }
      window.removeEventListener("pointerdown", unlock, true);
      window.removeEventListener("keydown", unlock, true);
    };
    window.addEventListener("pointerdown", unlock, true);
    window.addEventListener("keydown", unlock, true);
    return () => {
      window.removeEventListener("pointerdown", unlock, true);
      window.removeEventListener("keydown", unlock, true);
    };
  }, [soundEnabled]);

  useEffect(() => {
    if (!SUPABASE_CONFIGURED || !organizationId) {
      return;
    }

    const activeOrganizationId = organizationId;
    const activeUserId = userId;
    let alive = true;
    const supabase = createDatabaseClient();

    async function loadRecentNotifications() {
      if (!activeUserId) {
        setConnectionOrganizationId(activeOrganizationId);
        setConnectionMessage("Your signed-in user could not be resolved for notifications.");
        setConnectionState("offline");
        return;
      }

      const pillars = ["digital", "service", "operational"] as const;
      const userStateQuery = supabase
        .from("intelligence_notification_user_state")
        .select("*")
        .eq("organization_id", activeOrganizationId)
        .eq("user_id", activeUserId)
        .or("dismissed_at.not.is.null,reminder_at.not.is.null,read_at.not.is.null")
        .order("updated_at", { ascending: false })
        .limit(1000);
      const workspaceUserStateQuery = supabase
        .from("notification_user_state")
        .select("*")
        .eq("organization_id", activeOrganizationId)
        .eq("user_id", activeUserId)
        .order("updated_at", { ascending: false })
        .limit(1000);

      const [listResults, competitorsResult, userStateResult, workspaceNotificationsResult, workspaceUserStateResult] = await Promise.all([
        Promise.all(pillars.map((pillar) =>
          supabase
            .from("intelligence_notifications")
            .select("*")
            .eq("organization_id", activeOrganizationId)
            .eq("pillar", pillar)
            .order("created_at", { ascending: false })
            .limit(NOTIFICATION_LIMIT)
        )),
        supabase
          .from("competitors")
          .select("id, name, domain")
          .eq("organization_id", activeOrganizationId),
        userStateQuery,
        supabase
          .from("notifications")
          .select("*")
          .eq("organization_id", activeOrganizationId)
          .eq("user_id", activeUserId)
          .order("created_at", { ascending: false })
          .limit(NOTIFICATION_LIMIT),
        workspaceUserStateQuery,
      ]);

      if (!alive) return;
      const failedList = listResults.find((result) => result.error);
      if (failedList?.error) {
        setConnectionOrganizationId(activeOrganizationId);
        setConnectionMessage(failedList.error.message);
        setConnectionState("offline");
        return;
      }

      const recentNotifications = listResults
        .flatMap((result) => ((result.data ?? []) as Record<string, unknown>[]).map(mapIntelligenceNotification))
        .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
        .slice(0, NOTIFICATION_LIMIT * pillars.length);
      const recentWorkspaceNotifications = ((workspaceNotificationsResult.data ?? []) as Record<string, unknown>[])
        .map(mapWorkspaceNotification);
      if (workspaceNotificationsResult.error) {
        setConnectionMessage("Your intelligence alerts loaded, but delegated task notifications could not be loaded: " + workspaceNotificationsResult.error.message);
      }

      const intelligenceStateRows = (userStateResult.data ?? []) as IntelligenceNotificationUserStateRow[];
      const workspaceStateRows = (workspaceUserStateResult.data ?? []).map((state: Record<string, unknown>) => ({
        notification_id: String(state.notification_id),
        organization_id: String(state.organization_id),
        user_id: String(state.user_id),
        dismissed_at: typeof state.dismissed_at === "string" ? state.dismissed_at : null,
        reminder_at: typeof state.reminder_at === "string" ? state.reminder_at : null,
        reminder_fired_at: typeof state.reminder_fired_at === "string" ? state.reminder_fired_at : null,
        read_at: null,
        created_at: String(state.created_at ?? new Date().toISOString()),
        updated_at: String(state.updated_at ?? new Date().toISOString()),
      })) as IntelligenceNotificationUserStateRow[];
      if (userStateResult.error || workspaceUserStateResult.error) {
        setConnectionMessage("Some personal notification reminders or dismissals could not be loaded.");
      }

      const knownIds = new Set(recentNotifications.map((item) => item.id));
      const relatedIds = intelligenceStateRows.map((state) => state.notification_id).filter((id) => !knownIds.has(id));
      const relatedResult = relatedIds.length
        ? await supabase
            .from("intelligence_notifications")
            .select("*")
            .eq("organization_id", activeOrganizationId)
            .in("id", relatedIds)
        : { data: [], error: null };
      if (!alive) return;

      const knownWorkspaceIds = new Set(recentWorkspaceNotifications.map((item) => item.id));
      const relatedWorkspaceIds = workspaceStateRows.map((state) => state.notification_id).filter((id) => !knownWorkspaceIds.has(id));
      const relatedWorkspaceResult = relatedWorkspaceIds.length
        ? await supabase
            .from("notifications")
            .select("*")
            .eq("organization_id", activeOrganizationId)
            .eq("user_id", activeUserId)
            .in("id", relatedWorkspaceIds)
        : { data: [], error: null };
      if (!alive) return;

      const relatedNotifications = ((relatedResult.data ?? []) as Record<string, unknown>[]).map(mapIntelligenceNotification);
      const relatedWorkspaceNotifications = ((relatedWorkspaceResult.data ?? []) as Record<string, unknown>[]).map(mapWorkspaceNotification);
      const combined = [
        ...recentNotifications,
        ...relatedNotifications,
        ...recentWorkspaceNotifications,
        ...relatedWorkspaceNotifications,
      ]
        .filter((item, index, items) => items.findIndex((candidate) => candidate.id === item.id && candidate.source_table === item.source_table) === index)
        .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

      const stateRows = [...intelligenceStateRows, ...workspaceStateRows];
      const userStateMap: Record<string, IntelligenceNotificationUserStateRow> = {};
      for (const state of stateRows) userStateMap[state.notification_id] = state;
      for (const item of combined) {
        const personalState = userStateMap[item.id];
        if (item.source_table !== "notifications" && personalState?.read_at) {
          item.is_new = false;
          item.read_at = personalState.read_at;
        }
      }

      const unreadByPillar: PillarUnreadCounts = {
        digital: combined.filter((item) => item.pillar === "digital" && item.is_new).length,
        service: combined.filter((item) => item.pillar === "service" && item.is_new).length,
        operational: combined.filter((item) => item.pillar === "operational" && item.is_new).length,
      };

      // Dismissal is per-user: only subtract this user's dismissed unread rows.
      for (const state of stateRows) {
        if (!state.dismissed_at) continue;
        const row = combined.find((item) => item.id === state.notification_id);
        if (row?.is_new) unreadByPillar[row.pillar] = Math.max(0, unreadByPillar[row.pillar] - 1);
      }

      const competitorMap: Record<string, CompetitorReference> = {};
      if (!competitorsResult.error) {
        for (const competitor of competitorsResult.data ?? []) {
          competitorMap[competitor.id] = { name: competitor.name, domain: competitor.domain };
        }
      }

      setNotifications(combined);
      setNotificationUserStates(userStateMap);
      setCompetitorsById(competitorMap);
      setDataOrganizationId(activeOrganizationId);
      setUnreadCountsByPillar(unreadByPillar);
      setUnreadCount(unreadByPillar.service + unreadByPillar.operational);
      if (competitorsResult.error) {
        setConnectionMessage("Alerts are live; company labels could not be loaded: " + competitorsResult.error.message);
      }
      if (relatedResult.error || relatedWorkspaceResult.error) {
        setConnectionMessage("Some older dismissed notifications could not be loaded.");
      }
    }

    void loadRecentNotifications();

    const appendIncoming = (notification: IntelligenceNotificationRow) => {
      setNotifications((current) => {
        const merged = [notification, ...current.filter((item) =>
          item.id !== notification.id || item.source_table !== notification.source_table
        )];
        const pillarWindows = (["digital", "service", "operational"] as const).flatMap((pillar) =>
          merged
            .filter((item) => item.pillar === pillar)
            .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
            .slice(0, NOTIFICATION_LIMIT)
        );
        return pillarWindows.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
      });
      setDataOrganizationId(activeOrganizationId);
      if (notification.is_new) {
        if (notification.pillar !== "digital") setUnreadCount((current) => current + 1);
        setUnreadCountsByPillar((current) => ({
          ...current,
          [notification.pillar]: current[notification.pillar] + 1,
        }));
      }
      // Keep Digital Technology in the shared context for its pillar feed only.
      if (notification.pillar === "digital") return;

      setLatestIncomingOrganizationId(activeOrganizationId);
      setLatestIncomingIsReminder(false);
      setLatestIncoming(notification);
      const now = Date.now();
      if (soundEnabledRef.current && now - lastSoundAtRef.current > 2200) {
        lastSoundAtRef.current = now;
        playNotificationSound();
      }
    };

    const channel = supabase
      .channel("workspace-notifications-" + activeOrganizationId)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "intelligence_notifications",
          filter: "organization_id=eq." + activeOrganizationId,
        },
        (payload) => {
          if (!alive) return;
          appendIncoming(mapIntelligenceNotification(payload.new as Record<string, unknown>));
        }
      )
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "notifications",
          filter: "organization_id=eq." + activeOrganizationId,
        },
        (payload) => {
          if (!alive) return;
          const raw = payload.new as Record<string, unknown>;
          if (raw.user_id !== activeUserId) return;
          appendIncoming(mapWorkspaceNotification(raw));
        }
      )
      .subscribe((status) => {
        if (!alive) return;
        setConnectionOrganizationId(activeOrganizationId);
        if (status === "SUBSCRIBED") {
          setConnectionState("live");
          setConnectionMessage(null);
        } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED") {
          setConnectionState("offline");
          setConnectionMessage("Realtime disconnected. Reconnecting automatically…");
        } else {
          setConnectionState("connecting");
          setConnectionMessage(null);
        }
      });

    return () => {
      alive = false;
      void supabase.removeChannel(channel);
    };
  }, [organizationId, userId, playNotificationSound]);

  const toggleSound = useCallback(() => {
    const next = !soundEnabledRef.current;
    soundEnabledRef.current = next;
    setSoundEnabled(next);
    if (next) {
      // This click is a user gesture, so browsers allow the audio context to start.
      playNotificationSound();
    }
  }, [playNotificationSound]);

  const testSound = useCallback(() => {
    playNotificationSound();
  }, [playNotificationSound]);

  const persistNotificationUserState = useCallback(async (
    notificationId: string,
    patch: Partial<Pick<IntelligenceNotificationUserStateRow, "dismissed_at" | "reminder_at" | "reminder_fired_at" | "read_at">>
  ) => {
    if (!organizationId || !userId || !SUPABASE_CONFIGURED) {
      console.error("[RivalMap] Personal notification actions require an authenticated workspace.");
      return false;
    }
    const existing = notificationUserStates[notificationId];
    const notification = notifications.find((item) => item.id === notificationId);
    const now = new Date().toISOString();
    const payload: Omit<IntelligenceNotificationUserStateRow, "created_at" | "updated_at"> = {
      notification_id: notificationId,
      organization_id: organizationId,
      user_id: userId,
      dismissed_at: existing?.dismissed_at ?? null,
      reminder_at: existing?.reminder_at ?? null,
      reminder_fired_at: existing?.reminder_fired_at ?? null,
      read_at: existing?.read_at ?? null,
      ...patch,
    };
    const supabase = createDatabaseClient();

    if (notification?.source_table === "notifications") {
      const { data, error } = await supabase
        .from("notification_user_state")
        .upsert({
          notification_id: notificationId,
          organization_id: organizationId,
          user_id: userId,
          dismissed_at: payload.dismissed_at,
          reminder_at: payload.reminder_at,
          reminder_fired_at: payload.reminder_fired_at,
          updated_at: now,
        }, { onConflict: "notification_id,user_id" })
        .select("*")
        .single();
      if (error || !data) {
        console.error("[RivalMap] Could not save personal workspace notification state.", error?.message ?? "No row returned");
        return false;
      }
      setNotificationUserStates((current) => ({
        ...current,
        [notificationId]: { ...(data as Record<string, unknown>), read_at: null } as IntelligenceNotificationUserStateRow,
      }));
      return true;
    }

    const { data, error } = await supabase
      .from("intelligence_notification_user_state")
      .upsert({ ...payload, updated_at: now }, { onConflict: "notification_id,user_id" })
      .select("*")
      .single();
    if (error || !data) {
      console.error("[RivalMap] Could not save personal notification state.", error?.message ?? "No row returned");
      return false;
    }
    setNotificationUserStates((current) => ({
      ...current,
      [notificationId]: data as IntelligenceNotificationUserStateRow,
    }));
    return true;
  }, [organizationId, userId, notificationUserStates, notifications]);

  const dismissNotification = useCallback(async (id: string) => {
    const notification = notifications.find((item) => item.id === id);
    const existing = notificationUserStates[id];
    if (!await persistNotificationUserState(id, { dismissed_at: new Date().toISOString() })) return false;
    if (!existing?.dismissed_at && notification?.is_new) {
      if (notification.pillar !== "digital") setUnreadCount((count) => Math.max(0, count - 1));
      setUnreadCountsByPillar((current) => ({
        ...current,
        [notification.pillar]: Math.max(0, current[notification.pillar] - 1),
      }));
    }
    return true;
  }, [notifications, notificationUserStates, persistNotificationUserState]);

  const restoreNotification = useCallback(async (id: string) => {
    const notification = notifications.find((item) => item.id === id);
    const existing = notificationUserStates[id];
    if (!existing?.dismissed_at) return true;
    if (!await persistNotificationUserState(id, { dismissed_at: null })) return false;
    if (notification?.is_new) {
      if (notification.pillar !== "digital") setUnreadCount((count) => count + 1);
      setUnreadCountsByPillar((current) => ({
        ...current,
        [notification.pillar]: current[notification.pillar] + 1,
      }));
    }
    return true;
  }, [notifications, notificationUserStates, persistNotificationUserState]);

  const setReminder = useCallback(async (id: string, reminderAt: string | null) => {
    const patch: Partial<Pick<IntelligenceNotificationUserStateRow, "dismissed_at" | "reminder_at" | "reminder_fired_at">> = {
      reminder_at: reminderAt,
      reminder_fired_at: null,
    };
    if (reminderAt) patch.dismissed_at = null;
    return persistNotificationUserState(id, patch);
  }, [persistNotificationUserState]);

  const markRead = useCallback(async (id: string) => {
    if (!organizationId || !userId || !SUPABASE_CONFIGURED) return;
    const existing = notifications.find((item) => item.id === id);
    if (!existing || !existing.is_new) return;

    const readAt = new Date().toISOString();
    setNotifications((current) =>
      current.map((item) => item.id === id && item.source_table === existing.source_table
        ? { ...item, is_new: false, read_at: readAt }
        : item)
    );
    if (existing.pillar !== "digital") setUnreadCount((count) => Math.max(0, count - 1));
    setUnreadCountsByPillar((current) => ({
      ...current,
      [existing.pillar]: Math.max(0, current[existing.pillar] - 1),
    }));

    const supabase = createDatabaseClient();
    const result = existing.source_table === "notifications"
      ? await supabase
          .from("notifications")
          .update({ read_at: readAt })
          .eq("organization_id", organizationId)
          .eq("user_id", userId)
          .eq("id", id)
      : await supabase
          .from("intelligence_notification_user_state")
          .upsert({
            notification_id: id,
            organization_id: organizationId,
            user_id: userId,
            dismissed_at: notificationUserStates[id]?.dismissed_at ?? null,
            reminder_at: notificationUserStates[id]?.reminder_at ?? null,
            reminder_fired_at: notificationUserStates[id]?.reminder_fired_at ?? null,
            read_at: readAt,
            updated_at: readAt,
          }, { onConflict: "notification_id,user_id" });
    if (result.error) {
      setNotifications((current) =>
        current.map((item) => item.id === id && item.source_table === existing.source_table
          ? { ...item, is_new: true, read_at: null }
          : item)
      );
      if (existing.pillar !== "digital") setUnreadCount((count) => count + 1);
      setUnreadCountsByPillar((current) => ({
        ...current,
        [existing.pillar]: current[existing.pillar] + 1,
      }));
      console.error("[RivalMap] Could not mark notification as read.", result.error.message);
    }
  }, [notifications, organizationId, userId, notificationUserStates]);

  const markAllRead = useCallback(async () => {
    if (!organizationId || !userId || !SUPABASE_CONFIGURED || unreadCount === 0) return;
    const readAt = new Date().toISOString();
    const previousUnread = unreadCount;
    const previousPillarUnread = unreadCountsByPillar;
    const unread = notifications.filter((item) => item.is_new && item.pillar !== "digital");
    if (unread.length === 0) return;
    setNotifications((current) =>
      current.map((item) => item.is_new && item.pillar !== "digital"
        ? { ...item, is_new: false, read_at: readAt }
        : item)
    );
    setUnreadCount(0);
    setUnreadCountsByPillar((current) => ({ ...current, service: 0, operational: 0 }));

    const supabase = createDatabaseClient();
    const intelligenceUnread = unread.filter((item) => item.source_table !== "notifications");
    const workspaceUnread = unread.filter((item) => item.source_table === "notifications");
    const results = await Promise.all([
      intelligenceUnread.length
        ? supabase.from("intelligence_notification_user_state").upsert(
            intelligenceUnread.map((item) => ({
              notification_id: item.id,
              organization_id: organizationId,
              user_id: userId,
              dismissed_at: notificationUserStates[item.id]?.dismissed_at ?? null,
              reminder_at: notificationUserStates[item.id]?.reminder_at ?? null,
              reminder_fired_at: notificationUserStates[item.id]?.reminder_fired_at ?? null,
              read_at: readAt,
              updated_at: readAt,
            })),
            { onConflict: "notification_id,user_id" },
          )
        : Promise.resolve({ error: null }),
      workspaceUnread.length
        ? supabase.from("notifications").update({ read_at: readAt })
            .eq("organization_id", organizationId)
            .eq("user_id", userId)
            .in("id", workspaceUnread.map((item) => item.id))
        : Promise.resolve({ error: null }),
    ]);
    const failed = results.find((result) => result.error);
    if (failed?.error) {
      setUnreadCount(previousUnread);
      setUnreadCountsByPillar(previousPillarUnread);
      setNotifications((current) =>
        current.map((item) => item.read_at === readAt ? { ...item, is_new: true, read_at: null } : item)
      );
      console.error("[RivalMap] Could not mark notifications as read.", failed.error.message);
    }
  }, [organizationId, userId, unreadCount, unreadCountsByPillar, notifications, notificationUserStates]);

  useEffect(() => {
    if (!SUPABASE_CONFIGURED || !organizationId || !userId) return;

    let alive = true;
    const supabase = createDatabaseClient();
    const checkDueReminders = async () => {
      const now = new Date().toISOString();
      const { data: dueRows, error } = await supabase
        .from("intelligence_notification_user_state")
        .select("*")
        .eq("organization_id", organizationId)
        .eq("user_id", userId)
        .not("reminder_at", "is", null)
        .is("reminder_fired_at", null)
        .lte("reminder_at", now)
        .order("reminder_at", { ascending: true })
        .limit(10);
      if (!alive || error || !dueRows?.length) return;

      for (const due of dueRows as IntelligenceNotificationUserStateRow[]) {
        const claimedAt = new Date().toISOString();
        const { data: claimed, error: claimError } = await supabase
          .from("intelligence_notification_user_state")
          .update({ reminder_fired_at: claimedAt, updated_at: claimedAt })
          .eq("organization_id", organizationId)
          .eq("user_id", userId)
          .eq("notification_id", due.notification_id)
          .is("reminder_fired_at", null)
          .lte("reminder_at", claimedAt)
          .select("*");
        if (!alive || claimError || !claimed?.length) continue;

        setNotificationUserStates((current) => ({
          ...current,
          [due.notification_id]: claimed[0] as IntelligenceNotificationUserStateRow,
        }));
        let notification = notifications.find((item) => item.id === due.notification_id);
        if (!notification) {
          const { data } = await supabase
            .from("intelligence_notifications")
            .select("*")
            .eq("organization_id", organizationId)
            .eq("id", due.notification_id)
            .maybeSingle();
          if (!alive || !data) continue;
          notification = mapIntelligenceNotification(data as Record<string, unknown>);
          setNotifications((current) => [notification!, ...current.filter((item) => item.id !== notification!.id)]
            .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()));
        }
        // Digital Technology reminders are kept in their pillar, not the global inbox.
        if (notification.pillar === "digital") continue;
        setLatestIncoming(notification);
        setLatestIncomingIsReminder(true);
        setLatestIncomingOrganizationId(organizationId);
        const currentTime = Date.now();
        if (soundEnabledRef.current && currentTime - lastSoundAtRef.current > 2200) {
          lastSoundAtRef.current = currentTime;
          playNotificationSound();
        }
      }
    };

    void checkDueReminders();
    const intervalId = window.setInterval(() => void checkDueReminders(), 30_000);
    return () => {
      alive = false;
      window.clearInterval(intervalId);
    };
  }, [organizationId, userId, notifications, playNotificationSound]);

  const dismissIncoming = useCallback(() => {
    setLatestIncoming(null);
    setLatestIncomingIsReminder(false);
    setLatestIncomingOrganizationId(null);
  }, []);

  const hasActiveWorkspace = SUPABASE_CONFIGURED && !!organizationId;
  const workspaceNotifications = hasActiveWorkspace && dataOrganizationId === organizationId ? notifications : [];
  const workspaceUnreadCount = hasActiveWorkspace && dataOrganizationId === organizationId ? unreadCount : 0;
  const workspaceUnreadCountsByPillar: PillarUnreadCounts =
    hasActiveWorkspace && dataOrganizationId === organizationId
      ? unreadCountsByPillar
      : { digital: 0, service: 0, operational: 0 };
  const workspaceCompetitorsById =
    hasActiveWorkspace && dataOrganizationId === organizationId ? competitorsById : {};
  const workspaceNotificationUserStates =
    hasActiveWorkspace && dataOrganizationId === organizationId ? notificationUserStates : {};
  const workspaceConnectionState: ConnectionState = !hasActiveWorkspace
    ? "offline"
    : connectionOrganizationId === organizationId
      ? connectionState
      : "connecting";
  const workspaceConnectionMessage = !SUPABASE_CONFIGURED
    ? "Supabase is not configured in the frontend environment."
    : !organizationId
      ? "Your workspace could not be resolved."
      : connectionOrganizationId === organizationId
        ? connectionMessage
        : null;
  const workspaceLatestIncoming = hasActiveWorkspace && latestIncomingOrganizationId === organizationId
    ? latestIncoming
    : null;

  const value = useMemo<NotificationContextValue>(() => ({
    notifications: workspaceNotifications,
    competitorsById: workspaceCompetitorsById,
    unreadCountsByPillar: workspaceUnreadCountsByPillar,
    unreadCount: workspaceUnreadCount,
    connectionState: workspaceConnectionState,
    connectionMessage: workspaceConnectionMessage,
    soundEnabled,
    soundPreset,
    soundVolume,
    notificationUserStates: workspaceNotificationUserStates,
    isOpen,
    latestIncoming: workspaceLatestIncoming,
    latestIncomingIsReminder,
    setIsOpen,
    toggleSound,
    setSoundPreset,
    setSoundVolume,
    testSound,
    markRead,
    markAllRead,
    dismissNotification,
    restoreNotification,
    setReminder,
    dismissIncoming,
  }), [
    workspaceNotifications,
    workspaceCompetitorsById,
    workspaceUnreadCountsByPillar,
    workspaceUnreadCount,
    workspaceConnectionState,
    workspaceConnectionMessage,
    soundEnabled,
    soundPreset,
    soundVolume,
    workspaceNotificationUserStates,
    isOpen,
    workspaceLatestIncoming,
    latestIncomingIsReminder,
    toggleSound,
    testSound,
    markRead,
    markAllRead,
    dismissNotification,
    restoreNotification,
    setReminder,
    dismissIncoming,
  ]);

  return (
    <NotificationContext.Provider value={value}>
      {children}
      <FloatingNotificationBubble />
    </NotificationContext.Provider>
  );
}

export function NotificationBell() {
  const { unreadCount, isOpen, setIsOpen } = useNotificationContext();

  return (
    <button
      type="button"
      onClick={() => setIsOpen(!isOpen)}
      aria-label={unreadCount > 0 ? "Open notifications, " + unreadCount + " unread" : "Open notifications"}
      aria-expanded={isOpen}
      className="relative inline-flex h-9 w-9 items-center justify-center rounded-full text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-900"
    >
      <Bell className="h-5 w-5" />
      {unreadCount > 0 && (
        <span className="absolute -right-0.5 -top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full border-2 border-white bg-rose-500 px-1 text-[9px] font-black leading-none text-white">
          {unreadCount > 99 ? "99+" : unreadCount}
        </span>
      )}
    </button>
  );
}

type BubblePosition = { x: number; y: number };

type DragState = {
  pointerId: number;
  startX: number;
  startY: number;
  startLeft: number;
  startTop: number;
};

function clampPosition(position: BubblePosition, viewport: { width: number; height: number }): BubblePosition {
  return {
    x: Math.max(8, Math.min(viewport.width - 64, position.x)),
    y: Math.max(8, Math.min(viewport.height - 64, position.y)),
  };
}

function FloatingNotificationBubble() {
  const {
    notifications,
    unreadCount,
    connectionState,
    connectionMessage,
    soundEnabled,
    soundPreset,
    soundVolume,
    notificationUserStates,
    isOpen,
    latestIncoming,
    latestIncomingIsReminder,
    setIsOpen,
    toggleSound,
    setSoundPreset,
    setSoundVolume,
    testSound,
    markRead,
    markAllRead,
    dismissNotification,
    restoreNotification,
    setReminder,
    dismissIncoming,
  } = useNotificationContext();

  const [position, setPosition] = useState<BubblePosition | null>(null);
  const [viewport, setViewport] = useState({ width: 1280, height: 800 });
  const [feedFilter, setFeedFilter] = useState<TrayFilter>("all");
  const [reminderTargetId, setReminderTargetId] = useState<string | null>(null);
  const [reminderDateTime, setReminderDateTime] = useState("");
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);
  // The global inbox excludes Digital Technology; the pillar feed keeps the full context.
  const inboxNotifications = notifications.filter((item) => item.pillar !== "digital");
  const dragState = useRef<DragState | null>(null);
  const didDrag = useRef(false);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, setIsOpen]);

  useEffect(() => {
    const updateViewport = () => {
      const nextViewport = { width: window.innerWidth, height: window.innerHeight };
      setViewport(nextViewport);
      setPosition((current) => current ? clampPosition(current, nextViewport) : null);
    };
    window.addEventListener("resize", updateViewport);
    return () => window.removeEventListener("resize", updateViewport);
  }, []);

  const onPointerDown = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (event.button !== 0) return;
    const rect = event.currentTarget.getBoundingClientRect();
    setViewport({ width: window.innerWidth, height: window.innerHeight });
    dragState.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      startLeft: position?.x ?? rect.left,
      startTop: position?.y ?? rect.top,
    };
    didDrag.current = false;
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLButtonElement>) => {
    const drag = dragState.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const deltaX = event.clientX - drag.startX;
    const deltaY = event.clientY - drag.startY;
    if (Math.abs(deltaX) + Math.abs(deltaY) > 5) didDrag.current = true;
    if (didDrag.current) {
      const currentViewport = { width: window.innerWidth, height: window.innerHeight };
      setPosition(clampPosition({
        x: drag.startLeft + deltaX,
        y: drag.startTop + deltaY,
      }, currentViewport));
      setViewport(currentViewport);
    }
  };

  const onPointerUp = () => {
    dragState.current = null;
  };

  const toggleTray = () => {
    if (didDrag.current) {
      didDrag.current = false;
      return;
    }
    const next = !isOpen;
    setIsOpen(next);
    if (next) dismissIncoming();
  };

  return (
    <>
      {!isOpen && latestIncoming && (
        <div
          className="fixed z-[79] w-[min(286px,calc(100vw-24px))] rounded-2xl border border-violet-100 bg-white p-3 shadow-[0_18px_55px_rgba(31,41,55,0.2)]"
          style={{ right: 16, top: 76 }}
          role="status"
        >
          <div className="flex items-start gap-2.5">
            <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
              <PillarIcon pillar={latestIncoming.pillar} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="mb-1 flex items-center gap-1.5">
                <span className="text-[9px] font-black uppercase tracking-widest text-violet-600">
                  {latestIncomingIsReminder ? "Reminder due" : "New " + pillarLabel(latestIncoming.pillar) + " intelligence"}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setFeedFilter(notificationUserStates[latestIncoming.id]?.dismissed_at ? "dismissed" : latestIncomingIsReminder ? "reminders" : "all");
                  setIsOpen(true);
                  void markRead(latestIncoming.id);
                  dismissIncoming();
                }}
                className="block text-left text-[12px] font-extrabold leading-snug text-gray-900 hover:text-violet-700"
              >
                {latestIncoming.title}
              </button>
              {latestIncomingIsReminder ? (
                <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-gray-500">Your scheduled reminder is due. Open the alert to review the source and context.</p>
              ) : latestIncoming.summary ? (
                <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-gray-500">
                  {latestIncoming.summary}
                </p>
              ) : null}
            </div>
            <button
              type="button"
              onClick={dismissIncoming}
              aria-label="Dismiss new notification"
              className="rounded-md p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-700"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {isOpen && (
        <>
          <button
            type="button"
            aria-label="Close notifications dialog"
            className="fixed inset-0 z-[88] cursor-default bg-slate-950/25 backdrop-blur-[2px]"
            onClick={() => setIsOpen(false)}
          />
          <section
            className="fixed z-[90] flex max-h-[min(780px,calc(100dvh-48px))] w-[min(820px,calc(100vw-48px))] flex-col overflow-visible rounded-3xl border border-gray-200 bg-white shadow-[0_32px_100px_rgba(17,24,39,0.28)]"
            style={{ left: "50%", top: "50%", transform: "translate(-50%, -50%)" }}
            aria-label="Intelligence notifications dialog" role="dialog" aria-modal="true"
          >
          <header className="border-b border-gray-100 bg-white px-6 pb-5 pt-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
                    <Bell className="h-4 w-4" />
                  </span>
                  <div>
                    <h2 className="text-[13px] font-extrabold text-gray-900">Intelligence alerts</h2>
                    <p className="mt-0.5 text-[10px] font-semibold text-gray-400">
                      {connectionState === "live" ? "Live updates enabled" : connectionState === "connecting" ? "Connecting to live feed…" : "Live feed disconnected"}
                    </p>
                  </div>
                </div>
                {connectionMessage && (
                  <p className="mt-2 text-[10px] leading-relaxed text-amber-700">{connectionMessage}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Close notifications"
                className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={toggleSound}
                className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-bold transition-colors ${
                  soundEnabled
                    ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                    : "border-gray-200 bg-white text-gray-600 hover:bg-gray-50"
                }`}
                title={soundEnabled ? "Turn alert sound off" : "Enable sound for incoming alerts"}
              >
                {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
                {soundEnabled ? "Sound on" : "Enable sound"}
              </button>
              <div className="flex items-center gap-2">
                <details className="relative">
                  <summary className="inline-flex cursor-pointer list-none items-center gap-2 rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-bold text-gray-600 hover:bg-gray-50">
                    <SlidersHorizontal className="h-4 w-4" /> Sound settings
                  </summary>
                  <div className="absolute right-0 top-full z-[100] mt-2 w-[min(300px,calc(100vw-56px))] rounded-2xl border border-gray-200 bg-white p-4 shadow-xl">
                    <label className="block text-xs font-bold text-gray-700" htmlFor="rivalmap-sound-preset">Sound profile</label>
                    <select
                      id="rivalmap-sound-preset"
                      value={soundPreset}
                      onChange={(event) => setSoundPreset(event.target.value as SoundPreset)}
                      className="mt-2 w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700"
                    >
                      <option value="chime">Premium chime</option>
                      <option value="soft">Soft / minimal</option>
                      <option value="pulse">Distinct pulse</option>
                    </select>
                    <div className="mt-4 flex items-center justify-between gap-3">
                      <label htmlFor="rivalmap-sound-volume" className="text-xs font-bold text-gray-700">Volume</label>
                      <span className="text-xs tabular-nums text-gray-500">{soundVolume}%</span>
                    </div>
                    <input
                      id="rivalmap-sound-volume"
                      type="range"
                      min={0}
                      max={100}
                      step={5}
                      value={soundVolume}
                      onChange={(event) => setSoundVolume(Number(event.target.value))}
                      className="mt-2 w-full accent-violet-600"
                    />
                    <button
                      type="button"
                      onClick={testSound}
                      className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-lg border border-violet-200 bg-violet-50 px-3 py-2 text-xs font-bold text-violet-700 hover:bg-violet-100"
                    >
                      <BellRing className="h-4 w-4" /> Preview sound
                    </button>
                    <p className="mt-2 text-[10px] leading-relaxed text-gray-400">Sound settings are saved in this browser.</p>
                  </div>
                </details>
                <button
                  type="button"
                  onClick={() => void markAllRead()}
                  disabled={unreadCount === 0}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 px-3 py-2 text-xs font-bold text-gray-500 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <CheckCheck className="h-4 w-4" /> Mark all read
                </button>
              </div>
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-1.5 border-t border-gray-100 pt-3">
              {([
                ["all", "All"],
                ["unread", "Unread"],
                ["reminders", "Reminders"],
                ["dismissed", "Dismissed"],
              ] as const).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setFeedFilter(value)}
                  className={`rounded-lg px-3 py-2 text-xs font-bold transition-colors ${
                    feedFilter === value ? "bg-violet-600 text-white shadow-sm" : "text-gray-500 hover:bg-gray-100 hover:text-gray-800"
                  }`}
                >
                  {label}
                  {value === "unread" && unreadCount > 0 && <span className="ml-1.5 rounded-full bg-white/20 px-1.5 py-0.5 text-[10px]">{unreadCount}</span>}
                </button>
              ))}
              <span className="ml-auto text-[10px] font-semibold text-gray-400">{inboxNotifications.length} loaded</span>
            </div>
            {actionFeedback && <p role="status" className="mt-2 text-xs font-semibold text-violet-700">{actionFeedback}</p>}
          </header>

          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
            {inboxNotifications.length === 0 ? (
              <div className="px-6 py-14 text-center">
                <Bell className="mx-auto h-7 w-7 text-gray-200" />
                <p className="mt-3 text-sm font-extrabold text-gray-700">You’re all caught up</p>
                <p className="mt-1 text-xs text-gray-400">New service and operational findings will appear here.</p>
              </div>
            ) : inboxNotifications.filter((notification) => {
              const personalState = notificationUserStates[notification.id];
              if (feedFilter === "unread") return notification.is_new && !personalState?.dismissed_at;
              if (feedFilter === "reminders") return !!personalState?.reminder_at && !personalState?.dismissed_at;
              if (feedFilter === "dismissed") return !!personalState?.dismissed_at;
              return !personalState?.dismissed_at;
            }).length === 0 ? (
              <div className="px-6 py-12 text-center">
                <Bell className="mx-auto h-7 w-7 text-gray-200" />
                <p className="mt-3 text-sm font-extrabold text-gray-700">
                  {feedFilter === "dismissed" ? "No dismissed alerts" : feedFilter === "reminders" ? "No scheduled reminders" : feedFilter === "unread" ? "All caught up" : "No recent alerts"}
                </p>
                <p className="mt-1 text-xs text-gray-400">
                  {feedFilter === "dismissed" ? "Alerts you remove from the inbox can be restored here." : feedFilter === "reminders" ? "Set a reminder on any alert to bring it back to your attention." : "New competitive signals will appear here as they arrive."}
                </p>
              </div>
            ) : inboxNotifications.filter((notification) => {
              const personalState = notificationUserStates[notification.id];
              if (feedFilter === "unread") return notification.is_new && !personalState?.dismissed_at;
              if (feedFilter === "reminders") return !!personalState?.reminder_at && !personalState?.dismissed_at;
              if (feedFilter === "dismissed") return !!personalState?.dismissed_at;
              return !personalState?.dismissed_at;
            }).map((notification) => {
              const personalState = notificationUserStates[notification.id];
              return (
              <article
                key={notification.id}
                className={`border-b border-gray-100 px-6 py-4 transition-colors hover:bg-gray-50/80 ${
                  notification.is_new ? "bg-violet-50/35" : "bg-white"
                }`}
              >
                <div className="flex items-start gap-2.5">
                  <span className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                    notification.pillar === "service"
                      ? "bg-amber-50 text-amber-700"
                      : notification.pillar === "operational"
                        ? "bg-sky-50 text-sky-700"
                        : "bg-violet-50 text-violet-700"
                  }`}>
                    <PillarIcon pillar={notification.pillar} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[9px] font-black uppercase tracking-widest text-gray-400">
                        {pillarLabel(notification.pillar)}
                      </span>
                      {notification.label === "new" && (
                        <span className="rounded bg-violet-100 px-1.5 py-0.5 text-[8px] font-black uppercase tracking-wide text-violet-700">
                          New
                        </span>
                      )}
                      {notification.is_new && <span className="h-1.5 w-1.5 rounded-full bg-violet-500" />}
                    </div>
                    <button
                      type="button"
                      onClick={() => void markRead(notification.id)}
                      className="mt-1 block w-full text-left text-[13px] font-extrabold leading-snug text-gray-900 hover:text-violet-700"
                    >
                      {notification.title}
                    </button>
                    {notification.summary && (
                      <p className="mt-1 line-clamp-3 text-[12px] leading-relaxed text-gray-500">
                        {notification.summary}
                      </p>
                    )}
                    {notification.labels && notification.labels.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {notification.labels.map((label) => (
                          <span key={label} className="rounded-md border border-violet-100 bg-violet-50 px-2 py-1 text-[9px] font-bold text-violet-700">
                            {label}
                          </span>
                        ))}
                      </div>
                    )}
                    <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
                      <span className="text-[10px] font-medium text-gray-400">{formatTime(notification.created_at)}</span>
                      {notification.action_url && (
                        <a
                          href={notification.action_url}
                          onClick={() => void markRead(notification.id)}
                          className="inline-flex items-center gap-1 text-[10px] font-bold text-violet-600 hover:text-violet-800"
                        >
                          Open task <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                      {notification.source_url && (
                        <a
                          href={notification.source_url}
                          target="_blank"
                          rel="noreferrer"
                          onClick={() => void markRead(notification.id)}
                          className="inline-flex items-center gap-1 text-[10px] font-bold text-violet-600 hover:text-violet-800"
                        >
                          Source <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                      {personalState?.reminder_at && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-1 text-[10px] font-bold text-amber-800">
                          <Clock3 className="h-3 w-3" />
                          {personalState.reminder_fired_at ? "Reminder fired" : "Remind " + reminderDateLabel(personalState.reminder_at)}
                        </span>
                      )}
                    </div>
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      {feedFilter !== "dismissed" && (
                        <button
                          type="button"
                          onClick={() => {
                            setReminderTargetId(reminderTargetId === notification.id ? null : notification.id);
                            setReminderDateTime(personalState?.reminder_at
                              ? toDateTimeLocalValue(new Date(personalState.reminder_at))
                              : toDateTimeLocalValue(new Date(Date.now() + 60 * 60 * 1000)));
                          }}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-[10px] font-bold text-gray-600 hover:border-violet-200 hover:bg-violet-50 hover:text-violet-700"
                        >
                          <CalendarClock className="h-3.5 w-3.5" />
                          {personalState?.reminder_at ? "Change reminder" : "Remind me"}
                        </button>
                      )}
                      {personalState?.reminder_at && (
                        <button
                          type="button"
                          onClick={async () => {
                            const ok = await setReminder(notification.id, null);
                            setActionFeedback(ok ? "Reminder cancelled." : "Could not cancel reminder. Please retry.");
                          }}
                          className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[10px] font-bold text-gray-500 hover:bg-gray-100"
                        >
                          <X className="h-3.5 w-3.5" /> Cancel reminder
                        </button>
                      )}
                      {feedFilter === "dismissed" ? (
                        <button
                          type="button"
                          onClick={async () => {
                            const ok = await restoreNotification(notification.id);
                            setActionFeedback(ok ? "Alert restored to your inbox." : "Could not restore alert. Please retry.");
                          }}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-[10px] font-bold text-emerald-700 hover:bg-emerald-100"
                        >
                          <RotateCcw className="h-3.5 w-3.5" /> Restore
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={async () => {
                            const ok = await dismissNotification(notification.id);
                            setActionFeedback(ok ? "Alert removed from your inbox. You can restore it from Dismissed." : "Could not remove alert. Please retry.");
                            if (ok && reminderTargetId === notification.id) setReminderTargetId(null);
                          }}
                          aria-label="Remove notification from your inbox"
                          className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[10px] font-bold text-gray-500 hover:bg-rose-50 hover:text-rose-700"
                        >
                          <Trash2 className="h-3.5 w-3.5" /> Remove
                        </button>
                      )}
                    </div>
                    {reminderTargetId === notification.id && feedFilter !== "dismissed" && (
                      <div className="mt-3 rounded-xl border border-violet-100 bg-violet-50/60 p-3">
                        <label htmlFor={"reminder-" + notification.id} className="block text-[10px] font-extrabold text-gray-700">
                          Remind me at
                        </label>
                        <div className="mt-2 flex flex-wrap items-center gap-2">
                          <input
                            id={"reminder-" + notification.id}
                            type="datetime-local"
                            min={toDateTimeLocalValue(new Date(Date.now() + 60_000))}
                            value={reminderDateTime}
                            onChange={(event) => setReminderDateTime(event.target.value)}
                            className="min-w-[210px] flex-1 rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs text-gray-700"
                          />
                          <button
                            type="button"
                            disabled={!reminderDateTime || new Date(reminderDateTime).getTime() <= Date.now()}
                            onClick={async () => {
                              const ok = await setReminder(notification.id, new Date(reminderDateTime).toISOString());
                              setActionFeedback(ok ? "Reminder saved. It will alert you while RivalMap is open." : "Could not save reminder. Please retry.");
                              if (ok) setReminderTargetId(null);
                            }}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-violet-600 px-3 py-2 text-xs font-bold text-white hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            <Check className="h-3.5 w-3.5" /> Save reminder
                          </button>
                          <button
                            type="button"
                            onClick={() => setReminderTargetId(null)}
                            className="rounded-lg px-3 py-2 text-xs font-bold text-gray-500 hover:bg-white"
                          >
                            Cancel
                          </button>
                        </div>
                        <p className="mt-2 text-[10px] leading-relaxed text-gray-500">Reminders are saved to your workspace account and fire in-app while a RivalMap tab is open.</p>
                      </div>
                    )}
                  </div>
                </div>
              </article>
              );
            })}
          </div>

          <footer className="flex items-center justify-between rounded-b-3xl border-t border-gray-100 bg-gray-50/70 px-6 py-3">
            <span className="text-[9px] font-semibold text-gray-400">
              {unreadCount > 0 ? unreadCount + " unread" : "All caught up"} · {inboxNotifications.length} recent
            </span>
            <span className={`inline-flex items-center gap-1 text-[9px] font-bold ${
              connectionState === "live" ? "text-emerald-600" : "text-gray-400"
            }`}>
              <span className={`h-1.5 w-1.5 rounded-full ${
                connectionState === "live" ? "bg-emerald-500" : "bg-gray-300"
              }`} />
              {connectionState === "live" ? "Live" : "Offline"}
            </span>
          </footer>
          </section>
        </>
      )}

      <button
        type="button"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onClick={toggleTray}
        aria-label="Drag or open floating intelligence notifications"
        aria-expanded={isOpen}
        title="Drag anywhere · Click to open alerts"
        className="hidden"
        style={position ? { left: position.x, top: position.y, touchAction: "none", cursor: "grab" } : { right: 22, bottom: 22, touchAction: "none", cursor: "grab" }}
      >
        <Bell className="h-5 w-5" />
        {unreadCount > 0 && (
          <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-white bg-rose-500 px-1 text-[9px] font-black text-white">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
        {connectionState === "live" && (
          <span className="absolute bottom-1.5 right-1.5 h-2 w-2 rounded-full border border-violet-700 bg-emerald-300" />
        )}
      </button>
    </>
  );
}

type FeedFilter = "all" | "digital" | "service" | "operational";

function eventMeaning(eventType: string) {
  const meanings: Record<string, string> = {
    technology_change: "A monitored web asset changed its detected technology stack.",
    new_finding: "A new intelligence finding was recorded. Inferred findings should be treated as leads, not confirmed facts.",
    service_offer_discovered: "A concierge, travel or lifestyle service proposition was identified from a source.",
    service_partnership_detected: "A new hospitality, travel, loyalty or experience partnership was identified.",
    service_evidence_added: "New source evidence was attached to a service or experience finding.",
  };
  return meanings[eventType] ?? "A new intelligence record was added to the monitored company workspace.";
}

export function TechnologyNotificationFeed() {
  const { notifications, competitorsById, unreadCountsByPillar, connectionState, markRead } = useNotificationContext();
  const [filter, setFilter] = useState<FeedFilter>("all");
  const allPillarUnreadCount = unreadCountsByPillar.digital + unreadCountsByPillar.service + unreadCountsByPillar.operational;

  const filteredNotifications = notifications.filter((item) => {
    if (filter === "digital") return item.pillar === "digital";
    if (filter === "service") return item.pillar === "service";
    if (filter === "operational") return item.pillar === "operational";
    return true;
  });
  const items = filter === "all"
    ? (["digital", "service", "operational"] as const)
        .flatMap((pillar) => filteredNotifications
          .filter((item) => item.pillar === pillar)
          .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
          .slice(0, 3))
        .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
        .slice(0, 8)
    : filteredNotifications.slice(0, 8);

  return (
    <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 px-5 py-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
              <Activity className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-[13px] font-extrabold text-gray-900">Live competitive signals</h2>
              <p className="mt-0.5 text-[10px] font-medium text-gray-400">
                Digital platforms, service experiences and operational intelligence — separated by pillar
              </p>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-1.5 rounded-lg bg-gray-50 p-1">
          {([
            ["all", "All", allPillarUnreadCount],
            ["digital", "Digital", unreadCountsByPillar.digital],
            ["service", "Service & Experience", unreadCountsByPillar.service],
            ["operational", "Operational", unreadCountsByPillar.operational],
          ] as const).map(([value, label, count]) => (
            <button
              key={value}
              type="button"
              onClick={() => setFilter(value)}
              className={`rounded-md px-2.5 py-1.5 text-[10px] font-extrabold transition-colors ${
                filter === value ? "bg-white text-violet-700 shadow-sm" : "text-gray-500 hover:text-gray-800"
              }`}
            >
              <span>{label}</span>
              <span className="ml-1 rounded-full bg-gray-100 px-1.5 py-0.5 text-[9px] tabular-nums text-gray-500">{count}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-50 px-5 py-2.5">
        <div>
          <span className="block text-[10px] font-semibold text-gray-500">
            {allPillarUnreadCount > 0 ? allPillarUnreadCount.toLocaleString() + " unread workspace alerts" : "No unread alerts"}
          </span>
          <span className="mt-0.5 block text-[9px] text-gray-400">
            Digital = website platforms and changes · Service & Experience = concierge, travel, loyalty and member propositions · Operational = how a provider delivers its services
          </span>
        </div>
        <span className={`inline-flex items-center gap-1.5 text-[9px] font-black uppercase tracking-wider ${
          connectionState === "live" ? "text-emerald-600" : "text-gray-400"
        }`}>
          <span className={`h-1.5 w-1.5 rounded-full ${
            connectionState === "live" ? "bg-emerald-500" : "bg-gray-300"
          }`} />
          {connectionState === "live" ? "Live" : connectionState === "connecting" ? "Connecting" : "Offline"}
        </span>
      </div>

      {items.length === 0 ? (
        <div className="px-5 py-8 text-center">
          <Cpu className="mx-auto h-6 w-6 text-gray-200" />
          <p className="mt-2 text-[12px] font-bold text-gray-700">No {filter === "all" ? "recent" : filter} alerts in this feed window</p>
          <p className="mt-1 text-[10px] text-gray-400">
            {connectionState === "live"
              ? "The Realtime channel is connected. Review the matching inventory below; new inserts will appear here."
              : "The live feed is reconnecting. Existing company inventory remains available below."}
          </p>
        </div>
      ) : (
        <div className="divide-y divide-gray-50">
          {items.map((item) => {
            const company = competitorsById[item.competitor_id];
            return (
            <article key={item.id} className={`flex items-start gap-3 px-5 py-3.5 transition-colors hover:bg-gray-50/70 ${
              item.is_new ? "bg-violet-50/25" : ""
            }`}>
              <span className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                item.pillar === "service" ? "bg-amber-50 text-amber-700" : item.pillar === "operational" ? "bg-sky-50 text-sky-700" : "bg-violet-50 text-violet-700"
              }`}>
                <PillarIcon pillar={item.pillar} />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[9px] font-black uppercase tracking-widest text-gray-400">
                    {pillarLabel(item.pillar)}
                  </span>
                  {item.label === "new" && (
                    <span className="rounded bg-violet-100 px-1.5 py-0.5 text-[8px] font-black uppercase text-violet-700">
                      New
                    </span>
                  )}
                  {company && <span className="rounded bg-gray-100 px-1.5 py-0.5 text-[9px] font-bold text-gray-600">{company.name}</span>}
                </div>
                <button
                  type="button"
                  onClick={() => void markRead(item.id)}
                  className="mt-1 block text-left text-[11px] font-extrabold text-gray-900 hover:text-violet-700"
                >
                  {item.title}
                </button>
                {item.summary && <p className="mt-1 line-clamp-2 text-[10px] leading-relaxed text-gray-500">{item.summary}</p>}
                <p className="mt-1 text-[10px] leading-relaxed text-gray-400">{eventMeaning(item.event_type)}</p>
                <div className="mt-1.5 flex items-center gap-3">
                  {company?.domain && <span className="truncate text-[9px] font-medium text-gray-400">{company.domain}</span>}
                  <span className="text-[9px] font-medium text-gray-400">{formatTime(item.created_at)}</span>
                  {item.source_url && (
                    <a href={item.source_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[9px] font-bold text-violet-600 hover:text-violet-800">
                      Source <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              </div>
              {item.is_new && <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-violet-500" />}
            </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
export function useNotificationFeed() {
  const { notifications, competitorsById, connectionState } = useNotificationContext();
  return { notifications, competitorsById, connectionState };
}
function getVisibleScreenContext() {
  const main = document.querySelector("main") || document.body;
  const headings = Array.from(main.querySelectorAll("h1, h2, h3"))
    .map((node) => (node.textContent || "").replace(/\s+/g, " ").trim().slice(0, 150))
    .filter(Boolean)
    .slice(0, 8);
  const selectedText = window.getSelection()?.toString().trim().slice(0, 2000) || "";
  const visibleText = (main.innerText || "").replace(/\n{3,}/g, "\n\n").trim().slice(0, 7000);
  return {
    url: window.location.href.slice(0, 2048),
    pathname: window.location.pathname.slice(0, 512),
    title: document.title.slice(0, 300),
    headings,
    selected_text: selectedText,
    visible_text: visibleText,
    captured_at: new Date().toISOString(),
  };
}

function openGlobalCopilot(mode: "chat" | "investigate") {
  window.dispatchEvent(new CustomEvent("rivalmap:open-copilot", { detail: { mode } }));
}

function openScreenAnalysis() {
  const screenContext = getVisibleScreenContext();
  window.dispatchEvent(new CustomEvent("rivalmap:open-copilot", {
    detail: {
      mode: "investigate",
      auto_send: true,
      screen_context: screenContext,
      prompt: "Explain the information visible on my screen. Start with what this page, announcement or development is about. Identify the key changes and facts, explain how it could affect our primary company and tracked competitors, highlight opportunities and risks, and recommend what we should do next. Separate what the page explicitly states from your analysis and cite RivalMap workspace evidence where available.",
    },
  }));
}

export function IntelligenceTools() {
  return <div className="flex items-center gap-1">
    <button type="button" title="Explain this screen" aria-label="Explain this screen" onClick={openScreenAnalysis}
      className="rounded-lg p-2 text-slate-300 hover:bg-white/10 hover:text-white"><ScanSearch size={17}/></button>
    <button type="button" title="Ask RivalMap" aria-label="Ask RivalMap" onClick={() => openGlobalCopilot("chat")}
      className="flex items-center gap-2 rounded-lg border border-white/15 bg-white/5 p-2 text-xs font-semibold text-white hover:bg-white/10"><BrainCircuit size={16}/><span className="hidden sm:inline">Ask RivalMap</span></button>
  </div>;
}
