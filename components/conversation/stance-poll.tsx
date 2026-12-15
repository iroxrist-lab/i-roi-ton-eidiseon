'use client';

import { useState } from 'react';
import { clsx } from 'clsx';
import { Check, HelpCircle, ThumbsDown, ThumbsUp } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { stances, type Stance } from '@/lib/conversations';
import { useConversation } from './provider';

const icons = { agree: ThumbsUp, disagree: ThumbsDown, unsure: HelpCircle };
const bars: Record<Stance, string> = { agree: 'bg-emerald-500', disagree: 'bg-rose-500', unsure: 'bg-amber-400' };

/** "Where do you stand?" — a one-tap poll on the post's statement. Results show after voting. */
export function StancePoll({ slug, statement }: { slug: string; statement: string }) {
  const t = useTranslations('stance');
  const { stance: counts, myStance: mine, vote, status } = useConversation();
  const [error, setError] = useState('');
  const total = stances.reduce((sum, s) => sum + counts[s], 0);
  const pct = (s: Stance) => (total ? Math.round((counts[s] / total) * 100) : 0);

  return (
    <section aria-labelledby={`stance-${slug}`} className="rounded-2xl border border-line bg-surface p-5 shadow-card sm:p-6">
      <p id={`stance-${slug}`} className="eyebrow">{t('title')}</p>
      <p className="headline mt-2 text-xl leading-snug sm:text-2xl">«{statement}»</p>

      <div className="mt-5 grid gap-2.5" role="group" aria-label={t('title')}>
        {stances.map((s) => {
          const Icon = icons[s];
          const selected = mine === s;
          return (
            <button
              key={s}
              type="button"
              aria-pressed={selected}
              disabled={status !== 'ready'}
              onClick={async () => setError((await vote(s)) ?? '')}
              className={clsx(
                'relative isolate flex h-12 cursor-pointer items-center disabled:cursor-wait gap-3 overflow-hidden rounded-xl border px-4 text-left text-sm font-semibold transition-colors',
                selected ? 'border-ink' : 'border-line hover:border-ink/40',
              )}
            >
              {mine && (
                <span
                  aria-hidden
                  className={clsx('absolute inset-y-0 left-0 -z-10 opacity-20 transition-[width] duration-700 ease-out', bars[s])}
                  style={{ width: `${pct(s)}%` }}
                />
              )}
              <Icon className="size-4 shrink-0 text-muted" />
              <span className="flex-1">{t(s)}</span>
              {selected && <Check className="size-4 text-accent" aria-label={t('yours')} />}
              {mine && <span className="w-10 text-right tabular-nums">{pct(s)}%</span>}
            </button>
          );
        })}
      </div>

      {error && (
        <p role="alert" className="mt-3 text-sm font-medium text-accent">
          {error}
        </p>
      )}
      <p className="mt-4 text-xs text-faint" aria-live="polite">
        {t('votes', { count: total })} · {mine ? t('thanks') : t('prompt')}
      </p>
    </section>
  );
}
