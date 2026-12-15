'use client';

import { useMemo, useState } from 'react';
import { clsx } from 'clsx';
import { BadgeCheck, Heart, Loader2, MessageCircle, MessagesSquare, Reply, Trash2 } from 'lucide-react';
import { useFormatter, useNow, useTranslations } from 'next-intl';
import { useConversation, type Item } from './provider';
import { Avatar } from '@/components/avatar';

const NAME = { min: 2, max: 40 };
const TEXT = { min: 2, max: 1000 };
type Sort = 'top' | 'new';

/** The comments under a post. Data and actions come from <ConversationProvider>. */
export function Conversation({ question }: { question: string }) {
  const t = useTranslations('conversation');
  const { comments, status, mode } = useConversation();
  const [sort, setSort] = useState<Sort>('top');
  const [replyingTo, setReplyingTo] = useState<string | null>(null);

  const roots = useMemo(() => {
    const list = comments.filter((c) => !c.parentId);
    const byDate = (a: Item, b: Item) => b.createdAt.localeCompare(a.createdAt);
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

      {status === 'unavailable' ? (
        <p className="mt-4 rounded-2xl border border-dashed border-line px-6 py-8 text-center text-sm text-muted">{t('unavailable')}</p>
      ) : (
        <div className="mt-4">
          <Composer parentId={null} onPosted={() => setSort('new')} />
        </div>
      )}

      {status === 'loading' ? (
        <div className="mt-8 grid place-items-center py-10 text-muted" role="status">
          <Loader2 className="size-5 animate-spin" />
          <span className="sr-only">{t('loading')}</span>
        </div>
      ) : roots.length === 0 ? (
        status === 'ready' && <p className="mt-8 rounded-2xl border border-dashed border-line px-6 py-10 text-center text-sm text-muted">{t('empty')}</p>
      ) : (
        <ul className="mt-8 space-y-6">
          {roots.map((c) => (
            <li key={c.id}>
              <CommentItem comment={c} onReply={() => setReplyingTo(c.id)} />
              <div className="mt-4 ml-[1.375rem] space-y-4 border-l-2 border-line pl-5 empty:hidden">
                {repliesOf(c.id).map((r) => (
                  <CommentItem key={r.id} comment={r} small onReply={() => setReplyingTo(c.id)} />
                ))}
                {replyingTo === c.id && (
                  <Composer parentId={c.id} replyName={c.author} autoFocus onPosted={() => setReplyingTo(null)} onCancel={() => setReplyingTo(null)} />
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
      {mode === 'local' && <p className="mt-6 text-xs text-faint">{t('localNotice')}</p>}
    </section>
  );
}

function CommentItem({ comment: c, small, onReply }: { comment: Item; small?: boolean; onReply: () => void }) {
  const t = useTranslations('conversation');
  const format = useFormatter();
  const now = useNow({ updateInterval: 60_000 });
  const { like, remove, canModerate } = useConversation();
  const [error, setError] = useState('');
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
            aria-pressed={c.liked}
            aria-label={t('like')}
            onClick={() => like(c.id)}
            className={clsx('inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full px-2.5 transition-colors hover:bg-subtle', c.liked ? 'text-accent' : 'hover:text-ink')}
          >
            <Heart className={clsx('size-4 transition-transform', c.liked && 'scale-110 fill-current')} />
            <span className="tabular-nums">{c.likes}</span>
          </button>
          <button type="button" onClick={onReply} className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full px-2.5 transition-colors hover:bg-subtle hover:text-ink">
            <Reply className="size-4" /> {t('reply')}
          </button>
          {(c.mine || (canModerate && !c.id.startsWith('s'))) && (
            <button
              type="button"
              onClick={async () => {
                if (!confirm(t('confirmDelete'))) return;
                setError((await remove(c.id)) ?? '');
              }}
              className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full px-2.5 transition-colors hover:bg-subtle hover:text-accent"
            >
              <Trash2 className="size-4" /> {t('delete')}
            </button>
          )}
          {error && <span role="alert" className="text-accent">{error}</span>}
        </div>
      </div>
    </article>
  );
}

function Composer({
  parentId,
  replyName,
  autoFocus,
  onPosted,
  onCancel,
}: {
  parentId: string | null;
  replyName?: string;
  autoFocus?: boolean;
  onPosted?: () => void;
  onCancel?: () => void;
}) {
  const t = useTranslations('conversation');
  const { add, savedName, mode } = useConversation();
  const [nameDraft, setNameDraft] = useState<string | null>(null);
  const [text, setText] = useState(replyName ? `@${replyName} ` : '');
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const name = nameDraft ?? savedName;
  const isReply = parentId !== null;

  async function submit() {
    if (sending) return;
    const author = name.trim().replace(/\s+/g, ' ');
    const body = text.trim();
    if (author.length < NAME.min || author.length > NAME.max) return setError(t('errorName'));
    if (body.length < TEXT.min || body.length > TEXT.max) return setError(t('errorText'));
    setSending(true);
    const problem = await add({ parentId, author, text: body });
    setSending(false);
    if (problem) return setError(problem);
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
            // Put the cursor after the pre-filled "@name ".
            onFocus={(e) => e.currentTarget.setSelectionRange(e.currentTarget.value.length, e.currentTarget.value.length)}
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
              <button type="submit" disabled={!text.trim() || sending} className="btn-primary h-9 px-4 disabled:pointer-events-none disabled:opacity-40">
                {sending && <Loader2 className="size-4 animate-spin" />}
                {isReply ? t('submitReply') : t('submit')}
              </button>
            </div>
          </div>
        </div>
      </div>
      {!isReply && mode === 'shared' && <p className="mt-3 border-t border-line pt-3 text-xs text-faint">{t('publicNotice')}</p>}
    </form>
  );
}
