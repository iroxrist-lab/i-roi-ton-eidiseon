'use client';

import { useState } from 'react';
import { clsx } from 'clsx';
import { Check, Link2, Mail } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { site } from '@/lib/site';
import { TikTokIcon } from './tiktok-icon';
import { InstagramIcon } from './instagram-icon';

export function ShareButtons({ url, title, layout = 'row', size = 'md' }: { url: string; title: string; layout?: 'row' | 'column'; size?: 'sm' | 'md' }) {
  const t = useTranslations('article');
  const [copied, setCopied] = useState(false);
  const u = encodeURIComponent(url);
  const tt = encodeURIComponent(title);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

  const btn = clsx(
    'grid cursor-pointer place-items-center rounded-full border border-line bg-surface text-muted transition-colors hover:border-ink hover:text-ink',
    size === 'sm' ? 'size-9' : 'size-10',
  );

  return (
    <div className={clsx('flex', size === 'sm' ? 'gap-1.5' : 'gap-2', layout === 'column' && 'flex-col')} role="group" aria-label={t('share')}>
      <a href={site.tiktok.url} target="_blank" rel="noopener noreferrer" className={btn} aria-label={t('followTikTok')} title={t('followTikTok')}>
        <TikTokIcon />
      </a>
      <a href={site.instagram.url} target="_blank" rel="noopener noreferrer" className={btn} aria-label={t('followInstagram')} title={t('followInstagram')}>
        <InstagramIcon />
      </a>
      <a href={`mailto:?subject=${tt}&body=${u}`} className={btn} aria-label={t('shareEmail')} title={t('shareEmail')}>
        <Mail className="size-4" />
      </a>
      <button type="button" onClick={copy} className={clsx(btn, copied && 'border-emerald-500 text-emerald-600')} aria-label={copied ? t('copied') : t('copyLink')} title={copied ? t('copied') : t('copyLink')}>
        {copied ? <Check className="size-4" /> : <Link2 className="size-4" />}
      </button>
      <span className="sr-only" aria-live="polite">{copied ? t('copied') : ''}</span>
    </div>
  );
}
