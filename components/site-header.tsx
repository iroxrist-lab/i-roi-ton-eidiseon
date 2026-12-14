import Link from 'next/link';
import { Search } from 'lucide-react';
import { useFormatter, useTranslations } from 'next-intl';
import { Logo } from './logo';
import { NavLinks } from './nav-links';
import { ThemeToggle } from './theme-toggle';
import { MobileMenu } from './mobile-menu';
import { LocaleSwitcher } from './locale-switcher';

function TopBar() {
  const t = useTranslations();
  const format = useFormatter();
  const today = format.dateTime(new Date(), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

  return (
    <div className="bg-[#121216] text-xs text-white/70 dark:border-b dark:border-white/5">
      <div className="container-page flex h-9 items-center justify-between gap-4">
        <p className="truncate">
          <time>{today}</time>
          <span className="hidden sm:inline"> · {t('header.tagline')}</span>
        </p>
        <div className="flex items-center gap-4">
          <nav aria-label={t('footer.outlet')} className="hidden items-center gap-4 md:flex">
            <Link href="/about" className="transition-colors hover:text-white">{t('nav.about')}</Link>
            <Link href="/contact" className="transition-colors hover:text-white">{t('nav.contact')}</Link>
          </nav>
          <LocaleSwitcher tone="dark" />
        </div>
      </div>
    </div>
  );
}

export function SiteHeader() {
  const t = useTranslations('header');
  return (
    <>
      <TopBar />
      <header className="sticky top-0 z-40 border-b border-line bg-canvas/80 backdrop-blur-xl backdrop-saturate-150">
        <div className="container-page flex h-16 items-center justify-between gap-6">
          <Logo />
          <nav aria-label={t('categoriesNav')} className="hidden xl:block">
            <NavLinks />
          </nav>
          <div className="flex items-center gap-0.5">
            <Link href="/search" className="icon-btn" aria-label={t('searchAria')}>
              <Search className="size-5" />
            </Link>
            <ThemeToggle />
            <MobileMenu />
          </div>
        </div>
      </header>
    </>
  );
}
