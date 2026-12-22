import Link from 'next/link';
import { ArrowUp, Mail } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { SiteCategory } from '@/lib/categories';
import { site } from '@/lib/site';
import { Logo } from './logo';
import { TikTokIcon } from './tiktok-icon';
import { InstagramIcon } from './instagram-icon';
import { CookieSettingsButton } from './analytics';

const linkClass = 'text-white/60 transition-colors hover:text-white';

export function SiteFooter({ categories }: { categories: SiteCategory[] }) {
  const t = useTranslations();
  return (
    <footer className="site-footer mt-16 bg-brand-strong sm:mt-24 text-white/60">
      <div className="container-page grid gap-10 py-12 sm:grid-cols-2 sm:gap-12 sm:py-16 lg:grid-cols-[1.6fr_1fr_1fr_1fr]">
        <div className="max-w-sm">
          <Logo tone="inverse" />
          <p className="mt-5 text-sm leading-relaxed">{t('footer.about')}</p>
        </div>
        <div>
          <h2 className="text-xs font-semibold tracking-[0.14em] text-white uppercase">{t('footer.sections')}</h2>
          <ul className="mt-5 grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
            {categories.map((c) => (
              <li key={c.slug}>
                <Link href={`/category/${c.slug}`} className={linkClass}>{c.name}</Link>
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
        <div>
          <h2 className="text-xs font-semibold tracking-[0.14em] text-white uppercase">{t('footer.follow')}</h2>
          <ul className="mt-5 space-y-3 text-sm">
            <li>
              <a href={site.instagram.url} target="_blank" rel="noopener noreferrer" className={`inline-flex items-center gap-2 ${linkClass}`}>
                <InstagramIcon /> Instagram
              </a>
            </li>
            <li>
              <a href={site.tiktok.url} target="_blank" rel="noopener noreferrer" className={`inline-flex items-center gap-2 ${linkClass}`}>
                <TikTokIcon /> TikTok
              </a>
            </li>
            <li>
              <a href={`mailto:${site.contactEmail}`} className={`inline-flex items-center gap-2 break-all ${linkClass}`}>
                <Mail className="size-4 shrink-0" /> {site.contactEmail}
              </a>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="container-page flex flex-col gap-4 py-6 text-xs sm:flex-row sm:items-center sm:justify-between">
          <p>{t('footer.copyright', { year: new Date().getFullYear(), brand: site.name })}</p>
          <nav aria-label={t('footer.legal')} className="flex flex-wrap gap-x-5 gap-y-2">
            <Link href="/identity" className={linkClass}>{t('footer.identity')}</Link>
            <Link href="/privacy" className={linkClass}>{t('footer.privacy')}</Link>
            <Link href="/terms" className={linkClass}>{t('footer.terms')}</Link>
            <CookieSettingsButton className={`cursor-pointer ${linkClass}`} />
          </nav>
          <a href="#top" className="inline-flex items-center gap-1.5 transition-colors hover:text-white">
            {t('footer.backToTop')} <ArrowUp className="size-3.5" />
          </a>
        </div>
      </div>
    </footer>
  );
}
