import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ChevronRight } from 'lucide-react';
import { getFormatter, getLocale, getTranslations } from 'next-intl/server';
import { getPost, getRelated } from '@/lib/posts';
import { seedComments, seedStance } from '@/lib/conversations';
import { absoluteUrl, site } from '@/lib/site';
import { ArticleRow } from '@/components/article-card';
import { StancePoll } from '@/components/conversation/stance-poll';
import { Conversation } from '@/components/conversation/conversation';
import { ConversationProvider } from '@/components/conversation/provider';
import { SectionHeading } from '@/components/section-heading';
import { DemoNotice } from '@/components/demo-notice';
import { ReadingProgress } from '@/components/reading-progress';
import { ShareButtons } from '@/components/share-buttons';
import { LogoMark } from '@/components/logo';
import { PostImage } from '@/components/post-image';

type Props = { params: Promise<{ slug: string }> };

// Posts can be published from /admin at any time, so always load the latest.
export const dynamic = 'force-dynamic';

const minutesToRead = (text: string) => Math.max(1, Math.round(text.split(/\s+/).filter(Boolean).length / 200));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const post = await getPost((await params).slug);
  if (!post) return {};
  const description = post.summary || post.title;
  const path = `/article/${post.slug}`;
  const images = post.image ? [{ url: post.image, alt: post.imageAlt }] : undefined;
  return {
    title: post.title,
    description,
    alternates: { canonical: path },
    openGraph: { type: 'article', title: post.title, description, url: path, publishedTime: post.date, images },
    twitter: { card: post.image ? 'summary_large_image' : 'summary', title: post.title, description, images: post.image ? [post.image] : undefined },
  };
}

export default async function ArticlePage({ params }: Props) {
  const { slug } = await params;
  const post = await getPost(slug);
  if (!post) notFound();

  const [t, format, locale, related] = await Promise.all([getTranslations(), getFormatter(), getLocale(), getRelated(post)]);
  const author = t('article.author');
  const url = absoluteUrl(`/article/${post.slug}`);

  // Admin posts: paragraphs separated by blank lines. Sample posts: the sample body from messages.
  const paragraphs = post.content ? post.content.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean) : null;
  const readingText = paragraphs ? paragraphs.join(' ') : [post.summary, t('article.body.p1'), t('article.body.p2'), t('article.body.p3')].join(' ');

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'NewsArticle',
    headline: post.title,
    description: post.summary || post.title,
    image: post.image ? [post.image] : undefined,
    datePublished: post.date,
    dateModified: post.date,
    inLanguage: locale,
    mainEntityOfPage: url,
    author: [{ '@type': 'Organization', name: author }],
    commentCount: post.commentCount,
    publisher: { '@type': 'Organization', name: site.name, logo: { '@type': 'ImageObject', url: absoluteUrl('/icons/icon-512.png') } },
  };

  return (
    <main>
      <ReadingProgress />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />

      <article>
        <header className="container-page max-w-4xl pt-8 sm:pt-14">
          <nav aria-label={t('article.breadcrumb')} className="flex items-center gap-1.5 text-sm text-faint">
            <Link href="/" className="transition-colors hover:text-ink">{t('nav.home')}</Link>
            {post.categoryName && (
              <>
                <ChevronRight className="size-3.5" />
                {post.categorySlug ? (
                  <Link href={`/category/${post.categorySlug}`} className="transition-colors hover:text-ink">{post.categoryName}</Link>
                ) : (
                  <span>{post.categoryName}</span>
                )}
              </>
            )}
          </nav>
          {post.categoryName && (
            <span className="mt-8 inline-flex items-center gap-2 rounded-full bg-accent-soft px-3 py-1 text-xs font-semibold text-accent">
              <span aria-hidden className={`size-1.5 rounded-full ${post.dot}`} />
              {post.categoryName}
            </span>
          )}
          <h1 className="headline mt-4 text-4xl leading-[1.08] sm:text-5xl lg:text-[3.5rem]">{post.title}</h1>
          {post.summary && <p className="mt-6 text-xl leading-relaxed text-muted sm:text-[1.35rem]">{post.summary}</p>}

          <div className="mt-8 flex flex-col gap-5 border-y border-line py-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <LogoMark className="size-11" />
              <div className="text-sm">
                <p className="font-semibold">{author}</p>
                <p className="text-faint">
                  <time dateTime={post.date}>{format.dateTime(new Date(post.date), { dateStyle: 'long' })}</time> · {t('article.readingTime', { minutes: minutesToRead(readingText) })}
                </p>
              </div>
            </div>
            <ShareButtons url={url} title={post.title} />
          </div>
        </header>

        {post.image && (
          <figure className="container-page mt-10 max-w-6xl">
            <div className="relative aspect-[16/9] overflow-hidden rounded-2xl bg-subtle sm:rounded-3xl">
              <PostImage src={post.image} alt={post.imageAlt} priority sizes="(min-width: 1280px) 1200px, 100vw" />
            </div>
            {post.sampleSlug && <figcaption className="mx-auto mt-3 max-w-4xl text-sm text-faint">{post.imageAlt}</figcaption>}
          </figure>
        )}

        <div className="container-page mt-12 max-w-3xl">
          <div className="prose prose-lg max-w-none font-serif text-ink sm:prose-xl prose-headings:font-serif prose-headings:font-semibold prose-headings:tracking-tight prose-headings:text-ink prose-p:text-ink/90 prose-a:text-accent prose-lead:text-ink">
            {paragraphs ? (
              paragraphs.map((p, i) => (
                <p key={i} className="whitespace-pre-line">
                  {p}
                </p>
              ))
            ) : (
              <>
                <p className="lead font-semibold">{post.summary}</p>
                <p>{t('article.body.p1')}</p>
                <h2>{t('article.body.h2')}</h2>
                <p>{t('article.body.p2')}</p>
                <p>{t('article.body.p3')}</p>
              </>
            )}
          </div>

          <div className="mt-12 flex flex-col gap-4 rounded-2xl border border-line bg-surface p-6 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm font-semibold">{t('article.share')}</p>
            <ShareButtons url={url} title={post.title} />
          </div>
          {post.sampleSlug && (
            <div className="mt-6">
              <DemoNotice>{t('article.demoNotice')}</DemoNotice>
            </div>
          )}
        </div>
      </article>

      <div className="container-page mt-16 max-w-3xl space-y-16">
        <ConversationProvider slug={post.slug} seeds={seedComments(post, locale, site.name)} seedStance={seedStance(post)}>
          {post.statement && (
            <div id="stance" className="scroll-mt-28">
              <StancePoll slug={post.slug} statement={post.statement} />
            </div>
          )}
          <Conversation question={post.question} />
        </ConversationProvider>
      </div>

      {related.length > 0 && (
        <section className="container-page mt-24 max-w-3xl">
          <SectionHeading title={t('article.related')} href="/" linkLabel={t('article.backToFeed')} />
          <div className="divide-y divide-line">
            {related.map((p) => (
              <ArticleRow key={p.id} post={p} className="py-5 first:pt-0" />
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
