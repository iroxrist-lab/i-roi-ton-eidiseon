import Link from 'next/link';
import { ArrowUp } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { categorySlugs } from '@/lib/articles';
import { site } from '@/lib/site';
import { Logo } from './logo';

const linkClass = 'text-white/60 transition-colors hover:text-white';

export function SiteFooter() {
  const t = useTranslations();
  return (
    <footer className="mt-24 bg-brand-strong text-white/60">
      <div className="container-page grid gap-12 py-16 md:grid-cols-[1.6fr_1fr_1fr]">
        <div className="max-w-sm">
          <Logo tone="inverse" />
          <p className="mt-5 text-sm leading-relaxed">{t('footer.about')}</p>
        </div>
        <div>
          <h2 className="text-xs font-semibold tracking-[0.14em] text-white uppercase">{t('footer.sections')}</h2>
          <ul className="mt-5 grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
            {categorySlugs.map((slug) => (
              <li key={slug}>
                <Link href={`/category/${slug}`} className={linkClass}>{t(`categories.${slug}`)}</Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h2 className="text-xs font-semibold tracking-[0.14em] text-white uppercase">{t('footer.outlet')}</h2>
          <ul className="mt-5 space-y-3 text-sm">
            <li><Link href="/about" className={linkClass}>{t('nav.about')}</Link></li>
            <li><Link href="/contact" className={linkClass}>{t('nav.contact')}</Link></li>
            <li><Link href="/search" className={linkClass}>{t('nav.search')}</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="container-page flex flex-col gap-4 py-6 text-xs sm:flex-row sm:items-center sm:justify-between">
          <p>{t('footer.copyright', { year: new Date().getFullYear(), brand: site.name })}</p>
          <a href="#top" className="inline-flex items-center gap-1.5 transition-colors hover:text-white">
            {t('footer.backToTop')} <ArrowUp className="size-3.5" />
          </a>
        </div>
      </div>
    </footer>
  );
}
