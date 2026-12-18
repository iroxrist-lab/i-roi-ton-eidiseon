'use client';

import { useMemo, useState } from 'react';
import { clsx } from 'clsx';
import { BadgeCheck, Heart, Loader2, Trash2 } from 'lucide-react';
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
    <section id="conversation" aria-labelledby="conversation-title" className="scroll-mt-24">
      <div className="flex items-center justify-between gap-4 border-b border-line pb-3">
        <h2 id="conversation-title" className="flex items-baseline gap-2 text-lg font-semibold tracking-tight">
          {t('title')}
          <span className="text-sm font-medium text-faint tabular-nums" aria-label={t('count', { count: comments.length })}>
            {comments.length}
          </span>
        </h2>
        <div role="group" aria-label={t('sortAria')} className="flex items-center gap-1 text-sm">
          {(['top', 'new'] as const).map((s) => (
            <button
              key={s}
              type="button"
              aria-pressed={sort === s}
              onClick={() => setSort(s)}
              className={clsx('h-8 cursor-pointer rounded-lg px-2.5 transition-colors', sort === s ? 'bg-subtle font-semibold text-ink' : 'text-muted hover:text-ink')}
            >
              {s === 'top' ? t('sortTop') : t('sortNew')}
            </button>
          ))}
        </div>
      </div>

      {status === 'unavailable' ? (
        <p className="mt-6 rounded-2xl bg-subtle px-6 py-8 text-center text-sm text-muted">{t('unavailable')}</p>
      ) : (
        <div className="mt-6">
          <Composer parentId={null} prompt={question} onPosted={() => setSort('new')} />
        </div>
      )}

      {status === 'loading' ? (
        <div className="mt-8 grid place-items-center py-10 text-muted" role="status">
          <Loader2 className="size-5 animate-spin" />
          <span className="sr-only">{t('loading')}</span>
        </div>
      ) : roots.length === 0 ? (
        status === 'ready' && <p className="mt-8 py-6 text-center text-sm text-muted">{t('empty')}</p>
      ) : (
        <ul className="mt-8 space-y-7">
          {roots.map((c) => (
            <li key={c.id}>
              <CommentItem comment={c} onReply={() => setReplyingTo(c.id)} />
              <div className="mt-5 ml-12 space-y-5 empty:hidden">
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
      {mode === 'local' && <p className="mt-8 text-xs text-faint">{t('localNotice')}</p>}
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
  const action = 'inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-md px-2 transition-colors hover:bg-subtle';

  return (
    <article className="group flex gap-3" aria-label={c.author}>
      <Avatar name={c.author} newsroom={c.newsroom} className={clsx('shrink-0', small ? 'size-7' : 'size-9')} />
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-x-1.5 text-sm leading-6">
          <span className="font-semibold text-ink">{c.author}</span>
          {c.newsroom && (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-brand-ink">
              <BadgeCheck className="size-4" aria-hidden />
              {t('newsroom')}
            </span>
          )}
          {c.mine && <span className="text-xs text-faint">({t('you')})</span>}
          <span aria-hidden className="text-faint">
            ·
          </span>
          <time dateTime={c.createdAt} suppressHydrationWarning className="text-xs text-faint">
            {format.relativeTime(shown, now)}
          </time>
        </p>
        <p className="mt-0.5 text-[0.95rem] leading-relaxed break-words whitespace-pre-line text-ink/90">{c.text}</p>

        <div className="mt-1.5 -ml-2 flex items-center gap-0.5 text-xs font-medium text-muted">
          <button
            type="button"
            aria-pressed={c.liked}
            aria-label={t('like')}
            onClick={() => like(c.id)}
            className={clsx(action, c.liked ? 'text-accent' : 'hover:text-ink')}
          >
            <Heart className={clsx('size-3.5', c.liked && 'fill-current')} />
            {c.likes > 0 && <span className="tabular-nums">{c.likes}</span>}
          </button>
          <button type="button" onClick={onReply} className={clsx(action, 'hover:text-ink')}>
            {t('reply')}
          </button>
          {(c.mine || (canModerate && !c.id.startsWith('s'))) && (
            <button
              type="button"
              onClick={async () => {
                if (!confirm(t('confirmDelete'))) return;
                setError((await remove(c.id)) ?? '');
              }}
              className={clsx(action, 'hover:text-accent sm:opacity-0 sm:group-focus-within:opacity-100 sm:group-hover:opacity-100')}
            >
              <Trash2 className="size-3.5" /> {t('delete')}
            </button>
          )}
          {error && (
            <span role="alert" className="text-accent">
              {error}
            </span>
          )}
        </div>
      </div>
    </article>
  );
}

function Composer({
  parentId,
  prompt,
  replyName,
  autoFocus,
  onPosted,
  onCancel,
}: {
  parentId: string | null;
  prompt?: string;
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
  const [focused, setFocused] = useState(false);
  const name = nameDraft ?? savedName;
  const isReply = parentId !== null;
  // The main box starts as one line and opens up once someone starts writing.
  const open = isReply || focused || text.length > 0 || nameDraft !== null || error !== null;
  // The post's question doubles as the prompt, so it isn't shown twice.
  const placeholder = isReply ? t('replyPlaceholder') : prompt || t('placeholder');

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
    setFocused(false);
    onPosted?.();
  }

  return (
    <div>
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
        onFocus={() => setFocused(true)}
        className={clsx(
          'flex gap-3 rounded-2xl border border-line bg-surface transition focus-within:border-brand/50 focus-within:ring-4 focus-within:ring-brand/10',
          isReply ? 'p-2.5' : 'p-3',
          !open && 'items-center hover:border-faint',
        )}
      >
        <Avatar name={name.trim() || '?'} className={clsx('shrink-0', isReply ? 'size-7' : 'size-9')} />
        <div className="min-w-0 flex-1">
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
            rows={open ? 3 : 1}
            aria-label={placeholder}
            placeholder={placeholder}
            className={clsx(
              'block w-full resize-none bg-transparent py-1.5 text-[0.95rem] leading-relaxed outline-none placeholder:text-faint',
              !open && 'overflow-hidden text-ellipsis whitespace-nowrap',
            )}
          />
          {error && (
            <p role="alert" className="mt-1 text-sm font-medium text-accent">
              {error}
            </p>
          )}
          {open && (
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-2.5">
              <input
                value={name}
                onChange={(e) => setNameDraft(e.target.value)}
                maxLength={NAME.max}
                autoComplete="nickname"
                aria-label={t('name')}
                placeholder={t('namePlaceholder')}
                className="h-8 w-44 min-w-0 rounded-lg bg-subtle px-2.5 text-sm text-ink outline-none placeholder:text-faint focus:ring-2 focus:ring-brand/25"
              />
              <div className="ml-auto flex items-center gap-1.5">
                {onCancel && (
                  <button type="button" onClick={onCancel} className="btn h-8 px-3 text-sm text-muted hover:bg-subtle hover:text-ink">
                    {t('cancel')}
                  </button>
                )}
                <button type="submit" disabled={!text.trim() || sending} className="btn-primary h-8 px-3.5 text-sm disabled:pointer-events-none disabled:opacity-40">
                  {sending && <Loader2 className="size-3.5 animate-spin" />}
                  {isReply ? t('submitReply') : t('submit')}
                </button>
              </div>
            </div>
          )}
        </div>
      </form>
      {open && !isReply && (
        <p className="mt-2 px-1 text-xs text-faint">
          {t('guidelines')}
          {mode === 'shared' && <> {t('publicNotice')}</>}
        </p>
      )}
    </div>
  );
}
