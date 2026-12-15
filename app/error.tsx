'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { RotateCcw } from 'lucide-react';
import { useTranslations } from 'next-intl';

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const t = useTranslations();
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="container-page flex max-w-2xl flex-col items-center py-24 text-center">
      <p className="eyebrow">{t('metadata.title')}</p>
      <h1 className="headline mt-4 text-3xl">{t('error.title')}</h1>
      <p className="mt-4 text-muted">{t('error.text')}</p>
      <div className="mt-8 flex gap-3">
        <button type="button" onClick={reset} className="btn-primary">
          <RotateCcw className="size-4" /> {t('error.retry')}
        </button>
        <Link href="/" className="btn-outline">{t('nav.home')}</Link>
      </div>
    </main>
  );
}
