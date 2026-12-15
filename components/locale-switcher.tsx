'use client';

import { useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { clsx } from 'clsx';
import { useLocale, useTranslations } from 'next-intl';
import { LOCALE_COOKIE, locales, type Locale } from '@/i18n/config';

export function LocaleSwitcher({ tone = 'default' }: { tone?: 'default' | 'dark' }) {
  const t = useTranslations('header');
  const current = useLocale();
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const change = (locale: Locale) => {
    if (locale === current) return;
    document.cookie = `${LOCALE_COOKIE}=${locale}; path=/; max-age=31536000; samesite=lax`;
    startTransition(() => router.refresh());
  };

  return (
    <div
      role="group"
      aria-label={t('language')}
      className={clsx(
        'inline-flex rounded-full p-0.5 text-[0.7rem] font-semibold',
        tone === 'dark' ? 'bg-white/10' : 'border border-line bg-surface',
        pending && 'opacity-60',
      )}
    >
      {locales.map((locale) => {
        const active = locale === current;
        return (
          <button
            key={locale}
            type="button"
            lang={locale}
            aria-pressed={active}
            onClick={() => change(locale)}
            className={clsx(
              'h-6 min-w-8 cursor-pointer rounded-full px-2 uppercase transition-colors',
              tone === 'dark'
                ? active ? 'bg-white text-brand-strong' : 'text-white/70 hover:text-white'
                : active ? 'bg-ink text-canvas' : 'text-muted hover:text-ink',
            )}
          >
            {locale}
          </button>
        );
      })}
    </div>
  );
}
