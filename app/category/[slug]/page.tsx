import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { MessagesSquare } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { getCategories, getCategory } from '@/lib/categories';
import { getPosts } from '@/lib/posts';
import { PostCard } from '@/components/post-card';
import { FeedLayout } from '@/components/feed-sidebar';
import { Breadcrumbs } from '@/components/breadcrumbs';

type Props = { params: Promise<{ slug: string }> };

// Built once and reused for 60 seconds, so a post published from /admin shows within a minute.
export const revalidate = 60;

// Built ahead of time for today's categories; one added later is built on its first visit.
export async function generateStaticParams() {
  return (await getCategories()).map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const category = await getCategory(slug);
  if (!category) return {};
  const t = await getTranslations();
  const { name } = category;
  return { title: name, description: t('category.description', { name }), alternates: { canonical: `/category/${slug}` } };
}

export default async function CategoryPage({ params }: Props) {
  const { slug } = await params;
  // Unknown and hidden categories have no page.
  const category = await getCategory(slug);
  if (!category) notFound();
  const [t, all] = await Promise.all([getTranslations(), getPosts()]);
  const { name, color } = category;
  const posts = all.filter((p) => p.categorySlug === slug);

  return (
    <main>
      <FeedLayout posts={all}>
        <Breadcrumbs className="-ml-2 mb-3 max-lg:hidden" label={t('article.breadcrumb')} items={[{ label: t('nav.allFeed'), href: '/' }, { label: name }]} />
        {/* One slim line: the name with its colour, and how many posts. */}
        <header className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-line pb-4">
          <h1 className="headline flex items-center gap-2.5 text-2xl sm:text-[1.75rem]">
            <span aria-hidden className="size-2.5 rounded-full" style={{ backgroundColor: color }} />
            {name}
          </h1>
          <p className="text-sm text-faint">{t('home.postsCount', { count: posts.length })}</p>
        </header>

        {posts.length > 0 ? (
          <div className="mt-4 grid grid-cols-1 gap-4 sm:mt-5 sm:gap-5 @3xl:grid-cols-2">
            {posts.map((a, i) => (
              <PostCard key={a.id} post={a} priority={i === 0} />
            ))}
          </div>
        ) : (
          <div className="mt-5 flex flex-col items-center rounded-3xl border border-dashed border-line px-6 py-16 text-center">
            <span className="grid size-12 place-items-center rounded-full bg-subtle text-faint">
              <MessagesSquare className="size-6" />
            </span>
            <h2 className="headline mt-4 text-xl">{t('category.emptyTitle')}</h2>
            <p className="mt-2 text-sm text-muted">{t('category.emptyText')}</p>
            <Link href="/" className="btn-outline mt-6">{t('common.backHome')}</Link>
          </div>
        )}
      </FeedLayout>
    </main>
  );
}
