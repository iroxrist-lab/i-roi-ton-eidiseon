// Shared conversation types and helpers. Comments are stored in Supabase (see supabase/comments.sql),
// or in this browser only when Supabase isn't configured (see lib/conversation-store.ts).
import type { Post } from './posts';

export type Stance = 'agree' | 'disagree' | 'unsure';
export const stances: Stance[] = ['agree', 'disagree', 'unsure'];

/** A comment ready to display, in one language. */
export type CommentView = {
  id: string;
  parentId: string | null;
  author: string;
  newsroom: boolean;
  createdAt: string;
  likes: number;
  text: string;
  mine: boolean;
};

/** Posts ordered by how lively their conversation is (newest first when there's no activity yet). */
export function hottest<P extends Pick<Post, 'date' | 'commentCount'>>(posts: P[], count = 4) {
  return [...posts].sort((a, b) => b.commentCount - a.commentCount || b.date.localeCompare(a.date)).slice(0, count);
}
