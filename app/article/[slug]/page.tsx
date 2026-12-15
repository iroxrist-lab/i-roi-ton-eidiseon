import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, BadgeCheck, ChevronRight } from 'lucide-react';
import { getFormatter, getLocale, getTranslations } from 'next-intl/server';
import { getPost, getRelated, type Post } from '@/lib/posts';
import { seedComments, seedStance } from '@/lib/conversations';
import { absoluteUrl, site } from '@/lib/site';
import { StancePoll } from '@/components/conversation/stance-poll';
import { Conversation } from '@/components/conversation/conversation';
import { ConversationProvider } from '@/components/conversation/provider';
import { ConversationCard, MobileActionBar, PostStats } from '@/components/conversation/post-actions';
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

  const hasPoll = Boolean(post.statement);

  return (
    <main className="pb-24 lg:pb-0">
      <ReadingProgress />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />

      <ConversationProvider slug={post.slug} seeds={seedComments(post, locale, site.name)} seedStance={seedStance(post)}>
        <div className="container-page max-w-6xl py-6 sm:py-8">
          <nav aria-label={t('article.breadcrumb')} className="flex items-center gap-1.5 text-sm text-faint">
            <Link href="/" className="inline-flex items-center gap-1.5 font-medium transition-colors hover:text-ink">
              <ArrowLeft className="size-4" /> {t('article.backToFeed')}
            </Link>
            {post.categoryName && post.categorySlug && (
              <>
                <ChevronRight className="size-3.5" />
                <Link href={`/category/${post.categorySlug}`} className="transition-colors hover:text-ink">{post.categoryName}</Link>
              </>
            )}
          </nav>

          {/* Phones: post, poll, conversation. Desktop: post and conversation on the left, poll and related posts in a sticky column. */}
          <div className="mt-5 grid gap-8 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-10 xl:grid-cols-[minmax(0,1fr)_22rem]">
            <article className="min-w-0 overflow-hidden rounded-3xl border border-line bg-surface shadow-card lg:col-start-1 lg:row-start-1">
              <header className="p-5 sm:p-8">
                <div className="flex items-center gap-3">
                  <LogoMark className="size-11 shrink-0" />
                  <div className="min-w-0 flex-1 text-sm leading-tight">
                    <p className="flex items-center gap-1 font-semibold">
                      <span className="truncate">{site.name}</span>
                      <BadgeCheck className="size-4 shrink-0 text-accent" aria-label={t('feed.verified')} />
                    </p>
                    <p className="mt-0.5 truncate text-faint">
                      {t('feed.handle')} · <time dateTime={post.date}>{format.dateTime(new Date(post.date), { dateStyle: 'medium', timeStyle: 'short' })}</time> ·{' '}
                      {t('article.readingTime', { minutes: minutesToRead(readingText) })}
                    </p>
                  </div>
                  {post.categoryName && (
                    <span className="hidden shrink-0 items-center gap-1.5 rounded-full border border-line px-3 py-1 text-xs font-semibold text-muted sm:inline-flex">
                      <span aria-hidden className={`size-1.5 rounded-full ${post.dot}`} />
                      {post.categoryName}
                    </span>
                  )}
                </div>
                <h1 className="headline mt-6 text-[1.9rem] leading-[1.12] sm:text-[2.6rem]">{post.title}</h1>
                {post.summary && <p className="mt-4 text-lg leading-relaxed text-muted sm:text-xl">{post.summary}</p>}
              </header>

              {post.image && (
                <figure>
                  <div className="relative aspect-[16/9] bg-subtle">
                    <PostImage src={post.image} alt={post.imageAlt} priority sizes="(min-width: 1280px) 760px, (min-width: 1024px) 66vw, 100vw" />
                  </div>
                  {post.sampleSlug && <figcaption className="px-5 pt-3 text-xs text-faint sm:px-8">{post.imageAlt}</figcaption>}
                </figure>
              )}

              <div className="px-5 py-8 sm:px-8 sm:py-10">
                <div className="prose prose-lg max-w-[68ch] font-serif text-ink prose-headings:font-serif prose-headings:font-semibold prose-headings:tracking-tight prose-headings:text-ink prose-p:leading-[1.8] prose-p:text-ink/90 prose-a:text-accent prose-lead:text-ink">
                  {paragraphs ? (
                    paragraphs.map((p, i) => (
                      <p key={i} className="whitespace-pre-line">
                        {p}
                      </p>
                    ))
                  ) : (
                    <>
                      <p>{t('article.body.p1')}</p>
                      <h2>{t('article.body.h2')}</h2>
                      <p>{t('article.body.p2')}</p>
                      <p>{t('article.body.p3')}</p>
                    </>
                  )}
                </div>
                {post.sampleSlug && (
                  <div className="mt-8">
                    <DemoNotice>{t('article.demoNotice')}</DemoNotice>
                  </div>
                )}
              </div>

              <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-3 py-3 sm:px-5">
                <PostStats hasPoll={hasPoll} />
                <div className="px-2">
                  <ShareButtons url={url} title={post.title} size="sm" />
                </div>
              </footer>
            </article>

            <aside className="space-y-6 lg:col-start-2 lg:row-span-2 lg:row-start-1">
              <div className="space-y-6 lg:sticky lg:top-24">
                {hasPoll && (
                  <div id="stance" className="scroll-mt-28">
                    <StancePoll slug={post.slug} statement={post.statement!} />
                  </div>
                )}
                <div className="hidden lg:block">
                  <ConversationCard />
                </div>
                {related.length > 0 && (
                  <section aria-labelledby="related" className="hidden rounded-3xl border border-line bg-surface p-5 shadow-card lg:block">
                    <h2 id="related" className="text-sm font-bold">{t('article.related')}</h2>
                    <RelatedList posts={related} />
                  </section>
                )}
              </div>
            </aside>

            <div className="min-w-0 lg:col-start-1 lg:row-start-2">
              <Conversation question={post.question} />
            </div>
          </div>

          {related.length > 0 && (
            <section aria-labelledby="related-mobile" className="mt-12 lg:hidden">
              <h2 id="related-mobile" className="headline text-2xl">{t('article.related')}</h2>
              <RelatedList posts={related} />
            </section>
          )}
        </div>

        <MobileActionBar url={url} title={post.title} />
      </ConversationProvider>
    </main>
  );
}

function RelatedList({ posts }: { posts: Post[] }) {
  return (
    <ul className="mt-4 divide-y divide-line">
      {posts.map((p) => (
        <li key={p.id} className="group relative flex gap-3 py-3 first:pt-0 last:pb-0">
          <div className="relative size-16 shrink-0 overflow-hidden rounded-xl bg-subtle">
            <PostImage src={p.image} alt="" sizes="64px" className="transition-transform duration-500 group-hover:scale-105" />
          </div>
          <div className="min-w-0">
            <Link href={`/article/${p.slug}`} className="line-clamp-3 text-sm leading-snug font-semibold transition-colors after:absolute after:inset-0 group-hover:text-accent">
              {p.title}
            </Link>
            {p.categoryName && (
              <p className="mt-1 flex items-center gap-1.5 text-xs text-faint">
                <span aria-hidden className={`size-1.5 rounded-full ${p.dot}`} />
                {p.categoryName}
              </p>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}
