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

/** Only stories from the last few days count as "hot", so old ones don't stay on top forever. */
const HOT_DAYS = 3;

/**
 * The liveliest recent conversations: stories from the last HOT_DAYS days, most comments first
 * (newest first on a tie). If there are too few, the newest older stories fill the list.
 */
export function hottest<P extends Pick<Post, 'date' | 'commentCount'>>(posts: P[], count = 4, now = Date.now()) {
  const since = now - HOT_DAYS * 24 * 60 * 60 * 1000;
  const newest = (a: P, b: P) => b.date.localeCompare(a.date);
  const recent = posts.filter((p) => Date.parse(p.date) >= since).sort((a, b) => b.commentCount - a.commentCount || newest(a, b));
  const older = posts.filter((p) => Date.parse(p.date) < since).sort(newest);
  return [...recent, ...older].slice(0, count);
}
