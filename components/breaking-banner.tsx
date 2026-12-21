'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { BreakingNews } from '@/lib/breaking';

const STORAGE_KEY = 'breaking-dismissed';

/**
 * The red bar above the header for urgent news. A reader can close it; it comes back when the
 * newsroom changes it (each change has a new time).
 */
export function BreakingBanner({ news }: { news: BreakingNews | null }) {
  const t = useTranslations('breaking');
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    try {
      setDismissed(Boolean(news) && localStorage.getItem(STORAGE_KEY) === news?.updatedAt);
    } catch {}
  }, [news]);

  if (!news || dismissed) return null;

  const close = () => {
    setDismissed(true);
    try {
      localStorage.setItem(STORAGE_KEY, news.updatedAt);
    } catch {}
  };
  const external = news.link?.startsWith('https://');
  const content = (
    <>
      <span className="line-clamp-2 sm:line-clamp-1">{news.text}</span>
      {news.link && <ArrowRight aria-hidden className="size-4 shrink-0 transition-transform group-hover:translate-x-0.5" />}
    </>
  );

  return (
    <aside aria-label={t('label')} className="bg-accent text-white">
      <div className="container-page flex min-h-11 items-center gap-3 py-2">
        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-1 text-[0.7rem] font-extrabold tracking-wider uppercase">
          <span aria-hidden className="relative flex size-2">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-white opacity-70 motion-reduce:hidden" />
            <span className="relative inline-flex size-2 rounded-full bg-white" />
          </span>
          {t('tag')}
        </span>
        {news.link ? (
          <Link
            href={news.link}
            {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
            className="group flex min-w-0 flex-1 items-center gap-2 text-sm font-semibold hover:underline"
          >
            {content}
          </Link>
        ) : (
          <p className="flex min-w-0 flex-1 items-center gap-2 text-sm font-semibold">{content}</p>
        )}
        <button type="button" onClick={close} className="grid size-8 shrink-0 cursor-pointer place-items-center rounded-full text-white/80 transition-colors hover:bg-white/15 hover:text-white" aria-label={t('close')} title={t('close')}>
          <X className="size-4" />
        </button>
      </div>
    </aside>
  );
}
