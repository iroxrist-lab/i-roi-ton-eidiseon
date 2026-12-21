'use client';

import { useState } from 'react';
import { clsx } from 'clsx';
import { Check, Copy } from 'lucide-react';
import { useTranslations } from 'next-intl';

/** A small icon button that copies a text (the contact address); its tooltip says "Αντιγραφή", then "Αντιγράφηκε". */
export function CopyText({ text, className }: { text: string; className?: string }) {
  const t = useTranslations('common');
  const [copied, setCopied] = useState(false);
  const label = copied ? t('copied') : t('copy');

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // No clipboard (old browser or blocked): the address is on screen to copy by hand.
    }
  };

  return (
    <button
      type="button"
      onClick={copy}
      aria-label={label}
      className={clsx(
        'group/copy relative grid size-9 cursor-pointer place-items-center rounded-full border border-line bg-surface text-muted transition-colors hover:border-faint hover:text-ink',
        copied && 'border-emerald-500 text-emerald-600',
        className,
      )}
    >
      {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
      <span
        aria-hidden
        className={clsx(
          'pointer-events-none absolute bottom-full left-1/2 mb-2 -translate-x-1/2 rounded-md bg-ink px-2 py-1 text-xs font-medium whitespace-nowrap text-canvas shadow transition-opacity',
          copied ? 'opacity-100' : 'opacity-0 group-hover/copy:opacity-100 group-focus-visible/copy:opacity-100',
        )}
      >
        {label}
      </span>
      <span className="sr-only" aria-live="polite">
        {copied ? t('copied') : ''}
      </span>
    </button>
  );
}
