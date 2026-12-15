import Image from 'next/image';
import Link from 'next/link';
import { clsx } from 'clsx';
import { useTranslations } from 'next-intl';
import { site } from '@/lib/site';

export function LogoMark({ className }: { className?: string }) {
  return <Image src="/logo.png" alt="" aria-hidden width={96} height={94} className={clsx('object-contain', className)} />;
}

export function Logo({ className, tone = 'default' }: { className?: string; tone?: 'default' | 'inverse' }) {
  const t = useTranslations('common');
  return (
    <Link href="/" className={clsx('group inline-flex shrink-0 items-center gap-2.5', className)} aria-label={t('homeAria')}>
      <LogoMark className="size-11 transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-105" />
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
