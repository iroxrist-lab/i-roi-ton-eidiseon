'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { site } from '@/lib/site';

// Google Tag Manager, loaded only after the visitor accepts analytics cookies (GDPR / Greek DPA).
// Until then, and after "Απόρριψη", nothing is sent to Google. Not loaded on /admin.

const STORAGE_KEY = 'cookie-consent';
const OPEN_EVENT = 'roi:cookie-settings';
type Choice = 'granted' | 'denied';

declare global {
  interface Window {
    dataLayer?: unknown[];
  }
}

function readChoice(): Choice | null {
  try {
    const v = localStorage.getItem(STORAGE_KEY);
    return v === 'granted' || v === 'denied' ? v : null;
  } catch {
    return null;
  }
}

let loaded = false;

function loadTagManager(id: string) {
  if (loaded) return;
  loaded = true;
  const dataLayer = (window.dataLayer = window.dataLayer || []);
  // gtag() pushes the arguments object, which is what Google's consent mode expects.
  const gtag: (...args: unknown[]) => void = function () {
    // eslint-disable-next-line prefer-rest-params
    dataLayer.push(arguments);
  };
  // Analytics only: the site shows no ads, so advertising storage stays off.
  gtag('consent', 'default', { analytics_storage: 'granted', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' });
  dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
  const s = document.createElement('script');
  s.async = true;
  s.src = `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(id)}`;
  document.head.appendChild(s);
}

/** Reopens the cookie banner, e.g. from the footer. */
export function CookieSettingsButton({ className }: { className?: string }) {
  const t = useTranslations('cookies');
  if (!site.gtmId) return null;
  return (
    <button type="button" onClick={() => window.dispatchEvent(new Event(OPEN_EVENT))} className={className}>
      {t('settings')}
    </button>
  );
}

export function Analytics() {
  const t = useTranslations('cookies');
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const admin = pathname === '/admin' || pathname.startsWith('/admin/');

  useEffect(() => {
    if (!site.gtmId || admin) return;
    const choice = readChoice();
    if (choice === 'granted') loadTagManager(site.gtmId);
    else if (choice === null) setOpen(true);
  }, [admin]);

  useEffect(() => {
    const show = () => setOpen(true);
    window.addEventListener(OPEN_EVENT, show);
    return () => window.removeEventListener(OPEN_EVENT, show);
  }, []);

  function choose(choice: Choice) {
    try {
      localStorage.setItem(STORAGE_KEY, choice);
    } catch {}
    setOpen(false);
    if (choice === 'granted') loadTagManager(site.gtmId);
    // Withdrawing consent: Google's script can't be unloaded, so reload without it.
    else if (loaded) location.reload();
  }

  if (!site.gtmId || admin || !open) return null;

  return (
    <div role="dialog" aria-live="polite" aria-label={t('title')} className="fixed inset-x-3 bottom-3 z-50 sm:inset-x-auto sm:right-5 sm:bottom-5 sm:max-w-sm">
      <div className="rounded-2xl border border-line bg-surface p-5 shadow-card">
        <p className="text-sm font-bold">{t('title')}</p>
        <p className="mt-1.5 text-sm leading-relaxed text-muted">
          {t('text')}{' '}
          <Link href="/privacy" className="font-medium text-accent underline-offset-2 hover:underline">
            {t('more')}
          </Link>
        </p>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <button type="button" onClick={() => choose('denied')} className="btn-outline h-10">
            {t('reject')}
          </button>
          <button type="button" onClick={() => choose('granted')} className="btn-primary h-10">
            {t('accept')}
          </button>
        </div>
      </div>
    </div>
  );
}
