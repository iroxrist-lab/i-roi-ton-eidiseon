import Link from 'next/link';
import { useTranslations } from 'next-intl';

export default function NotFound() {
  const t = useTranslations();
  return (
    <main className="container-page flex max-w-2xl flex-col items-center py-24 text-center">
      <p className="font-serif text-8xl font-bold text-accent">404</p>
      <h1 className="mt-4 headline text-3xl">{t('notFound.title')}</h1>
      <p className="mt-4 text-muted">{t('notFound.text')}</p>
      <div className="mt-8 flex gap-3">
        <Link href="/" className="btn-primary">{t('nav.home')}</Link>
        <Link href="/search" className="btn-outline">{t('nav.search')}</Link>
      </div>
    </main>
  );
}
