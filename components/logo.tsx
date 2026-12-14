import Link from 'next/link';
import { clsx } from 'clsx';
import { useTranslations } from 'next-intl';
import { site } from '@/lib/site';

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" aria-hidden className={className}>
      <rect width="48" height="48" rx="12" fill="var(--color-accent)" />
      <g stroke="#fff" strokeWidth="3.6" strokeLinecap="round">
        <path d="M11 16.5c4.3-3.6 8.7-3.6 13 0s8.7 3.6 13 0" />
        <path d="M11 24.5c4.3-3.6 8.7-3.6 13 0s8.7 3.6 13 0" opacity=".85" />
        <path d="M11 32.5c4.3-3.6 8.7-3.6 13 0" opacity=".7" />
      </g>
    </svg>
  );
}

export function Logo({ className, tone = 'default' }: { className?: string; tone?: 'default' | 'inverse' }) {
  const t = useTranslations('common');
  return (
    <Link href="/" className={clsx('group inline-flex shrink-0 items-center gap-2.5', className)} aria-label={t('homeAria')}>
      <LogoMark className="size-9 transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-105" />
      <span lang="el" className="flex flex-col leading-none">
        <span className={clsx('font-serif text-[1.35rem] font-bold tracking-tight', tone === 'inverse' ? 'text-white' : 'text-ink')}>
          {site.wordmark.primary}
        </span>
        <span className={clsx('mt-0.5 text-[0.6rem] font-semibold tracking-[0.22em] uppercase', tone === 'inverse' ? 'text-white/60' : 'text-muted')}>
          {site.wordmark.secondary}
        </span>
      </span>
    </Link>
  );
}
