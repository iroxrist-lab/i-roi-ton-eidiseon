'use client';

import { useTranslations } from 'next-intl';
import { useConversationStore } from '@/lib/conversation-store';

/** Sample comments plus the ones this visitor wrote. */
export function CommentCount({ slug, seed }: { slug: string; seed: number }) {
  const t = useTranslations('feed');
  const own = useConversationStore().comments[slug]?.length ?? 0;
  return <>{t('comments', { count: seed + own })}</>;
}
