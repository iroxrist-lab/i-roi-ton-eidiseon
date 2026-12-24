import Image from 'next/image';
import Link from 'next/link';
import { clsx } from 'clsx';
import { useTranslations } from 'next-intl';
import { site } from '@/lib/site';
import { SantaHat } from './santa-hat';

export function LogoMark({ className }: { className?: string }) {
  return <Image src="/logo.png" alt="" aria-hidden width={96} height={94} className={clsx('object-contain', className)} />;
}

export function Logo({ className, tone = 'default' }: { className?: string; tone?: 'default' | 'inverse' }) {
  const t = useTranslations('common');
  return (
    <Link href="/" className={clsx('group inline-flex shrink-0 items-center gap-2 sm:gap-2.5', className)} aria-label={t('homeAria')}>
      <span className="relative inline-flex shrink-0 transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-105">
        <LogoMark className="size-9 sm:size-11" />
        <SantaHat />
      </span>
      <span lang="el" className={clsx('font-serif text-[1.25rem] leading-none sm:text-[1.45rem] font-bold tracking-tight', tone === 'inverse' ? 'text-white' : 'text-ink')}>
        {site.name}
      </span>
    </Link>
  );
}
