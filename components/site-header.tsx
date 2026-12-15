import Link from 'next/link';
import { Search } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Logo } from './logo';
import { SectionNav } from './nav-links';
import { ThemeToggle } from './theme-toggle';
import { MobileMenu } from './mobile-menu';
import { LocaleSwitcher } from './locale-switcher';

/** A plain GET form, so it works before (and without) JavaScript. */
function HeaderSearch() {
  const t = useTranslations();
  return (
    <form action="/search" role="search" className="relative hidden w-full max-w-sm md:block lg:max-w-md">
      <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-faint" />
      <input
        type="search"
        name="q"
        aria-label={t('header.searchAria')}
        placeholder={t('search.placeholder')}
        className="h-10 w-full rounded-full border border-transparent bg-subtle pr-4 pl-10 text-sm outline-none transition placeholder:text-faint hover:border-line focus:border-accent focus:bg-surface focus:ring-4 focus:ring-accent/15"
      />
    </form>
  );
}

export function SiteHeader() {
  const t = useTranslations('header');
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-canvas/85 backdrop-blur-xl backdrop-saturate-150">
      <div className="container-page flex h-16 items-center justify-between gap-6">
        <Logo />
        <HeaderSearch />
        <div className="flex items-center gap-1">
          <Link href="/search" className="icon-btn md:hidden" aria-label={t('searchAria')}>
            <Search className="size-5" />
          </Link>
          <div className="mr-1 hidden sm:block">
            <LocaleSwitcher />
          </div>
          <ThemeToggle />
          <MobileMenu />
        </div>
      </div>
      <SectionNav />
    </header>
  );
}
