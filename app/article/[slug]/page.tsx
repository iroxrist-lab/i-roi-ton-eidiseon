import type { Metadata } from 'next';
import Link from 'next/link';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import { getFormatter, getTranslations } from 'next-intl/server';
import { getPublishedArticleBySlug } from '@/lib/public-articles';
import { absoluteUrl, site } from '@/lib/site';
import { ReadingProgress } from '@/components/reading-progress';
import { ShareButtons } from '@/components/share-buttons';
import { LogoMark } from '@/components/logo';

type Props = { params: Promise<{ slug: string }> };

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const article = await getPublishedArticleBySlug(slug);

  if (!article) return {};

  return {
    title: article.title,
    description: article.excerpt || article.title,
    alternates: { canonical: `/article/${slug}` },
    openGraph: {
      type: 'article',
      title: article.title,
      description: article.excerpt || article.title,
      url: `/article/${slug}`,
    },
  };
}

export default async function ArticlePage({ params }: Props) {
  const { slug } = await params;
  const article = await getPublishedArticleBySlug(slug);

  if (!article) notFound();

  const [t, format] = await Promise.all([
    getTranslations(),
    getFormatter(),
  ]);

  const author = t('article.author');
  const date = article.published_at || new Date().toISOString();
  const url = absoluteUrl(`/article/${article.slug}`);

  return (
    <main>
      <ReadingProgress />

      <article>
        <header className="container-page max-w-4xl pt-8 sm:pt-14">
          <nav className="flex items-center gap-2 text-sm text-faint">
            <Link href="/" className="hover:text-ink">
              {t('nav.home')}
            </Link>
            <span>/</span>
            <span>{article.categories?.name || 'Ειδήσεις'}</span>
          </nav>

          <h1 className="headline mt-8 text-4xl leading-tight sm:text-5xl">
            {article.title}
          </h1>

          {article.excerpt && (
            <p className="mt-6 text-xl leading-relaxed text-muted">
              {article.excerpt}
            </p>
          )}

          <div className="mt-8 flex flex-col gap-5 border-y border-line py-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <LogoMark className="size-11" />
              <div className="text-sm">
                <p className="font-semibold">{author}</p>
                <p className="text-faint">
                  {format.dateTime(new Date(date), { dateStyle: 'long' })}
                </p>
              </div>
            </div>
            <ShareButtons url={url} title={article.title} />
          </div>
        </header>

        {article.cover_image_url && (
          <figure className="container-page mt-10 max-w-6xl">
            <div className="relative aspect-[16/9] overflow-hidden rounded-2xl bg-subtle">
              <Image
                src={article.cover_image_url}
                alt={article.title}
                fill
                priority
                sizes="(min-width: 1280px) 1200px, 100vw"
                className="object-cover"
              />
            </div>
          </figure>
        )}

        <div className="container-page mt-12 max-w-3xl">
          <div className="prose prose-lg max-w-none font-serif text-ink sm:prose-xl prose-headings:font-serif prose-headings:font-semibold prose-headings:tracking-tight prose-headings:text-ink prose-p:text-ink/90">
            {article.content.split(/\n{2,}/).map((paragraph, index) => (
              <p key={index}>{paragraph}</p>
            ))}
          </div>

          <div className="mt-12 flex flex-col gap-4 rounded-2xl border border-line bg-surface p-6 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm font-semibold">{t('article.share')}</p>
            <ShareButtons url={url} title={article.title} />
          </div>
        </div>
      </article>
    </main>
  );
}
