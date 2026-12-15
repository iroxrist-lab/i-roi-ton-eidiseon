import { clsx } from 'clsx';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, BadgeCheck, ChevronRight, Clock } from 'lucide-react';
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
    openGraph: {
      type: 'article',
      title: post.title,
      description,
      url: path,
      publishedTime: post.date,
      images,
    },
    twitter: {
      card: post.image ? 'summary_large_image' : 'summary',
      title: post.title,
      description,
      images: post.image ? [post.image] : undefined,
    },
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
  const paragraphs = post.content
    ? post.content
        .split(/\n{2,}/)
        .map((p) => p.trim())
        .filter(Boolean)
    : null;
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
    publisher: {
      '@type': 'Organization',
      name: site.name,
      logo: { '@type': 'ImageObject', url: absoluteUrl('/icons/icon-512.png') },
    },
  };

  const hasPoll = Boolean(post.statement);

  return (
    <main className="pb-24 lg:pb-0">
      <ReadingProgress />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c'),
        }}
      />

      <ConversationProvider slug={post.slug} seeds={seedComments(post, locale, site.name)} seedStance={seedStance(post)}>
        <div className="container-page max-w-6xl pt-6 pb-16 sm:pt-8">
          <nav aria-label={t('article.breadcrumb')} className="flex items-center gap-1.5 text-sm text-faint">
            <Link href="/" className="inline-flex items-center gap-1.5 font-medium transition-colors hover:text-ink">
              <ArrowLeft className="size-4" /> {t('article.backToFeed')}
            </Link>
            {post.categoryName && post.categorySlug && (
              <>
                <ChevronRight className="size-3.5" />
                <Link href={`/category/${post.categorySlug}`} className="transition-colors hover:text-ink">
                  {post.categoryName}
                </Link>
              </>
            )}
          </nav>

          {/* Phones: story, poll, conversation. Desktop: story and conversation on the left, a sticky column on the right. */}
          <div className="mt-8 grid gap-10 lg:grid-cols-[minmax(0,1fr)_19rem] lg:gap-x-14 xl:grid-cols-[minmax(0,1fr)_21rem] xl:gap-x-20">
            <article className="min-w-0 lg:col-start-1 lg:row-start-1">
              <header>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-xs font-semibold">
                  {post.categoryName && (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-accent-soft px-2.5 py-1 text-accent">
                      <span aria-hidden className={`size-1.5 rounded-full ${post.dot}`} />
                      {post.categoryName}
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1.5 text-faint">
                    <Clock className="size-3.5" />{' '}
                    {t('article.readingTime', {
                      minutes: minutesToRead(readingText),
                    })}
                  </span>
                </div>
                <h1 className="headline mt-5 text-[2.1rem] leading-[1.1] sm:text-5xl sm:leading-[1.06] xl:text-[3.4rem]">{post.title}</h1>
                {post.summary && <p className="mt-5 text-lg leading-relaxed text-muted sm:text-[1.3rem] sm:leading-relaxed">{post.summary}</p>}

                <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-y border-line py-4">
                  <div className="flex min-w-0 items-center gap-3">
                    <LogoMark className="size-10 shrink-0" />
                    <div className="min-w-0 text-sm leading-tight">
                      <p className="flex items-center gap-1 font-semibold">
                        <span className="truncate">{site.name}</span>
                        <BadgeCheck className="size-4 shrink-0 text-accent" aria-label={t('feed.verified')} />
                      </p>
                      <p className="mt-1 text-faint">
                        <time dateTime={post.date}>
                          {format.dateTime(new Date(post.date), {
                            dateStyle: 'long',
                            timeStyle: 'short',
                          })}
                        </time>
                      </p>
                    </div>
                  </div>
                  <ShareButtons url={url} title={post.title} size="sm" />
                </div>
              </header>

              {post.image && (
                <figure className="mt-8">
                  <div className="relative aspect-[16/9] overflow-hidden rounded-2xl bg-subtle">
                    <PostImage src={post.image} alt={post.imageAlt} priority sizes="(min-width: 1280px) 800px, (min-width: 1024px) 66vw, 100vw" />
                  </div>
                  <figcaption className="mt-3 text-xs leading-relaxed text-faint">{post.imageAlt}</figcaption>
                </figure>
              )}

              <div className="prose prose-lg mt-10 max-w-[68ch] font-serif text-ink sm:prose-xl prose-headings:font-serif prose-headings:font-semibold prose-headings:tracking-tight prose-headings:text-ink prose-p:leading-[1.75] prose-p:text-ink/90 prose-a:text-accent">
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
                <div className="mt-8 max-w-[68ch]">
                  <DemoNotice>{t('article.demoNotice')}</DemoNotice>
                </div>
              )}

              <footer className="mt-10 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-surface p-2 pl-3">
                <PostStats hasPoll={hasPoll} />
                <ShareButtons url={url} title={post.title} size="sm" />
              </footer>
            </article>

            <aside className={clsx('lg:col-start-2 lg:row-span-2 lg:row-start-1', !hasPoll && 'max-lg:hidden')}>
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
                  <section aria-labelledby="related" className="hidden lg:block">
                    <h2 id="related" className="eyebrow">
                      {t('article.related')}
                    </h2>
                    <RelatedList posts={related} />
                  </section>
                )}
              </div>
            </aside>

            <div className="min-w-0 border-t border-line pt-10 lg:col-start-1 lg:row-start-2">
              <Conversation question={post.question} />
            </div>
          </div>

          {related.length > 0 && (
            <section aria-labelledby="related-mobile" className="mt-14 border-t border-line pt-10 lg:hidden">
              <h2 id="related-mobile" className="eyebrow">
                {t('article.related')}
              </h2>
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
            <Link
              href={`/article/${p.slug}`}
              className="line-clamp-3 text-sm leading-snug font-semibold transition-colors after:absolute after:inset-0 group-hover:text-accent"
            >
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
