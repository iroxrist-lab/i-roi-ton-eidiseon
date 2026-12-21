import Link from 'next/link';
import { clsx } from 'clsx';
import { ChevronRight } from 'lucide-react';
import { absoluteUrl } from '@/lib/site';
import { LogoMark } from './logo';

export type Crumb = { label: string; href?: string };

/**
 * "Όλη η ροή › Ενότητα › Σελίδα". The first crumb is the home page, the last one is the page itself
 * and is cut short when it is long. It also tells search engines the trail (schema.org
 * BreadcrumbList), so results show it instead of the bare address.
 */
export function Breadcrumbs({ label, items, className }: { label: string; items: Crumb[]; className?: string }) {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.label, ...(c.href ? { item: absoluteUrl(c.href) } : {}) })),
  };

  return (
    <nav aria-label={label} className={clsx('min-w-0', className)}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
      <ol className="flex min-w-0 items-center gap-0.5 text-sm">
        {items.map((c, i) => {
          const last = i === items.length - 1;
          if (last || !c.href) {
            return (
              <li key={i} aria-current={last ? 'page' : undefined} className="flex min-w-0 items-center gap-1.5 px-2 py-1 font-medium text-ink">
                <span className="truncate">{c.label}</span>
              </li>
            );
          }
          return (
            <li key={i} className="flex shrink-0 items-center gap-0.5">
              <Link href={c.href} className="inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-muted transition-colors hover:bg-subtle hover:text-ink">
                {i === 0 && <LogoMark className="size-5" />}
                <span>{c.label}</span>
              </Link>
              <ChevronRight aria-hidden className="size-3.5 text-faint" />
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
