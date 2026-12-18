import Link from 'next/link';
import { Search } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Logo } from './logo';
import { SectionNav } from './nav-links';
import { ThemeToggle } from './theme-toggle';
import { PushButton } from './push-button';
import { MobileMenu } from './mobile-menu';
import { LocaleSwitcher } from './locale-switcher';
import { localeSwitchEnabled } from '@/i18n/config';
import type { SiteCategory } from '@/lib/categories';

export function SiteHeader({ categories }: { categories: SiteCategory[] }) {
  const t = useTranslations('header');
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-canvas/85 backdrop-blur-xl backdrop-saturate-150">
      <div className="container-page flex h-16 items-center justify-between gap-6">
        <Logo />
        <div className="flex items-center gap-1">
          <Link href="/search" className="icon-btn" aria-label={t('searchAria')} title={t('searchAria')}>
            <Search className="size-5" />
          </Link>
          <div className="mr-1 hidden sm:block">
            {localeSwitchEnabled && <LocaleSwitcher />}
          </div>
          <PushButton />
          <ThemeToggle />
          <MobileMenu />
        </div>
      </div>
      <SectionNav categories={categories} />
    </header>
  );
}
