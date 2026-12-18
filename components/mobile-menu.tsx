'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { clsx } from 'clsx';
import { Info, Mail, Menu, Search, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { CategoryLinks, useIsActive } from './nav-links';
import { Logo } from './logo';
import { LocaleSwitcher } from './locale-switcher';
import { localeSwitchEnabled } from '@/i18n/config';
import type { SiteCategory } from '@/lib/categories';

/** The ☰ drawer on small screens: the categories (the left column on wide screens), then search, about and contact. */
export function MobileMenu({ categories }: { categories: SiteCategory[] }) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const pathname = usePathname();
  const isActive = useIsActive();
  const t = useTranslations();
  const items = [
    { href: '/search', label: t('nav.search'), icon: Search },
    { href: '/about', label: t('nav.about'), icon: Info },
    { href: '/contact', label: t('nav.contact'), icon: Mail },
  ];

  useEffect(() => setMounted(true), []);
  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open]);

  return (
    <>
      <button type="button" className="icon-btn lg:hidden" aria-label={t('header.openMenu')} aria-expanded={open} onClick={() => setOpen(true)}>
        <Menu className="size-5" />
      </button>

      {/* Portalled to <body>: the header's backdrop blur would otherwise trap this fixed panel inside the header. */}
      {mounted &&
        createPortal(
          <div className={clsx('fixed inset-0 z-50 overflow-hidden lg:hidden', open ? 'visible' : 'invisible')} aria-hidden={!open}>
            <div
              className={clsx('absolute inset-0 bg-black/40 backdrop-blur-sm transition-opacity', open ? 'opacity-100' : 'opacity-0')}
              onClick={() => setOpen(false)}
            />
            <nav
              aria-label={t('header.mainMenu')}
              className={clsx(
                'absolute inset-y-0 right-0 flex w-80 max-w-[85%] flex-col bg-surface shadow-2xl transition-transform duration-300',
                open ? 'translate-x-0' : 'translate-x-full',
              )}
            >
              <div className="flex h-16 items-center justify-between border-b border-line px-5">
                <Logo />
                <button type="button" className="icon-btn" aria-label={t('header.closeMenu')} onClick={() => setOpen(false)}>
                  <X className="size-5" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto p-3">
                <CategoryLinks categories={categories} variant="drawer" />
                <ul className="mt-3 border-t border-line pt-3">
                {items.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className={clsx(
                        'flex items-center gap-3 rounded-xl px-4 py-3 text-base font-medium transition-colors',
                        isActive(item.href) ? 'bg-brand-soft text-brand-ink' : 'text-ink hover:bg-subtle',
                      )}
                    >
                      <item.icon className="size-5 text-faint" />
                      {item.label}
                    </Link>
                  </li>
                  ))}
                </ul>
              </div>
              {localeSwitchEnabled && (
                <div className="flex items-center justify-between border-t border-line px-5 py-4 text-sm text-muted">
                  {t('header.language')}
                  <LocaleSwitcher />
                </div>
              )}
            </nav>
          </div>,
          document.body,
        )}
    </>
  );
}
