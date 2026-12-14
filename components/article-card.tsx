import Link from 'next/link';
import Image from 'next/image';
import { clsx } from 'clsx';
import { useFormatter, useTranslations } from 'next-intl';
import type { Article } from '@/lib/articles';
import { categoryDot } from '@/lib/category-style';

export function ArticleMeta({ article, className, tone = 'default' }: { article: Article; className?: string; tone?: 'default' | 'light' }) {
  const t = useTranslations('categories');
  const format = useFormatter();
  return (
    <div className={clsx('flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs', className)}>
      <span className={clsx('inline-flex items-center gap-1.5 font-semibold', tone === 'light' ? 'text-white' : 'text-ink')}>
        <span aria-hidden className={clsx('size-1.5 rounded-full', categoryDot[article.labelKey])} />
        {t(article.labelKey)}
      </span>
      <time dateTime={article.date} className={tone === 'light' ? 'text-white/70' : 'text-faint'}>
        {format.dateTime(new Date(article.date), { dateStyle: 'long' })}
      </time>
    </div>
  );
}

type CardProps = { article: Article; priority?: boolean; className?: string };

/** Vertical card: image on top. */
export function ArticleCard({ article: a, priority, className }: CardProps) {
  const t = useTranslations('articles');
  return (
    <article className={clsx('group relative flex flex-col', className)}>
      <div className="relative aspect-[16/10] overflow-hidden rounded-xl bg-subtle">
        <Image
          src={a.image}
          alt={t(`${a.slug}.imageAlt`)}
          fill
          priority={priority}
          sizes="(min-width: 1024px) 400px, (min-width: 640px) 50vw, 100vw"
          className="object-cover transition-transform duration-500 ease-out group-hover:scale-105"
        />
      </div>
      <ArticleMeta article={a} className="mt-4" />
      <h3 className="headline mt-2 text-xl leading-snug">
        <Link href={`/article/${a.slug}`} className="transition-colors after:absolute after:inset-0 group-hover:text-accent">
          {t(`${a.slug}.title`)}
        </Link>
      </h3>
      <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-muted">{t(`${a.slug}.summary`)}</p>
    </article>
  );
}

/** Row card: text beside a thumbnail. `size="lg"` adds the summary and a bigger image. */
export function ArticleRow({ article: a, size = 'md', className }: CardProps & { size?: 'md' | 'lg' }) {
  const t = useTranslations('articles');
  const lg = size === 'lg';
  return (
    <article className={clsx('group relative grid items-start gap-4', lg ? 'grid-cols-[1fr_7rem] sm:grid-cols-[15rem_1fr] sm:gap-6' : 'grid-cols-[1fr_6.5rem] sm:grid-cols-[10rem_1fr]', className)}>
      <div className={clsx('relative order-last overflow-hidden rounded-xl bg-subtle sm:order-first', lg ? 'aspect-square sm:aspect-[16/10]' : 'aspect-square sm:aspect-[4/3]')}>
        <Image
          src={a.image}
          alt={t(`${a.slug}.imageAlt`)}
          fill
          sizes={lg ? '(min-width: 640px) 240px, 112px' : '(min-width: 640px) 160px, 104px'}
          className="object-cover transition-transform duration-500 ease-out group-hover:scale-105"
        />
      </div>
      <div className="min-w-0">
        <ArticleMeta article={a} />
        <h3 className={clsx('headline mt-2 leading-snug', lg ? 'text-lg sm:text-2xl' : 'text-base sm:text-lg')}>
          <Link href={`/article/${a.slug}`} className="transition-colors after:absolute after:inset-0 group-hover:text-accent">
            {t(`${a.slug}.title`)}
          </Link>
        </h3>
        {lg && <p className="mt-2 hidden text-[0.95rem] leading-relaxed text-muted sm:line-clamp-2">{t(`${a.slug}.summary`)}</p>}
      </div>
    </article>
  );
}

/** Image card with the headline over a gradient. */
export function OverlayCard({ article: a, priority, className, size = 'md', sizes }: CardProps & { size?: 'md' | 'lg'; sizes?: string }) {
  const t = useTranslations('articles');
  const lg = size === 'lg';
  return (
    <article className={clsx('group relative isolate flex flex-col justify-end overflow-hidden rounded-2xl bg-[#121216]', className)}>
      <Image
        src={a.image}
        alt={t(`${a.slug}.imageAlt`)}
        fill
        priority={priority}
        sizes={sizes ?? (lg ? '(min-width: 1024px) 860px, 100vw' : '(min-width: 1024px) 420px, (min-width: 640px) 50vw, 100vw')}
        className="-z-10 object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
      />
      <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-black/90 via-black/40 to-black/0" />
      <div className={clsx(lg ? 'p-6 sm:p-10' : 'p-5 sm:p-6')}>
        <ArticleMeta article={a} tone="light" />
        <h2 className={clsx('headline mt-3 text-white', lg ? 'max-w-3xl text-3xl leading-[1.08] sm:text-4xl lg:text-[2.75rem]' : 'text-xl leading-snug')}>
          <Link href={`/article/${a.slug}`} className="after:absolute after:inset-0 hover:underline hover:decoration-2 hover:underline-offset-4">
            {t(`${a.slug}.title`)}
          </Link>
        </h2>
        {lg && <p className="mt-4 hidden max-w-2xl text-lg leading-relaxed text-white/80 sm:block">{t(`${a.slug}.summary`)}</p>}
      </div>
    </article>
  );
}

/** Numbered headline list ("Most read"). */
export function RankedList({ items }: { items: Article[] }) {
  const t = useTranslations('articles');
  return (
    <ol className="divide-y divide-line">
      {items.map((a, i) => (
        <li key={a.id} className="group relative flex gap-4 py-4 first:pt-0 last:pb-0">
          <span className="w-6 shrink-0 font-serif text-3xl leading-none font-bold text-accent/30 transition-colors group-hover:text-accent">{i + 1}</span>
          <div className="min-w-0">
            <h3 className="headline text-[1.05rem] leading-snug">
              <Link href={`/article/${a.slug}`} className="transition-colors after:absolute after:inset-0 group-hover:text-accent">
                {t(`${a.slug}.title`)}
              </Link>
            </h3>
            <ArticleMeta article={a} className="mt-2" />
          </div>
        </li>
      ))}
    </ol>
  );
}
