import type { Metadata } from 'next';
import Link from 'next/link';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import { ChevronRight } from 'lucide-react';
import { getFormatter, getLocale, getTranslations } from 'next-intl/server';
import { articles, getArticle, getRelated } from '@/lib/articles';
import { conversations, seedComments } from '@/lib/conversations';
import { categoryDot } from '@/lib/category-style';
import { absoluteUrl, site } from '@/lib/site';
import { ArticleRow } from '@/components/article-card';
import { StancePoll } from '@/components/conversation/stance-poll';
import { Conversation } from '@/components/conversation/conversation';
import { SectionHeading } from '@/components/section-heading';
import { DemoNotice } from '@/components/demo-notice';
import { ReadingProgress } from '@/components/reading-progress';
import { ShareButtons } from '@/components/share-buttons';
import { LogoMark } from '@/components/logo';

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return articles.map((a) => ({ slug: a.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const article = getArticle((await params).slug);
  if (!article) return {};
  const t = await getTranslations('articles');
  const title = t(`${article.slug}.title`);
  const description = t(`${article.slug}.summary`);
  const path = `/article/${article.slug}`;
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { type: 'article', title, description, url: path, publishedTime: article.date, images: [{ url: article.image, alt: t(`${article.slug}.imageAlt`) }] },
    twitter: { card: 'summary_large_image', title, description, images: [article.image] },
  };
}

export default async function ArticlePage({ params }: Props) {
  const { slug } = await params;
  const article = getArticle(slug);
  if (!article) notFound();

  const [t, format, locale] = await Promise.all([getTranslations(), getFormatter(), getLocale()]);
  const author = t('article.author');
  const title = t(`articles.${article.slug}.title`);
  const summary = t(`articles.${article.slug}.summary`);
  const imageAlt = t(`articles.${article.slug}.imageAlt`);
  const url = absoluteUrl(`/article/${article.slug}`);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'NewsArticle',
    headline: title,
    description: summary,
    image: [article.image],
    datePublished: article.date,
    dateModified: article.date,
    inLanguage: locale,
    mainEntityOfPage: url,
    author: [{ '@type': 'Organization', name: author }],
    commentCount: conversations[article.slug].comments.length,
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
            <ChevronRight className="size-3.5" />
            <Link href={`/category/${article.categorySlug}`} className="transition-colors hover:text-ink">{t(`categories.${article.categorySlug}`)}</Link>
          </nav>
          <span className="mt-8 inline-flex items-center gap-2 rounded-full bg-accent-soft px-3 py-1 text-xs font-semibold text-accent">
            <span aria-hidden className={`size-1.5 rounded-full ${categoryDot[article.labelKey]}`} />
            {t(`categories.${article.labelKey}`)}
          </span>
          <h1 className="headline mt-4 text-4xl leading-[1.08] sm:text-5xl lg:text-[3.5rem]">{title}</h1>
          <p className="mt-6 text-xl leading-relaxed text-muted sm:text-[1.35rem]">{summary}</p>

          <div className="mt-8 flex flex-col gap-5 border-y border-line py-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <LogoMark className="size-11" />
              <div className="text-sm">
                <p className="font-semibold">{author}</p>
                <p className="text-faint">
                  <time dateTime={article.date}>{format.dateTime(new Date(article.date), { dateStyle: 'long' })}</time> · {t('article.readingTime', { minutes: 3 })}
                </p>
              </div>
            </div>
            <ShareButtons url={url} title={title} />
          </div>
        </header>

        <figure className="container-page mt-10 max-w-6xl">
          <div className="relative aspect-[16/9] overflow-hidden rounded-2xl bg-subtle sm:rounded-3xl">
            <Image src={article.image} alt={imageAlt} fill priority sizes="(min-width: 1280px) 1200px, 100vw" className="object-cover" />
          </div>
          <figcaption className="mx-auto mt-3 max-w-4xl text-sm text-faint">{imageAlt}</figcaption>
        </figure>

        <div className="container-page mt-12 max-w-3xl">
          <div className="prose prose-lg max-w-none font-serif text-ink sm:prose-xl prose-headings:font-serif prose-headings:font-semibold prose-headings:tracking-tight prose-headings:text-ink prose-p:text-ink/90 prose-a:text-accent prose-lead:text-ink">
            <p className="lead font-semibold">{summary}</p>
            <p>{t('article.body.p1')}</p>
            <h2>{t('article.body.h2')}</h2>
            <p>{t('article.body.p2')}</p>
            <p>{t('article.body.p3')}</p>
          </div>

          <div className="mt-12 flex flex-col gap-4 rounded-2xl border border-line bg-surface p-6 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm font-semibold">{t('article.share')}</p>
            <ShareButtons url={url} title={title} />
          </div>
          <div className="mt-6">
            <DemoNotice>{t('article.demoNotice')}</DemoNotice>
          </div>
        </div>
      </article>

      <div className="container-page mt-16 max-w-3xl space-y-16">
        <div id="stance" className="scroll-mt-28">
          <StancePoll slug={article.slug} statement={t(`articles.${article.slug}.statement`)} seed={conversations[article.slug].stance} />
        </div>
        <Conversation slug={article.slug} question={t(`articles.${article.slug}.question`)} seeds={seedComments(article, locale, site.name)} />
      </div>

      <section className="container-page mt-24 max-w-3xl">
        <SectionHeading title={t('article.related')} href="/" linkLabel={t('article.backToFeed')} />
        <div className="divide-y divide-line">
          {getRelated(article).map((a) => (
            <ArticleRow key={a.id} article={a} className="py-5 first:pt-0" />
          ))}
        </div>
      </section>
    </main>
  );
}
