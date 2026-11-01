// ── Collaboration Service Interface ──────────────────────────────────────────
// Stable contract for all collaboration features: tasks, comments, chat.
//
// Stage 1: implemented by MockCollaborationService (session-only, no persistence).
// Stage 2: replace with SupabaseCollaborationService (Supabase tables).
// Stage 3: add Supabase Realtime subscriptions in the Supabase implementation.
//
// Components import the `collaborationService` singleton from
// mockCollaborationService.ts — they never instantiate a service themselves.
// Stage 2 replaces the singleton export; zero component changes required.

export type TaskPriority = "low" | "medium" | "high";
export type TaskStatus = "open" | "in_progress" | "done" | "cancelled";

export type Task = {
  id: string;
  competitorId: string;
  competitorName: string;
  sectionType: string;
  intelligenceId?: string;
  assignedToId: string;
  assignedToName: string;
  title: string;
  description?: string;
  priority: TaskPriority;
  status: TaskStatus;
  dueDate?: string;
  createdAt: string;
};

export type Comment = {
  id: string;
  authorId: string;
  authorName: string;
  authorInitials: string;
  content: string;
  createdAt: string;
  resolved: boolean;
  parentId?: string;
  replies?: Comment[];
};

export type Message = {
  id: string;
  authorId: string;
  authorName: string;
  authorInitials: string;
  content: string;
  createdAt: string;
};

export type CreateTaskInput = Omit<Task, "id" | "status" | "createdAt">;

export type AddCommentInput = {
  authorId: string;
  authorName: string;
  authorInitials: string;
  content: string;
  parentId?: string;
};

export type SendMessageInput = {
  authorId: string;
  authorName: string;
  authorInitials: string;
  content: string;
};

export interface CollaborationService {
  createTask(input: CreateTaskInput): Promise<Task>;
  getTasksForSection(competitorId: string, section: string): Promise<Task[]>;

  getComments(competitorId: string, section: string, itemId?: string): Promise<Comment[]>;
  addComment(competitorId: string, section: string, input: AddCommentInput, itemId?: string): Promise<Comment>;
  resolveComment(commentId: string): Promise<void>;

  getMessages(competitorId: string, section: string): Promise<Message[]>;
  sendMessage(competitorId: string, section: string, input: SendMessageInput): Promise<Message>;
}
