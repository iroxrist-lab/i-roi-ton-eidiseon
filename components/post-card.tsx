import Link from 'next/link';
import { clsx } from 'clsx';
import { ArrowUpRight, BadgeCheck, MessageCircle, Vote } from 'lucide-react';
import { useFormatter, useLocale, useTranslations } from 'next-intl';
import type { Post } from '@/lib/posts';
import { seedCount, topComment } from '@/lib/conversations';
import { site } from '@/lib/site';
import { Avatar } from './avatar';
import { LogoMark } from './logo';
import { CommentCount } from './conversation/comment-count';
import { PostImage } from './post-image';

/** A news item presented as a social post: newsroom header, story, open question, top comment, actions. */
export function PostCard({ post: a, priority, className }: { post: Post; priority?: boolean; className?: string }) {
  const t = useTranslations();
  const format = useFormatter();
  const locale = useLocale();
  const href = `/article/${a.slug}`;
  const top = topComment(a, locale, site.name);

  return (
    <article className={clsx('rounded-3xl border border-line bg-surface p-4 shadow-card sm:p-6', className)}>
      <header className="flex items-center gap-3">
        <LogoMark className="size-11 shrink-0" />
        <div className="min-w-0 flex-1 text-sm leading-tight">
          <p className="flex items-center gap-1 font-semibold">
            <span className="truncate">{site.name}</span>
            <BadgeCheck className="size-4 shrink-0 text-accent" aria-label={t('feed.verified')} />
          </p>
          <p className="mt-0.5 truncate text-faint">
            {t('feed.handle')} · <time dateTime={a.date}>{format.dateTime(new Date(a.date), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</time>
          </p>
        </div>
        {a.categoryName &&
          (a.categorySlug ? (
            <Link
              href={`/category/${a.categorySlug}`}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-line px-3 py-1 text-xs font-semibold text-muted transition-colors hover:border-ink hover:text-ink"
            >
              <span aria-hidden className={clsx('size-1.5 rounded-full', a.dot)} />
              {a.categoryName}
            </Link>
          ) : (
            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-line px-3 py-1 text-xs font-semibold text-muted">
              <span aria-hidden className={clsx('size-1.5 rounded-full', a.dot)} />
              {a.categoryName}
            </span>
          ))}
      </header>

      <h2 className="headline mt-4 text-[1.4rem] leading-snug sm:text-2xl">
        <Link href={href} className="transition-colors hover:text-accent">
          {a.title}
        </Link>
      </h2>
      {a.summary && <p className="mt-2 leading-relaxed text-muted">{a.summary}</p>}

      {a.image && (
        <Link href={href} tabIndex={-1} aria-hidden className="group relative mt-4 block aspect-[16/9] overflow-hidden rounded-2xl bg-subtle">
          <PostImage src={a.image} alt="" priority={priority} sizes="(min-width: 1024px) 640px, 100vw" className="transition-transform duration-500 ease-out group-hover:scale-[1.03]" />
        </Link>
      )}

      <Link href={`${href}#conversation`} className="group mt-4 block rounded-2xl bg-accent-soft p-4 transition-colors hover:bg-accent/15">
        <p className="flex items-center gap-1.5 text-[0.7rem] font-bold tracking-[0.12em] text-accent uppercase">
          <MessageCircle className="size-3.5" /> {t('conversation.question')}
        </p>
        <p className="mt-1.5 font-semibold leading-snug">{a.question}</p>
      </Link>

      {top && (
        <div className="mt-4 flex gap-3">
          <Avatar name={top.author} newsroom={top.newsroom} className="size-8" />
          <div className="min-w-0 text-sm">
            <p className="text-xs text-faint">
              <span className="font-semibold text-ink">{top.author}</span> · {t('feed.topComment')}
            </p>
            <p className="mt-0.5 line-clamp-2 leading-relaxed text-ink/85">{top.text}</p>
          </div>
        </div>
      )}

      <footer className="mt-4 flex items-center gap-1 border-t border-line pt-3 text-sm font-semibold text-muted">
        <Link href={`${href}#conversation`} className="inline-flex h-9 items-center gap-2 rounded-full px-2.5 whitespace-nowrap sm:px-3 transition-colors hover:bg-subtle hover:text-ink">
          <MessageCircle className="size-4" />
          <CommentCount slug={a.slug} seed={seedCount(a)} />
        </Link>
        {a.statement && (
          <Link href={`${href}#stance`} className="inline-flex h-9 items-center gap-2 rounded-full px-2.5 whitespace-nowrap transition-colors hover:bg-subtle hover:text-ink sm:px-3">
            <Vote className="size-4" /> {t('feed.takeStance')}
          </Link>
        )}
        <Link href={href} className="ml-auto inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3 text-ink transition-colors hover:bg-subtle hover:text-accent" aria-label={t('feed.readPost')}>
          <span className="hidden sm:inline">{t('feed.readPost')}</span> <ArrowUpRight className="size-4" />
        </Link>
      </footer>
    </article>
  );
}
