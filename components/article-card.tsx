import Link from 'next/link';
import { clsx } from 'clsx';
import { useFormatter } from 'next-intl';
import type { Post } from '@/lib/posts';
import { PostImage } from './post-image';

export function ArticleMeta({ post, className }: { post: Post; className?: string }) {
  const format = useFormatter();
  return (
    <div className={clsx('flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs', className)}>
      {post.categoryName && (
        <span className="inline-flex items-center gap-1.5 font-semibold text-ink">
          <span aria-hidden className="size-1.5 rounded-full" style={{ backgroundColor: post.color }} />
          {post.categoryName}
        </span>
      )}
      <time dateTime={post.date} className="text-faint">
        {format.dateTime(new Date(post.date), { dateStyle: 'long' })}
      </time>
    </div>
  );
}

/** Row card: text beside a thumbnail. `size="lg"` adds the summary and a bigger image. */
export function ArticleRow({ post: a, size = 'md', className }: { post: Post; size?: 'md' | 'lg'; className?: string }) {
  const lg = size === 'lg';
  return (
    <article className={clsx('group relative grid items-start gap-4', lg ? 'grid-cols-[1fr_7rem] sm:grid-cols-[15rem_1fr] sm:gap-6' : 'grid-cols-[1fr_6.5rem] sm:grid-cols-[10rem_1fr]', className)}>
      <div className={clsx('relative order-last overflow-hidden rounded-xl bg-subtle sm:order-first', lg ? 'aspect-square sm:aspect-[16/10]' : 'aspect-square sm:aspect-[4/3]')}>
        <PostImage
          src={a.image}
          alt={a.imageAlt}
          sizes={lg ? '(min-width: 640px) 240px, 112px' : '(min-width: 640px) 160px, 104px'}
          className="transition-transform duration-500 ease-out group-hover:scale-105"
        />
      </div>
      <div className="min-w-0">
        <ArticleMeta post={a} />
        <h3 className={clsx('headline mt-2 leading-snug', lg ? 'text-lg sm:text-2xl' : 'text-base sm:text-lg')}>
          <Link href={`/article/${a.slug}`} className="transition-colors after:absolute after:inset-0 group-hover:text-accent">
            {a.title}
          </Link>
        </h3>
        {lg && a.summary && <p className="mt-2 hidden text-[0.95rem] leading-relaxed text-muted sm:line-clamp-2">{a.summary}</p>}
      </div>
    </article>
  );
}
