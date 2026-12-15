'use client';

import { useState } from 'react';
import { clsx } from 'clsx';
import { Check, Link2, Mail } from 'lucide-react';
import { useTranslations } from 'next-intl';

const XIcon = () => (
  <svg viewBox="0 0 24 24" className="size-4" fill="currentColor" aria-hidden>
    <path d="M18.9 2H22l-6.8 7.8L23 22h-6.2l-4.8-6.3L6.4 22H3.3l7.3-8.3L1 2h6.3l4.4 5.8L18.9 2Zm-1.1 18h1.7L6.3 3.9H4.5L17.8 20Z" />
  </svg>
);
const FacebookIcon = () => (
  <svg viewBox="0 0 24 24" className="size-4" fill="currentColor" aria-hidden>
    <path d="M13.5 22v-8.2h2.8l.4-3.2h-3.2V8.5c0-.9.3-1.6 1.6-1.6h1.7V4.1c-.3 0-1.3-.1-2.5-.1-2.5 0-4.1 1.5-4.1 4.3v2.4H7.4v3.2h2.8V22h3.3Z" />
  </svg>
);
const LinkedInIcon = () => (
  <svg viewBox="0 0 24 24" className="size-4" fill="currentColor" aria-hidden>
    <path d="M6.9 8.8H3.5V20h3.4V8.8ZM5.2 3.5a2 2 0 1 0 0 4 2 2 0 0 0 0-4ZM20.5 13.6c0-3-1.6-4.9-4.3-4.9-1.4 0-2.4.8-2.8 1.5V8.8H10V20h3.4v-5.8c0-1.5.4-2.8 2.1-2.8 1.7 0 1.7 1.6 1.7 2.9V20h3.4v-6.4Z" />
  </svg>
);

export function ShareButtons({ url, title, layout = 'row', size = 'md' }: { url: string; title: string; layout?: 'row' | 'column'; size?: 'sm' | 'md' }) {
  const t = useTranslations('article');
  const [copied, setCopied] = useState(false);
  const u = encodeURIComponent(url);
  const tt = encodeURIComponent(title);

  const links = [
    { label: 'X', href: `https://x.com/intent/post?url=${u}&text=${tt}`, icon: <XIcon /> },
    { label: 'Facebook', href: `https://www.facebook.com/sharer/sharer.php?u=${u}`, icon: <FacebookIcon /> },
    { label: 'LinkedIn', href: `https://www.linkedin.com/sharing/share-offsite/?url=${u}`, icon: <LinkedInIcon /> },
  ];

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
      {links.map((l) => (
        <a key={l.label} href={l.href} target="_blank" rel="noopener noreferrer" className={btn} aria-label={t('shareOn', { network: l.label })} title={t('shareOn', { network: l.label })}>
          {l.icon}
        </a>
      ))}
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
