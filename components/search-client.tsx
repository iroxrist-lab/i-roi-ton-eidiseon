'use client';

import { useMemo, useState } from 'react';
import { clsx } from 'clsx';
import { Search, SearchX, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { categorySlugs, type CategorySlug } from '@/lib/articles';
import type { Post } from '@/lib/posts';
import { ArticleRow } from '@/components/article-card';
import { PageHeader } from '@/components/page-header';

const normalize = (s: string) => s.toLocaleLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '');

export function SearchClient({ posts, initialQuery = '' }: { posts: Post[]; initialQuery?: string }) {
  const t = useTranslations();
  const [q, setQ] = useState(initialQuery);
  const [cat, setCat] = useState<CategorySlug | null>(null);

  const results = useMemo(() => {
    const term = normalize(q.trim());
    return posts.filter((a) => {
      if (cat && a.categorySlug !== cat) return false;
      if (!term) return true;
      const haystack = `${a.title} ${a.summary} ${a.categoryName ?? ''}`;
      return normalize(haystack).includes(term);
    });
  }, [q, cat, posts]);

  const filtering = q.trim() || cat;
  const chips: { slug: CategorySlug | null; label: string }[] = [
    { slug: null, label: t('search.allCategories') },
    ...categorySlugs.map((slug) => ({ slug, label: t(`categories.${slug}`) })),
  ];

  return (
    <main>
      <PageHeader eyebrow={t('search.eyebrow')} title={t('search.title')}>
        <div className="relative mt-8 max-w-2xl">
          <Search className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-faint" />
          <input
            type="search"
            autoFocus
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t('search.placeholder')}
            aria-label={t('search.eyebrow')}
            className="h-14 w-full rounded-full border border-line bg-canvas pr-12 pl-12 text-base shadow-sm transition outline-none placeholder:text-faint focus:border-accent focus:ring-4 focus:ring-accent/15 [&::-webkit-search-cancel-button]:hidden"
          />
          {q && (
            <button type="button" onClick={() => setQ('')} aria-label={t('search.clear')} className="icon-btn absolute top-1/2 right-2 size-9 -translate-y-1/2">
              <X className="size-4" />
            </button>
          )}
        </div>
        <div className="mt-5 flex flex-wrap gap-2" role="group" aria-label={t('search.filterAria')}>
          {chips.map((c) => (
            <button
              key={c.slug ?? 'all'}
              type="button"
              aria-pressed={cat === c.slug}
              onClick={() => setCat(c.slug)}
              className={clsx(
                'h-9 cursor-pointer rounded-full border px-4 text-sm font-medium transition-colors',
                cat === c.slug ? 'border-ink bg-ink text-canvas' : 'border-line bg-surface text-muted hover:border-ink hover:text-ink',
              )}
            >
              {c.label}
            </button>
          ))}
        </div>
      </PageHeader>

      <div className="container-page pt-10">
        <p className="mb-6 text-sm text-faint" aria-live="polite">
          {filtering ? t('search.results', { count: results.length }) : t('search.allArticles')}
        </p>
        {results.length ? (
          <div className="grid gap-x-8 gap-y-8 lg:grid-cols-2">
            {results.map((a) => (
              <ArticleRow key={a.id} post={a} />
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center py-16 text-center">
            <span className="grid size-12 place-items-center rounded-full bg-subtle text-faint">
              <SearchX className="size-6" />
            </span>
            <h2 className="headline mt-4 text-xl">{t('search.emptyTitle')}</h2>
            <p className="mt-2 text-sm text-muted">{t('search.emptyText')}</p>
          </div>
        )}
      </div>
    </main>
  );
}
