import Link from 'next/link';
import { clsx } from 'clsx';
import { ArrowRight, BadgeCheck, MessageCircle, Vote } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { Post } from '@/lib/posts';
import { site } from '@/lib/site';
import { LogoMark } from './logo';
import { CommentCount } from './conversation/comment-count';
import { PostImage } from './post-image';
import { TimeAgo } from './time-ago';

/** A news item presented as a social post: newsroom header, story, image, actions. */
export function PostCard({ post: a, priority, className }: { post: Post; priority?: boolean; className?: string }) {
  const t = useTranslations();
  const href = `/article/${a.slug}`;

  return (
    <article
      className={clsx(
        'group/card relative rounded-3xl border border-line bg-surface p-4 shadow-card transition-[border-color,box-shadow] duration-300 hover:border-faint/50 hover:shadow-lg max-sm:rounded-2xl sm:p-6',
        className,
      )}
    >
      <header className="flex items-center gap-3">
        <LogoMark className="size-9 shrink-0 sm:size-11" />
        <div className="min-w-0 flex-1 text-sm leading-tight">
          <p className="flex items-center gap-1 font-semibold">
            <span className="truncate">{site.name}</span>
            <BadgeCheck className="size-4 shrink-0 text-accent" aria-label={t('feed.verified')} />
          </p>
          <p className="mt-0.5 truncate text-faint">
            {site.tiktok.handle} · <TimeAgo date={a.date} />
          </p>
        </div>
        {a.categoryName &&
          (a.categorySlug ? (
            <Link
              href={`/category/${a.categorySlug}`}
              className="relative z-10 inline-flex max-w-[45%] min-w-0 shrink-0 items-center gap-1.5 truncate rounded-full border border-line px-3 py-1 text-xs font-semibold text-muted transition-colors hover:border-ink hover:text-ink"
            >
              <span aria-hidden className="size-1.5 rounded-full" style={{ backgroundColor: a.color }} />
              {a.categoryName}
            </Link>
          ) : (
            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-line px-3 py-1 text-xs font-semibold text-muted">
              <span aria-hidden className="size-1.5 rounded-full" style={{ backgroundColor: a.color }} />
              {a.categoryName}
            </span>
          ))}
      </header>

      {/* The title's link covers the whole card, so a tap anywhere on it opens the article. */}
      <h2 className="headline mt-3 text-[1.08rem] leading-snug sm:mt-4 sm:text-xl">
        <Link href={href} className="transition-colors group-hover/card:text-accent after:absolute after:inset-0 after:rounded-2xl sm:after:rounded-3xl">
          {a.title}
        </Link>
      </h2>
      {/* The full summary is on the article page; the feed shows a few lines so more news fits. */}
      {a.summary && <p className="mt-2 line-clamp-3 leading-relaxed text-muted">{a.summary}</p>}

      {a.image && (
        <div className="relative mt-3 aspect-[16/9] overflow-hidden rounded-xl bg-subtle sm:mt-4 sm:rounded-2xl">
          <PostImage src={a.image} alt="" priority={priority} sizes="(min-width: 1024px) 640px, 100vw" className="transition-transform duration-500 ease-out group-hover/card:scale-[1.03]" />
        </div>
      )}

      <footer className="mt-3 flex min-w-0 items-center gap-1 border-t sm:mt-4 border-line pt-3 text-sm font-semibold text-muted">
        <Link href={`${href}#conversation`} className="relative z-10 inline-flex h-9 min-w-0 items-center gap-2 rounded-full px-2.5 sm:px-3 transition-colors hover:bg-subtle hover:text-ink">
          <MessageCircle className="size-4 shrink-0" />
          <span className="truncate">
            <CommentCount slug={a.slug} count={a.commentCount} />
          </span>
        </Link>
        {a.statement && (
          <Link href={`${href}#stance`} className="relative z-10 inline-flex h-9 shrink-0 items-center gap-2 rounded-full px-2.5 whitespace-nowrap transition-colors hover:bg-subtle hover:text-ink sm:px-3">
            <Vote className="size-4" /> <span className="@max-md:sr-only">{t('feed.takeStance')}</span>
          </Link>
        )}
        {/* A clear "read" button; the card around it opens the article too. */}
        <span aria-hidden className="ml-auto inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-accent-soft px-3.5 sm:px-4 text-accent-strong transition-colors group-hover/card:bg-accent group-hover/card:text-white dark:text-accent dark:group-hover/card:text-white">
          {t('feed.readPost')} <ArrowRight className="size-4 transition-transform group-hover/card:translate-x-0.5" />
        </span>
      </footer>
    </article>
  );
}
