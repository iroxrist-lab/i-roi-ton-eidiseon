import type { Metadata } from 'next';
import './globals.css';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { ServiceWorkerRegister } from '@/components/service-worker-register';

export const metadata: Metadata = {
  title: { default: 'Η Ροή των Ειδήσεων', template: '%s | Η Ροή των Ειδήσεων' },
  description: 'Η Ροή των Ειδήσεων — ανεξάρτητη ενημέρωση, άρθρα και αναλύσεις.',
  metadataBase: new URL('https://example.com'),
  applicationName: 'Η Ροή των Ειδήσεων',
  appleWebApp: { capable: true, statusBarStyle: 'default', title: 'Η Ροή' },
  formatDetection: { telephone: false },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="el"><body><ServiceWorkerRegister /><SiteHeader />{children}<SiteFooter /></body></html>;
}
