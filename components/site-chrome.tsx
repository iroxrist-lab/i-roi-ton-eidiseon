'use client';

import { usePathname } from 'next/navigation';

/** The public site's header and footer; hidden on /admin, which has its own bar. */
export function SiteChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  if (pathname === '/admin' || pathname.startsWith('/admin/')) return null;
  return children;
}
