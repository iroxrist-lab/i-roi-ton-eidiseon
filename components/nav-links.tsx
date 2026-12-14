'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { clsx } from 'clsx';
import { useTranslations } from 'next-intl';
import { categorySlugs } from '@/lib/articles';

export function useNavItems() {
  const t = useTranslations();
  return [
    { href: '/', label: t('nav.home') },
    ...categorySlugs.map((slug) => ({ href: `/category/${slug}`, label: t(`categories.${slug}`) })),
  ];
}

export function useIsActive() {
  const pathname = usePathname();
  return (href: string) => (href === '/' ? pathname === '/' : pathname.startsWith(href));
}

export function NavLinks() {
  const isActive = useIsActive();
  const items = useNavItems();
  return (
    <ul className="flex items-center gap-0.5">
      {items.map((item) => {
        const active = isActive(item.href);
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              aria-current={active ? 'page' : undefined}
              className={clsx(
                'inline-flex h-9 items-center rounded-full px-3.5 text-sm font-medium transition-colors',
                active ? 'bg-ink text-canvas' : 'text-muted hover:bg-subtle hover:text-ink',
              )}
            >
              {item.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
