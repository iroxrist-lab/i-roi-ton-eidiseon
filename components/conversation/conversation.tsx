'use client';

import { useMemo, useState } from 'react';
import { clsx } from 'clsx';
import { BadgeCheck, Heart, MessageCircle, MessagesSquare, Reply, Trash2 } from 'lucide-react';
import { useFormatter, useNow, useTranslations } from 'next-intl';
import type { CommentView } from '@/lib/conversations';
import { addComment, removeComment, toggleLike, useConversationStore } from '@/lib/conversation-store';
import { Avatar } from '@/components/avatar';

const NAME = { min: 2, max: 40 };
const TEXT = { min: 2, max: 1000 };
type Sort = 'top' | 'new';

export function Conversation({ slug, question, seeds }: { slug: string; question: string; seeds: CommentView[] }) {
  const t = useTranslations('conversation');
  const store = useConversationStore();
  const [sort, setSort] = useState<Sort>('top');
  const [replyingTo, setReplyingTo] = useState<string | null>(null);

  const comments = useMemo(() => {
    const own: CommentView[] = (store.comments[slug] ?? []).map((c) => ({ ...c, newsroom: false, likes: 0, mine: true }));
    return [...seeds, ...own].map((c) => (store.liked[c.id] ? { ...c, likes: c.likes + 1 } : c));
  }, [seeds, store.comments, store.liked, slug]);

  const roots = useMemo(() => {
    const list = comments.filter((c) => !c.parentId);
    const byDate = (a: CommentView, b: CommentView) => b.createdAt.localeCompare(a.createdAt);
    return list.sort(sort === 'new' ? byDate : (a, b) => b.likes - a.likes || byDate(a, b));
  }, [comments, sort]);

  const repliesOf = (id: string) => comments.filter((c) => c.parentId === id).sort((a, b) => a.createdAt.localeCompare(b.createdAt));

  return (
    <section id="conversation" aria-labelledby="conversation-title" className="scroll-mt-28">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 id="conversation-title" className="headline flex items-center gap-3 text-2xl sm:text-[1.75rem]">
            <MessagesSquare className="size-6 text-accent" />
            {t('title')}
          </h2>
          <p className="mt-1 text-sm text-muted">{t('count', { count: comments.length })}</p>
        </div>
        <div role="group" aria-label={t('sortAria')} className="inline-flex rounded-full border border-line bg-surface p-1">
          {(['top', 'new'] as const).map((s) => (
            <button
              key={s}
              type="button"
              aria-pressed={sort === s}
              onClick={() => setSort(s)}
              className={clsx('h-8 cursor-pointer rounded-full px-3.5 text-sm font-medium transition-colors', sort === s ? 'bg-ink text-canvas' : 'text-muted hover:text-ink')}
            >
              {s === 'top' ? t('sortTop') : t('sortNew')}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-6 rounded-2xl border border-accent/20 bg-accent-soft p-5">
        <p className="flex items-center gap-2 text-xs font-bold tracking-[0.12em] text-accent uppercase">
          <MessageCircle className="size-4" /> {t('question')}
        </p>
        <p className="headline mt-2 text-lg leading-snug sm:text-xl">{question}</p>
      </div>

      <div className="mt-4">
        <Composer slug={slug} parentId={null} onPosted={() => setSort('new')} />
      </div>

      {roots.length === 0 ? (
        <p className="mt-8 rounded-2xl border border-dashed border-line px-6 py-10 text-center text-sm text-muted">{t('empty')}</p>
      ) : (
        <ul className="mt-8 space-y-6">
          {roots.map((c) => (
            <li key={c.id}>
              <CommentItem slug={slug} comment={c} liked={!!store.liked[c.id]} onReply={() => setReplyingTo(c.id)} />
              <div className="mt-4 ml-[1.375rem] space-y-4 border-l-2 border-line pl-5 empty:hidden">
                {repliesOf(c.id).map((r) => (
                  <CommentItem key={r.id} slug={slug} comment={r} liked={!!store.liked[r.id]} small onReply={() => setReplyingTo(c.id)} />
                ))}
                {replyingTo === c.id && (
                  <Composer
                    slug={slug}
                    parentId={c.id}
                    replyName={c.author}
                    autoFocus
                    onPosted={() => setReplyingTo(null)}
                    onCancel={() => setReplyingTo(null)}
                  />
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function CommentItem({ slug, comment: c, liked, small, onReply }: { slug: string; comment: CommentView; liked: boolean; small?: boolean; onReply: () => void }) {
  const t = useTranslations('conversation');
  const format = useFormatter();
  const now = useNow({ updateInterval: 60_000 });
  const date = new Date(c.createdAt);
  const shown = date > now ? now : date;

  return (
    <article className="flex gap-3" aria-label={c.author}>
      <Avatar name={c.author} newsroom={c.newsroom} className={small ? 'size-8' : 'size-10'} />
      <div className="min-w-0 flex-1">
        <div className={clsx('rounded-2xl px-4 py-3', c.newsroom ? 'border border-accent/25 bg-accent-soft' : 'bg-surface ring-1 ring-line')}>
          <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm">
            <span className="font-semibold">{c.author}</span>
            {c.newsroom && (
              <span className="inline-flex items-center gap-1 rounded-full bg-accent px-2 py-0.5 text-[0.65rem] font-bold tracking-wide text-white uppercase">
                <BadgeCheck className="size-3" /> {t('newsroom')}
              </span>
            )}
            {c.mine && <span className="rounded-full bg-subtle px-2 py-0.5 text-[0.65rem] font-bold tracking-wide text-muted uppercase">{t('you')}</span>}
            <time dateTime={c.createdAt} suppressHydrationWarning className="text-xs text-faint">
              · {format.relativeTime(shown, now)}
            </time>
          </p>
          <p className="mt-1 text-[0.95rem] leading-relaxed break-words whitespace-pre-line text-ink/90">{c.text}</p>
        </div>

        <div className="mt-1.5 flex items-center gap-1 text-xs font-semibold text-muted">
          <button
            type="button"
            aria-pressed={liked}
            aria-label={t('like')}
            onClick={() => toggleLike(c.id)}
            className={clsx('inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full px-2.5 transition-colors hover:bg-subtle', liked ? 'text-accent' : 'hover:text-ink')}
          >
            <Heart className={clsx('size-4 transition-transform', liked && 'scale-110 fill-current')} />
            <span className="tabular-nums">{c.likes}</span>
          </button>
          <button type="button" onClick={onReply} className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full px-2.5 transition-colors hover:bg-subtle hover:text-ink">
            <Reply className="size-4" /> {t('reply')}
          </button>
          {c.mine && (
            <button
              type="button"
              onClick={() => confirm(t('confirmDelete')) && removeComment(slug, c.id)}
              className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full px-2.5 transition-colors hover:bg-subtle hover:text-accent"
            >
              <Trash2 className="size-4" /> {t('delete')}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

function Composer({
  slug,
  parentId,
  replyName,
  autoFocus,
  onPosted,
  onCancel,
}: {
  slug: string;
  parentId: string | null;
  replyName?: string;
  autoFocus?: boolean;
  onPosted?: () => void;
  onCancel?: () => void;
}) {
  const t = useTranslations('conversation');
  const storedName = useConversationStore().name;
  const [nameDraft, setNameDraft] = useState<string | null>(null);
  const [text, setText] = useState(replyName ? `@${replyName} ` : '');
  const [error, setError] = useState<string | null>(null);
  const name = nameDraft ?? storedName;
  const isReply = parentId !== null;

  function submit() {
    const author = name.trim().replace(/\s+/g, ' ');
    const body = text.trim();
    if (author.length < NAME.min || author.length > NAME.max) return setError(t('errorName'));
    if (body.length < TEXT.min || body.length > TEXT.max) return setError(t('errorText'));
    addComment(slug, { parentId, author, text: body });
    setText('');
    setError(null);
    onPosted?.();
  }

  const field = 'w-full rounded-xl border border-line bg-canvas px-3.5 text-[0.95rem] outline-none transition placeholder:text-faint focus:border-accent focus:ring-4 focus:ring-accent/15';

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      className={clsx('rounded-2xl border border-line bg-surface', isReply ? 'p-3' : 'p-4 shadow-card sm:p-5')}
    >
      <div className="flex gap-3">
        <Avatar name={name.trim() || '?'} className={isReply ? 'size-8' : 'size-10'} />
        <div className="min-w-0 flex-1 space-y-2.5">
          <input
            value={name}
            onChange={(e) => setNameDraft(e.target.value)}
            maxLength={NAME.max}
            autoComplete="nickname"
            aria-label={t('name')}
            placeholder={t('namePlaceholder')}
            className={clsx(field, 'h-10')}
          />
          <textarea
            value={text}
            autoFocus={autoFocus}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
                e.preventDefault();
                submit();
              }
            }}
            maxLength={TEXT.max}
            rows={isReply ? 2 : 3}
            aria-label={isReply ? t('replyPlaceholder') : t('placeholder')}
            placeholder={isReply ? t('replyPlaceholder') : t('placeholder')}
            className={clsx(field, 'block resize-y py-2.5 leading-relaxed')}
          />
          {error && (
            <p role="alert" className="text-sm font-medium text-accent">
              {error}
            </p>
          )}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-faint">{isReply ? t('shortcut') : t('guidelines')}</p>
            <div className="flex items-center gap-2">
              {onCancel && (
                <button type="button" onClick={onCancel} className="btn h-9 px-4 text-muted hover:bg-subtle hover:text-ink">
                  {t('cancel')}
                </button>
              )}
              <button type="submit" disabled={!text.trim()} className="btn-primary h-9 px-4 disabled:pointer-events-none disabled:opacity-40">
                {isReply ? t('submitReply') : t('submit')}
              </button>
            </div>
          </div>
        </div>
      </div>
      {!isReply && <p className="mt-3 border-t border-line pt-3 text-xs text-faint">{t('localNotice')}</p>}
    </form>
  );
}
