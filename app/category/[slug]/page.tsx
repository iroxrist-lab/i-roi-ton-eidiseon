import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { MessagesSquare } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { categorySlugs, isCategory } from '@/lib/articles';
import { getPosts } from '@/lib/posts';
import { categoryDot } from '@/lib/category-style';
import { PostCard } from '@/components/post-card';
import { FeedLayout, TopicNav } from '@/components/feed-sidebar';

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
  const [t, all] = await Promise.all([getTranslations(), getPosts()]);
  const name = t(`categories.${slug}`);
  const posts = all.filter((p) => p.categorySlug === slug);

  return (
    <main>
      <FeedLayout active={slug} posts={all}>
        <header className="rounded-3xl border border-line bg-surface p-6 shadow-card sm:p-8">
          <p className="eyebrow">{t('category.eyebrow')}</p>
          <h1 className="headline mt-2 flex items-center gap-3 text-3xl sm:text-4xl">
            <span aria-hidden className={`size-3 rounded-full ${categoryDot[slug]}`} />
            {name}
          </h1>
          <p className="mt-2 text-muted">{t('category.description', { name })}</p>
          <p className="mt-4 text-sm font-semibold text-faint">{t('home.postsCount', { count: posts.length })}</p>
        </header>

        <div className="mt-5 lg:hidden">
          <TopicNav active={slug} layout="chips" />
        </div>

        {posts.length > 0 ? (
          <div className="mt-5 space-y-5">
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
