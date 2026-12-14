import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { articles } from '@/lib/articles';

export function BreakingTicker() {
  const t = useTranslations();
  // Rendered twice so the CSS marquee loops seamlessly.
  const items = [...articles, ...articles];

  return (
    <div className="border-b border-line bg-surface">
      <div className="container-page flex h-11 items-center gap-4">
        <span className="flex shrink-0 items-center gap-2 text-xs font-bold tracking-wider text-accent uppercase">
          <span className="relative flex size-2">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-accent opacity-60" />
            <span className="relative inline-flex size-2 rounded-full bg-accent" />
          </span>
          {t('home.breaking')}
        </span>
        <div className="group relative min-w-0 flex-1 overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_4%,black_96%,transparent)]">
          <ul className="flex w-max animate-ticker gap-10 group-hover:[animation-play-state:paused]">
            {items.map((a, i) => (
              <li key={`${a.id}-${i}`} aria-hidden={i >= articles.length || undefined} className="shrink-0 text-sm">
                <Link href={`/article/${a.slug}`} tabIndex={i >= articles.length ? -1 : undefined} className="text-muted transition-colors hover:text-ink">
                  {t(`articles.${a.slug}.title`)}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
