import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Newspaper } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { articles, categorySlugs, isCategory } from '@/lib/articles';
import { categoryDot } from '@/lib/category-style';
import { ArticleCard, OverlayCard } from '@/components/article-card';
import { PageHeader } from '@/components/page-header';

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return categorySlugs.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  if (!isCategory(slug)) return {};
  const t = await getTranslations();
  const name = t(`categories.${slug}`);
  return { title: name, description: t('category.description', { name }), alternates: { canonical: `/category/${slug}` } };
}

export default async function CategoryPage({ params }: Props) {
  const { slug } = await params;
  if (!isCategory(slug)) notFound();
  const t = await getTranslations();
  const name = t(`categories.${slug}`);
  const [featured, ...items] = articles.filter((a) => a.categorySlug === slug);

  return (
    <main>
      <PageHeader eyebrow={t('category.eyebrow')} title={name} description={t('category.description', { name })}>
        <p className="mt-6 inline-flex items-center gap-2 rounded-full border border-line bg-canvas px-3 py-1 text-sm text-muted">
          <span aria-hidden className={`size-2 rounded-full ${categoryDot[slug]}`} />
          {t('home.articlesCount', { count: items.length + (featured ? 1 : 0) })}
        </p>
      </PageHeader>

      <div className="container-page pt-10">
        {featured ? (
          <>
            <OverlayCard article={featured} size="lg" priority className="min-h-[24rem] sm:min-h-[28rem]" />
            {items.length > 0 && (
              <div className="mt-12 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
                {items.map((a) => (
                  <ArticleCard key={a.id} article={a} />
                ))}
              </div>
            )}
          </>
        ) : (
          <div className="mx-auto flex max-w-md flex-col items-center rounded-2xl border border-dashed border-line px-6 py-16 text-center">
            <span className="grid size-12 place-items-center rounded-full bg-subtle text-faint">
              <Newspaper className="size-6" />
            </span>
            <h2 className="headline mt-4 text-xl">{t('category.emptyTitle')}</h2>
            <p className="mt-2 text-sm text-muted">{t('category.emptyText')}</p>
            <Link href="/" className="btn-outline mt-6">{t('common.backHome')}</Link>
          </div>
        )}

        <nav aria-label={t('category.otherSections')} className="mt-16 border-t border-line pt-8">
          <h2 className="eyebrow mb-4">{t('category.otherSections')}</h2>
          <ul className="flex flex-wrap gap-2">
            {categorySlugs.filter((s) => s !== slug).map((s) => (
              <li key={s}>
                <Link href={`/category/${s}`} className="inline-flex h-10 items-center gap-2 rounded-full border border-line bg-surface px-4 text-sm font-medium text-muted transition-colors hover:border-ink hover:text-ink">
                  <span aria-hidden className={`size-1.5 rounded-full ${categoryDot[s]}`} />
                  {t(`categories.${s}`)}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </main>
  );
}
