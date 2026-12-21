'use client';

import { useEffect } from 'react';
import { X } from 'lucide-react';
import { useTranslations } from 'next-intl';

const KEY = 'intro-seen';

/**
 * The "what is Η Ροή" card on the home page: shown on a reader's first visit only, or until they
 * close it. The script in the root layout hides it before the page paints on later visits.
 */
export function IntroCard({ children }: { children: React.ReactNode }) {
  const t = useTranslations('feed');

  // Seen once: the next visit starts with the news.
  useEffect(() => {
    try {
      localStorage.setItem(KEY, '1');
    } catch {}
  }, []);

  return (
    <div className="intro-card relative">
      {children}
      <button
        type="button"
        onClick={() => document.documentElement.classList.add(KEY)}
        aria-label={t('introClose')}
        title={t('introClose')}
        className="absolute top-3 right-3 grid size-9 cursor-pointer place-items-center rounded-full text-faint transition-colors hover:bg-subtle hover:text-ink"
      >
        <X className="size-4" />
      </button>
    </div>
  );
}
