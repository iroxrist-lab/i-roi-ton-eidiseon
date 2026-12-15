import { WifiOff } from 'lucide-react';
import { useTranslations } from 'next-intl';

export default function OfflinePage() {
  const t = useTranslations();
  return (
    <main className="container-page flex max-w-2xl flex-col items-center py-24 text-center">
      <span className="grid size-14 place-items-center rounded-full bg-brand-soft text-brand-ink">
        <WifiOff className="size-7" />
      </span>
      <p className="eyebrow mt-6">{t('metadata.title')}</p>
      <h1 className="mt-3 headline text-3xl">{t('offline.title')}</h1>
      <p className="mt-5 text-lg leading-relaxed text-muted">{t('offline.text')}</p>
      {/* Full page load on purpose: retries the network instead of client-side navigation. */}
      {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
      <a className="btn-primary mt-8" href="/">{t('common.backHome')}</a>
    </main>
  );
}
