'use client';

import { useTranslations } from 'next-intl';
import { useConversationStore } from '@/lib/conversation-store';
import { supabaseConfigured } from '@/lib/supabase/client';

/** `count` comes from the server. In the local demo (no Supabase), the visitor's own comments are added. */
export function CommentCount({ slug, count }: { slug: string; count: number }) {
  const t = useTranslations('feed');
  const own = useConversationStore().comments[slug]?.length ?? 0;
  return <>{t('comments', { count: count + (supabaseConfigured ? 0 : own) })}</>;
}
