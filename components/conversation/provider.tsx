'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useTranslations } from 'next-intl';
import { stances, type CommentView, type Stance } from '@/lib/conversations';
import * as local from '@/lib/conversation-store';
import { getSupabaseBrowser } from '@/lib/supabase/client';

export type Item = CommentView & { liked: boolean };
type Counts = Record<Stance, number>;

type Api = {
  /** 'shared' = stored in Supabase for everyone; 'local' = demo mode, this browser only. */
  mode: 'shared' | 'local';
  status: 'loading' | 'ready' | 'unavailable';
  comments: Item[];
  stance: Counts;
  myStance: Stance | null;
  canModerate: boolean;
  savedName: string;
  /** Resolves to an error message, or null on success. */
  add: (input: { parentId: string | null; author: string; text: string }) => Promise<string | null>;
  remove: (id: string) => Promise<string | null>;
  like: (id: string) => Promise<void>;
  vote: (stance: Stance) => Promise<string | null>;
};

const Ctx = createContext<Api | null>(null);

export function useConversation() {
  const api = useContext(Ctx);
  if (!api) throw new Error('useConversation must be used inside <ConversationProvider>');
  return api;
}

type Remote = {
  comments: { id: string; parent_id: string | null; author_name: string; body: string; newsroom: boolean; created_at: string; likes: number; liked: boolean; mine: boolean }[];
  stance: Counts;
  my_stance: Stance | null;
  can_moderate: boolean;
};

const ZERO: Counts = { agree: 0, disagree: 0, unsure: 0 };
const addCounts = (a: Counts, b: Counts) => Object.fromEntries(stances.map((s) => [s, a[s] + b[s]])) as Counts;
const isSeed = (id: string) => /^s\d+-\d+$/.test(id);

export function ConversationProvider({ slug, seeds, seedStance, children }: { slug: string; seeds: CommentView[]; seedStance: Counts; children: React.ReactNode }) {
  const t = useTranslations('conversation');
  const supabase = getSupabaseBrowser();
  const store = local.useConversationStore();
  const [remote, setRemote] = useState<Remote | null>(null);
  const [status, setStatus] = useState<Api['status']>(supabase ? 'loading' : 'ready');

  // Database error → message for the visitor.
  const message = useCallback(
    (e: { message?: string; code?: string } | null) => {
      const m = e?.message ?? '';
      if (m.includes('rate_limited')) return t('errorRate');
      if (m.includes('article_not_found')) return t('errorClosed');
      if (m.includes('invalid_name')) return t('errorName');
      if (m.includes('invalid_body')) return t('errorText');
      return t('errorGeneric');
    },
    [t],
  );

  const load = useCallback(async () => {
    if (!supabase) return;
    const { data, error } = await supabase.rpc('get_conversation', { p_slug: slug, p_token: local.deviceToken() });
    if (error) {
      // PGRST202: the functions from supabase/comments.sql haven't been created yet.
      setStatus('unavailable');
      if (error.code !== 'PGRST202') console.error('Conversation:', error.message);
      return;
    }
    setRemote(data as Remote);
    setStatus('ready');
  }, [supabase, slug]);

  useEffect(() => {
    load();
  }, [load]);

  const api = useMemo<Api>(() => {
    const seedItems: Item[] = seeds.map((c) => ({ ...c, liked: !!store.liked[c.id], likes: c.likes + (store.liked[c.id] ? 1 : 0) }));

    if (!supabase) {
      const own: Item[] = (store.comments[slug] ?? []).map((c) => ({ ...c, newsroom: false, mine: true, likes: store.liked[c.id] ? 1 : 0, liked: !!store.liked[c.id] }));
      const mine = store.stance[slug] ?? null;
      return {
        mode: 'local',
        status: 'ready',
        comments: [...seedItems, ...own],
        stance: mine ? { ...seedStance, [mine]: seedStance[mine] + 1 } : seedStance,
        myStance: mine,
        canModerate: false,
        savedName: store.name,
        add: async (input) => (local.addComment(slug, input), null),
        remove: async (id) => (local.removeComment(slug, id), null),
        like: async (id) => local.toggleLike(id),
        vote: async (s) => (local.setStance(slug, s), null),
      };
    }

    const shared: Item[] = (remote?.comments ?? []).map((c) => ({
      id: c.id,
      parentId: c.parent_id,
      author: c.author_name,
      newsroom: c.newsroom,
      createdAt: c.created_at,
      likes: Number(c.likes),
      liked: c.liked,
      text: c.body,
      mine: c.mine,
    }));

    return {
      mode: 'shared',
      status,
      comments: [...seedItems, ...shared],
      stance: addCounts(seedStance, remote?.stance ?? ZERO),
      myStance: remote?.my_stance ?? null,
      canModerate: !!remote?.can_moderate,
      savedName: store.name,
      add: async ({ parentId, author, text }) => {
        local.setName(author);
        const { error } = await supabase.rpc('add_comment', { p_slug: slug, p_parent: parentId, p_name: author, p_body: text, p_token: local.deviceToken() });
        if (error) return message(error);
        await load();
        return null;
      },
      remove: async (id) => {
        const { data, error } = await supabase.rpc('delete_comment', { p_id: id, p_token: local.deviceToken() });
        await load();
        return error || !data ? message(error) : null;
      },
      like: async (id) => {
        if (isSeed(id)) return local.toggleLike(id);
        // Show the change straight away, then sync with the database.
        setRemote((r) => r && { ...r, comments: r.comments.map((c) => (c.id === id ? { ...c, liked: !c.liked, likes: Number(c.likes) + (c.liked ? -1 : 1) } : c)) });
        await supabase.rpc('toggle_comment_like', { p_comment: id, p_token: local.deviceToken() });
        await load();
      },
      vote: async (s) => {
        setRemote((r) => {
          if (!r) return r;
          const stance = { ...r.stance };
          if (r.my_stance) stance[r.my_stance] -= 1;
          stance[s] += 1;
          return { ...r, stance, my_stance: s };
        });
        const { error } = await supabase.rpc('set_stance', { p_slug: slug, p_stance: s, p_token: local.deviceToken() });
        await load();
        return error ? message(error) : null;
      },
    };
  }, [supabase, remote, status, seeds, seedStance, store, slug, load, message]);

  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}
