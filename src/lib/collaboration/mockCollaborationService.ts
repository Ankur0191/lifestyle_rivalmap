/**
 * STAGE 1 — Session-only mock implementation of CollaborationService.
 *
 * All data lives in module-level Maps. Resets on hard reload.
 * No network calls, no persistence, no real-time.
 *
 * This is intentional for Stage 1: users can interact (create tasks, add
 * comments, chat) within a session. Data is gone on reload — this is the
 * accepted Stage 1 constraint, not a bug.
 *
 * STAGE 2: Implement CollaborationService against Supabase tables:
 *   tasks, comments (with parent_comment_id for threads), conversations, messages.
 * STAGE 3: Add Supabase Realtime channel subscriptions for live chat/comments.
 *   Components already await Promises — Realtime just pushes updates via state.
 */

import type {
  CollaborationService,
  Task,
  Comment,
  Message,
  CreateTaskInput,
  AddCommentInput,
  SendMessageInput,
} from "./CollaborationService";

class MockCollaborationService implements CollaborationService {
  private tasks = new Map<string, Task[]>();
  private comments = new Map<string, Comment[]>();
  private messages = new Map<string, Message[]>();

  private taskKey(competitorId: string, section: string) {
    return `${competitorId}:${section}`;
  }
  private commentKey(competitorId: string, section: string, itemId?: string) {
    return itemId ? `${competitorId}:${section}:${itemId}` : `${competitorId}:${section}`;
  }
  private messageKey(competitorId: string, section: string) {
    return `${competitorId}:${section}`;
  }

  async createTask(input: CreateTaskInput): Promise<Task> {
    const task: Task = {
      ...input,
      id: crypto.randomUUID(),
      status: "open",
      createdAt: new Date().toISOString(),
    };
    const key = this.taskKey(input.competitorId, input.sectionType);
    this.tasks.set(key, [...(this.tasks.get(key) ?? []), task]);
    return task;
  }

  async getTasksForSection(competitorId: string, section: string): Promise<Task[]> {
    return this.tasks.get(this.taskKey(competitorId, section)) ?? [];
  }

  async getComments(competitorId: string, section: string, itemId?: string): Promise<Comment[]> {
    return this.comments.get(this.commentKey(competitorId, section, itemId)) ?? [];
  }

  async addComment(
    competitorId: string,
    section: string,
    input: AddCommentInput,
    itemId?: string
  ): Promise<Comment> {
    const comment: Comment = {
      id: crypto.randomUUID(),
      authorId: input.authorId,
      authorName: input.authorName,
      authorInitials: input.authorInitials,
      content: input.content,
      createdAt: new Date().toISOString(),
      resolved: false,
      parentId: input.parentId,
      replies: [],
    };

    const key = this.commentKey(competitorId, section, itemId);
    const existing = this.comments.get(key) ?? [];

    if (input.parentId) {
      // Append as reply to the parent comment
      const updated = existing.map(c =>
        c.id === input.parentId
          ? { ...c, replies: [...(c.replies ?? []), comment] }
          : c
      );
      this.comments.set(key, updated);
    } else {
      this.comments.set(key, [...existing, comment]);
    }

    return comment;
  }

  async resolveComment(commentId: string): Promise<void> {
    // Search all comment maps for the comment ID and mark it resolved
    this.comments.forEach((list, key) => {
      const updated = list.map(c =>
        c.id === commentId ? { ...c, resolved: true } : c
      );
      this.comments.set(key, updated);
    });
  }

  async getMessages(competitorId: string, section: string): Promise<Message[]> {
    return this.messages.get(this.messageKey(competitorId, section)) ?? [];
  }

  async sendMessage(
    competitorId: string,
    section: string,
    input: SendMessageInput
  ): Promise<Message> {
    const message: Message = {
      id: crypto.randomUUID(),
      authorId: input.authorId,
      authorName: input.authorName,
      authorInitials: input.authorInitials,
      content: input.content,
      createdAt: new Date().toISOString(),
    };
    const key = this.messageKey(competitorId, section);
    this.messages.set(key, [...(this.messages.get(key) ?? []), message]);
    return message;
  }
}

/**
 * Singleton instance.
 * Import this in components — never instantiate directly.
 * Stage 2: replace this export with a SupabaseCollaborationService instance.
 */
export const collaborationService: CollaborationService = new MockCollaborationService();
