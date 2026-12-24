import type { Metadata, Viewport } from 'next';
import { Manrope } from 'next/font/google';
import { NextIntlClientProvider } from 'next-intl';
import { getLocale, getTranslations } from 'next-intl/server';
import './globals.css';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { SiteChrome } from '@/components/site-chrome';
import { Analytics } from '@/components/analytics';
import { ServiceWorkerRegister } from '@/components/service-worker-register';
import { getCategories } from '@/lib/categories';
import { getBreakingNews } from '@/lib/breaking';
import { BreakingBanner } from '@/components/breaking-banner';
import { Snowfall } from '@/components/snowfall';
import { site } from '@/lib/site';

// One rounded, geometric family for text and headlines.
const manrope = Manrope({ subsets: ['latin', 'greek'], variable: '--font-manrope', display: 'swap' });

export async function generateMetadata(): Promise<Metadata> {
  const [t, locale] = await Promise.all([getTranslations('metadata'), getLocale()]);
  return {
    metadataBase: new URL(site.url),
    title: { default: site.name, template: t('titleTemplate') },
    description: t('description'),
    applicationName: site.name,
    alternates: { canonical: '/' },
    openGraph: {
      type: 'website',
      siteName: site.name,
      title: site.name,
      description: t('description'),
      locale: locale === 'el' ? 'el_GR' : 'en_US',
      images: [{ url: '/og-default.png', width: 1200, height: 630, alt: site.name }],
    },
    twitter: { card: 'summary_large_image', title: site.name, description: t('description'), images: ['/og-default.png'] },
    robots: { index: true, follow: true },
    appleWebApp: { capable: true, statusBarStyle: 'default', title: site.shortName },
    formatDetection: { telephone: false },
  };
}

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f6f5f9' },
    { media: '(prefers-color-scheme: dark)', color: '#0e0b15' },
  ],
};

// The menu and footer list the categories from /admin/categories: pages without their own
// setting pick up changes within a minute.
export const revalidate = 60;

// Before paint: applies the saved/system theme (no flash of the wrong theme), and hides the home
// page's intro card for readers who have seen it (components/intro-card.tsx), and puts the Santa hat
// on the logo from Dec 1 to Jan 6 by the reader's date (components/santa-hat.tsx).
const themeScript = `(function(){try{var d=document.documentElement,t=localStorage.getItem('theme');if(t==='dark'||(!t&&matchMedia('(prefers-color-scheme: dark)').matches))d.classList.add('dark');if(localStorage.getItem('intro-seen'))d.classList.add('intro-seen')}catch(e){}try{var n=new Date(),m=n.getMonth();if(m===11||(m===0&&n.getDate()<=6))document.documentElement.classList.add('xmas')}catch(e){}})()`;

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const [locale, t, categories, breaking] = await Promise.all([getLocale(), getTranslations('common'), getCategories(), getBreakingNews()]);

  return (
    <html lang={locale} suppressHydrationWarning className={manrope.variable}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        {/* In the head of every page (pages that set their own alternates would drop it from metadata). */}
        <link rel="alternate" type="application/rss+xml" title={site.name} href="/feed.xml" />
      </head>
      <body id="top" className="flex flex-col">
        <NextIntlClientProvider>
          <a
            href="#main"
            className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:bg-ink focus:px-4 focus:py-2 focus:text-canvas"
          >
            {t('skipToContent')}
          </a>
          <ServiceWorkerRegister />
          <SiteChrome>
            <BreakingBanner news={breaking} />
            <SiteHeader categories={categories} />
          </SiteChrome>
          <div id="main" className="flex-1">
            {children}
          </div>
          <SiteChrome>
            <SiteFooter categories={categories} />
          </SiteChrome>
          <Analytics />
          <Snowfall />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
