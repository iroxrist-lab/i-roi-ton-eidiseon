import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { articles, categorySlugs } from '@/lib/articles';
import { categoryDot } from '@/lib/category-style';
import { ArticleRow, OverlayCard, RankedList } from '@/components/article-card';
import { SectionHeading } from '@/components/section-heading';
import { BreakingTicker } from '@/components/breaking-ticker';
import { DemoNotice } from '@/components/demo-notice';
import { LogoMark } from '@/components/logo';

export default function Home() {
  const t = useTranslations();
  const [lead, second, third] = articles;
  const latest = articles.slice(1);
  const mostRead = [...articles].reverse().slice(0, 5);

  return (
    <>
      <BreakingTicker />
      <main className="container-page pt-6 sm:pt-8">
        {/* Hero */}
        <section className="grid gap-4 lg:grid-cols-3 lg:grid-rows-2 lg:gap-5">
          <OverlayCard article={lead} size="lg" priority className="min-h-[26rem] sm:min-h-[30rem] lg:col-span-2 lg:row-span-2 lg:min-h-[36rem]" />
          <OverlayCard article={second} priority className="min-h-64" />
          <OverlayCard article={third} className="min-h-64" />
        </section>

        {/* Latest + sidebar */}
        <div className="mt-16 grid gap-12 lg:mt-20 lg:grid-cols-12">
          <section className="lg:col-span-8" aria-labelledby="latest">
            <div id="latest">
              <SectionHeading title={t('home.latest')} href="/search" linkLabel={t('common.viewAll')} />
            </div>
            <div className="divide-y divide-line">
              {latest.map((a) => (
                <ArticleRow key={a.id} article={a} size="lg" className="py-6 first:pt-0" />
              ))}
            </div>
          </section>

          <aside className="space-y-6 lg:sticky lg:top-24 lg:col-span-4 lg:self-start">
            <div className="rounded-2xl border border-line bg-surface p-6 shadow-card">
              <h2 className="eyebrow mb-5">{t('home.mostRead')}</h2>
              <RankedList items={mostRead} />
            </div>

            <div className="relative isolate overflow-hidden rounded-2xl bg-accent p-6 text-white">
              <LogoMark className="absolute -right-6 -bottom-6 -z-10 size-36 opacity-20 [&_rect]:fill-transparent" />
              <p className="text-xs font-semibold tracking-[0.14em] text-white/70 uppercase">{t('home.ctaEyebrow')}</p>
              <h2 className="headline mt-2 text-2xl">{t('home.ctaTitle')}</h2>
              <p className="mt-2 text-sm text-white/80">{t('home.ctaText')}</p>
              <Link href="/about" className="btn mt-5 bg-white text-ink hover:bg-white/90">
                {t('home.ctaButton')} <ArrowRight className="size-4" />
              </Link>
            </div>
          </aside>
        </div>

        {/* Sections */}
        <section className="mt-20" aria-labelledby="sections">
          <div id="sections">
            <SectionHeading title={t('home.sections')} description={t('home.sectionsText')} />
          </div>
          <ul className="grid grid-cols-2 gap-4 lg:grid-cols-3">
            {categorySlugs.map((slug) => {
              const inCategory = articles.filter((a) => a.categorySlug === slug);
              const cover = inCategory[0];
              return (
                <li key={slug}>
                  <Link href={`/category/${slug}`} className="group relative isolate flex aspect-[16/10] flex-col justify-end overflow-hidden rounded-2xl bg-[#121216] p-4 sm:p-6">
                    {cover && (
                      <Image
                        src={cover.image}
                        alt=""
                        fill
                        sizes="(min-width: 1024px) 400px, 50vw"
                        className="-z-10 object-cover opacity-70 transition duration-700 group-hover:scale-105 group-hover:opacity-50"
                      />
                    )}
                    <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-black/80 to-black/10" />
                    <ArrowUpRight className="absolute top-4 right-4 size-5 text-white/70 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-white" />
                    <span className="flex items-center gap-2 text-white">
                      <span aria-hidden className={`size-2 rounded-full ${categoryDot[slug]}`} />
                      <span className="headline text-lg sm:text-2xl">{t(`categories.${slug}`)}</span>
                    </span>
                    <span className="mt-1 text-xs text-white/70 sm:text-sm">{t('home.articlesCount', { count: inCategory.length })}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>

        <div className="mt-12">
          <DemoNotice>{t('home.demoNotice')}</DemoNotice>
        </div>
      </main>
    </>
  );
}
