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
