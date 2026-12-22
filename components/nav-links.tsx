'use client';

import { useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { clsx } from 'clsx';
import { useTranslations } from 'next-intl';
import { LayoutGrid } from 'lucide-react';
import type { SiteCategory } from '@/lib/categories';

export function useIsActive() {
  const pathname = usePathname();
  return (href: string) => (href === '/' ? pathname === '/' : pathname.startsWith(href));
}

/**
 * The sections: "everything" and each category with its colour (set on the admin Categories page).
 * In the left column of the feed on wide screens, in the menu drawer, and as a row to swipe above
 * the feed on phones.
 */
export function CategoryLinks({ categories, variant }: { categories: SiteCategory[]; variant: 'sidebar' | 'drawer' | 'chips' }) {
  const t = useTranslations();
  const isActive = useIsActive();
  const items = [{ href: '/', label: t('feed.allTopics'), color: null as string | null }, ...categories.map((c) => ({ href: `/category/${c.slug}`, label: c.name, color: c.color }))];
  const drawer = variant === 'drawer';
  if (variant === 'chips') return <CategoryChips items={items} label={t('header.categoriesNav')} isActive={isActive} />;

  return (
    <nav aria-label={t('header.categoriesNav')}>
      <p className={clsx('eyebrow', drawer ? 'px-4 pb-2' : 'px-3 pb-3')}>{t('header.categoriesNav')}</p>
      <ul className="space-y-0.5">
        {items.map(({ href, label, color }, i) => {
          const active = isActive(href);
          return (
            <li key={href} className={clsx(i === 1 && 'mt-2 border-t border-line pt-2')}>
              <Link
                href={href}
                aria-current={active ? 'page' : undefined}
                className={clsx(
                  'group flex items-center gap-3 rounded-xl transition-colors',
                  drawer ? 'px-4 py-3 text-base' : 'px-3 py-2 text-sm',
                  active ? 'bg-brand-soft font-semibold text-brand-ink' : 'font-medium text-muted hover:bg-subtle hover:text-ink',
                )}
              >
                <span className="grid size-5 shrink-0 place-items-center">
                  {color ? (
                    <span aria-hidden className={clsx('size-2.5 rounded-full transition-transform', active ? 'scale-110' : 'group-hover:scale-110')} style={{ backgroundColor: color }} />
                  ) : (
                    <LayoutGrid aria-hidden className={clsx('size-4', active ? 'text-brand-ink' : 'text-faint group-hover:text-ink')} />
                  )}
                </span>
                <span className="truncate">{label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

type Item = { href: string; label: string; color: string | null };

/** A row of pills that scrolls sideways; the current section is brought into view. */
function CategoryChips({ items, label, isActive }: { items: Item[]; label: string; isActive: (href: string) => boolean }) {
  const row = useRef<HTMLUListElement>(null);
  const activeHref = items.find((i) => isActive(i.href))?.href;

  useEffect(() => {
    const el = row.current;
    const active = el?.querySelector<HTMLElement>('[aria-current="page"]');
    if (el && active) el.scrollLeft = active.offsetLeft - (el.clientWidth - active.offsetWidth) / 2;
  }, [activeHref]);

  return (
    <nav aria-label={label}>
      <ul ref={row} className="flex gap-2 overflow-x-auto px-4 py-0.5 scrollbar-none sm:px-6">
        {items.map(({ href, label, color }) => {
          const active = isActive(href);
          return (
            <li key={href} className="shrink-0">
              <Link
                href={href}
                aria-current={active ? 'page' : undefined}
                className={clsx(
                  'inline-flex h-9 items-center gap-2 rounded-full border px-3.5 text-sm font-semibold whitespace-nowrap transition-colors',
                  active ? 'border-brand bg-brand text-white dark:border-brand-ink dark:bg-brand-soft dark:text-brand-ink' : 'border-line bg-surface text-muted hover:border-ink hover:text-ink',
                )}
              >
                {color ? <span aria-hidden className="size-2 rounded-full" style={{ backgroundColor: color }} /> : <LayoutGrid aria-hidden className="size-3.5" />}
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
