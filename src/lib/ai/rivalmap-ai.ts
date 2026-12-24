import { createClient } from "@/lib/supabase/client";

export type RivalMapCitation = {
  citation: string;
  title: string | null;
  source_table: string | null;
  source_record_id: string | null;
  competitor_id: string | null;
  source_name: string | null;
  url: string | null;
  published_at: string | null;
  pillar_slugs: string[];
  score: number;
  excerpt: string;
  metadata: Record<string, unknown>;
};

export type RivalMapSuggestedAction = {
  id: string;
  label: string;
  kind: "chat" | "investigate" | "navigate";
  prompt?: string;
  target?: string;
};

export type RivalMapScreenContext = {
  url: string;
  pathname: string;
  title: string;
  headings: string[];
  selected_text: string;
  visible_text: string;
  captured_at: string;
};

export type RivalMapChatResponse = {
  conversation_id: string;
  message_id: string;
  answer: string;
  answer_mode: "evidence" | "general" | "mixed";
  mode: "chat" | "investigate";
  citations: RivalMapCitation[];
  suggested_actions?: RivalMapSuggestedAction[];
  model?: string;
  intent?: string;
  retrieval?: { strategy: string; cache_hit: boolean };
  suggested_followups?: string[];
  usage?: {
    input_tokens?: number | null;
    output_tokens?: number | null;
  };
};

export type RivalMapConversationSummary = {
  id: string;
  title: string;
  status: "active" | "archived";
  last_message_at: string | null;
  created_at: string;
  updated_at: string;
};

export type RivalMapStoredMessage = {
  id: string;
  role: "user" | "assistant" | "system" | "tool";
  content: string;
  answer_mode: "evidence" | "general" | "mixed" | null;
  model: string | null;
  created_at: string;
  citations: Array<{
    citation_index: number;
    quote: string | null;
    source: Partial<RivalMapCitation> & { citation?: string };
    score: number | null;
  }>;
  retrieval_metadata?: {
    mode?: "chat" | "investigate";
    intent?: string;
    suggested_followups?: string[];
    suggested_actions?: RivalMapSuggestedAction[];
    screen_context?: RivalMapScreenContext | null;
  };
};

export type RivalMapConversationDetail = {
  conversation: {
    id: string;
    title: string;
    status: "active" | "archived";
    created_at: string;
    updated_at: string;
  };
  messages: RivalMapStoredMessage[];
};

type ChatRequest = {
  message: string;
  mode?: "chat" | "investigate";
  screen_context?: RivalMapScreenContext | null;
  conversation_id?: string | null;
  competitor_ids?: string[];
  pillar_slugs?: string[];
};

function getApiBaseUrl(): string {
  const value = process.env.NEXT_PUBLIC_RIVALMAP_AI_API_URL?.trim();
  if (!value) {
    throw new Error("RivalMap AI is not connected. The API URL is missing from the frontend environment.");
  }
  return value.replace(/\/+$/, "");
}

async function getAuthHeaders(): Promise<Record<string, string>> {
  const supabase = createClient();
  const { data, error } = await supabase.auth.getSession();
  if (error) {
    throw new Error("Your RivalMap session could not be checked. Please sign in again.");
  }
  const token = data.session?.access_token;
  if (!token) {
    throw new Error("Please sign in to RivalMap before using Executive Copilot.");
  }
  return {
    "Content-Type": "application/json",
    Authorization: "Bearer " + token,
  };
}

async function authenticatedRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = await getAuthHeaders();
  let response: Response;
  try {
    response = await fetch(getApiBaseUrl() + path, {
      ...init,
      headers: { ...headers, ...(init.headers as Record<string, string> | undefined) },
      cache: "no-store",
    });
  } catch {
    throw new Error("RivalMap AI could not be reached. Check the backend URL and network connection.");
  }

  const payload = await response.json().catch(() => ({})) as { detail?: unknown };
  if (!response.ok) {
    const detail = typeof payload.detail === "string"
      ? payload.detail
      : response.status === 401
        ? "Your session has expired. Please sign in again."
        : "RivalMap AI returned an error (" + response.status + ").";
    throw new Error(detail);
  }
  return payload as T;
}

export async function sendRivalMapChat(body: ChatRequest): Promise<RivalMapChatResponse> {
  const result = await authenticatedRequest<RivalMapChatResponse>("/ai/chat", {
    method: "POST",
    body: JSON.stringify(body),
  });
  if (!result.answer || typeof result.answer !== "string") {
    throw new Error("RivalMap AI returned an invalid response.");
  }
  return result;
}

export async function listRivalMapConversations(): Promise<RivalMapConversationSummary[]> {
  const result = await authenticatedRequest<{ conversations: RivalMapConversationSummary[] }>(
    "/ai/conversations",
    { method: "GET" },
  );
  return result.conversations || [];
}

export async function getRivalMapConversation(
  conversationId: string,
): Promise<RivalMapConversationDetail> {
  return authenticatedRequest<RivalMapConversationDetail>(
    "/ai/conversations/" + encodeURIComponent(conversationId),
    { method: "GET" },
  );
}
