'use client';

import { useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { clsx } from 'clsx';
import { useTranslations } from 'next-intl';
import { Cpu, Globe2, Hash, Landmark, LayoutGrid, MessageSquareHeart, MapPin, Palette, ShieldAlert, Sparkles, TrendingUp, Trophy, Users, type LucideIcon } from 'lucide-react';
import type { SiteCategory } from '@/lib/categories';

/** Phone-only icons for the original sections; categories added from the admin get a #. */
const icons: Record<string, LucideIcon> = {
  ellada: MapPin,
  kosmos: Globe2,
  politiki: Landmark,
  oikonomia: TrendingUp,
  koinonia: Users,
  texnologia: Cpu,
  athlitismos: Trophy,
  politismos: Palette,
  lifestyle: Sparkles,
  astynomika: ShieldAlert,
  'social-media': MessageSquareHeart,
};

export function useIsActive() {
  const pathname = usePathname();
  return (href: string) => (href === '/' ? pathname === '/' : pathname.startsWith(href));
}

/** The one place the sections live: a tab bar under the header, scrollable on small screens. */
export function SectionNav({ categories }: { categories: SiteCategory[] }) {
  const t = useTranslations();
  const pathname = usePathname();
  const isActive = useIsActive();
  const list = useRef<HTMLUListElement>(null);
  const items = [
    { href: '/', label: t('feed.allTopics'), Icon: LayoutGrid },
    ...categories.map((c) => ({ href: `/category/${c.slug}`, label: c.name, Icon: icons[c.slug] ?? Hash })),
  ];

  // On phones, bring the current section into view.
  useEffect(() => {
    const ul = list.current;
    const active = ul?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!ul || !active) return;
    ul.scrollLeft = active.offsetLeft - (ul.clientWidth - active.offsetWidth) / 2;
  }, [pathname]);

  return (
    <nav aria-label={t('header.categoriesNav')} className="relative">
      <div className="container-page py-2.5">
        <ul
          ref={list}
          className="-mx-4 flex gap-1 overflow-x-auto scroll-smooth px-4 scrollbar-none sm:mx-auto sm:w-fit sm:max-w-full sm:rounded-xl sm:bg-subtle sm:p-1"
        >
          {items.map(({ href, label, Icon }) => {
            const active = isActive(href);
            return (
              <li key={href} className="shrink-0">
                <Link
                  href={href}
                  aria-current={active ? 'page' : undefined}
                  className={clsx(
                    'inline-flex h-9 items-center gap-2 rounded-lg px-3 text-sm whitespace-nowrap transition-all sm:px-2.5 xl:px-3.5',
                    active
                      ? 'bg-surface font-semibold text-ink shadow-[0_1px_2px_rgb(20_5_43/0.08),0_2px_8px_-2px_rgb(20_5_43/0.12)] ring-1 ring-line/70 dark:bg-white/10 dark:ring-white/10'
                      : 'font-medium text-muted hover:bg-surface/60 hover:text-ink',
                  )}
                >
                  <Icon aria-hidden className={clsx('size-4 transition-colors sm:hidden', active ? 'text-brand-ink' : 'text-faint')} />
                  {label}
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
