'use client';

import { useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { clsx } from 'clsx';
import { useTranslations } from 'next-intl';
import { categorySlugs } from '@/lib/articles';

export function useIsActive() {
  const pathname = usePathname();
  return (href: string) => (href === '/' ? pathname === '/' : pathname.startsWith(href));
}

/** The one place the sections live: a tab bar under the header, scrollable on small screens. */
export function SectionNav() {
  const t = useTranslations();
  const pathname = usePathname();
  const isActive = useIsActive();
  const list = useRef<HTMLUListElement>(null);
  const items = [{ href: '/', label: t('feed.allTopics') }, ...categorySlugs.map((slug) => ({ href: `/category/${slug}`, label: t(`categories.${slug}`) }))];

  // On phones, bring the current section into view.
  useEffect(() => {
    const ul = list.current;
    const active = ul?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!ul || !active) return;
    ul.scrollLeft = active.offsetLeft - (ul.clientWidth - active.offsetWidth) / 2;
  }, [pathname]);

  return (
    <nav aria-label={t('header.categoriesNav')} className="relative">
      <div className="container-page">
        <ul ref={list} className="-mx-4 flex overflow-x-auto scroll-smooth px-2 scrollbar-none sm:mx-0 sm:-ml-3 sm:px-0">
          {items.map((item) => {
            const active = isActive(item.href);
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={clsx(
                    'relative inline-flex h-11 items-center px-3 text-sm font-medium whitespace-nowrap transition-colors',
                    'after:absolute after:inset-x-3 after:bottom-0 after:h-0.5 after:rounded-full after:transition-colors',
                    active ? 'text-ink after:bg-accent' : 'text-muted after:bg-transparent hover:text-ink hover:after:bg-line',
                  )}
                >
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
      <div aria-hidden className="pointer-events-none absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-canvas sm:hidden" />
    </nav>
  );
}
