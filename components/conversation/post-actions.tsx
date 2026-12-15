'use client';

import { useEffect, useState } from 'react';
import { clsx } from 'clsx';
import { Check, MessageCircle, Share2, Vote } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Avatar } from '@/components/avatar';
import { useConversation } from './provider';

/** Scrolls to the comment box and puts the cursor in it. */
function startComment() {
  const box = document.querySelector<HTMLTextAreaElement>('#conversation form textarea');
  box?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  setTimeout(() => box?.focus({ preventScroll: true }), 350);
}

function useLiveCount() {
  const { comments, stance } = useConversation();
  return { comments: comments.length, votes: stance.agree + stance.disagree + stance.unsure };
}

/** Footer of the post card: live comment and vote counts. */
export function PostStats({ hasPoll }: { hasPoll: boolean }) {
  const t = useTranslations();
  const { comments, votes } = useLiveCount();
  const item = 'inline-flex h-10 items-center gap-2 rounded-full px-3.5 text-sm font-semibold text-muted transition-colors hover:bg-subtle hover:text-ink';
  return (
    <div className="flex flex-wrap items-center gap-1">
      <button type="button" onClick={startComment} className={clsx(item, 'cursor-pointer')}>
        <MessageCircle className="size-4" /> {t('feed.comments', { count: comments })}
      </button>
      {hasPoll && (
        <a href="#stance" className={item}>
          <Vote className="size-4" /> {votes > 0 ? t('stance.votes', { count: votes }) : t('feed.takeStance')}
        </a>
      )}
    </div>
  );
}

/** Phones: a bar fixed to the bottom with the comment count, "Comment" and share. Hidden while the comment box is on screen. */
export function MobileActionBar({ url, title }: { url: string; title: string }) {
  const t = useTranslations();
  const { comments } = useLiveCount();
  const [hidden, setHidden] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const target = document.querySelector('#conversation');
    if (!target) return;
    const io = new IntersectionObserver(([e]) => setHidden(e.isIntersecting), { rootMargin: '0px 0px -30% 0px' });
    io.observe(target);
    return () => io.disconnect();
  }, []);

  async function share() {
    if (navigator.share) {
      try {
        await navigator.share({ url, title });
      } catch {
        // Closed the share sheet.
      }
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  }

  return (
    <div
      className={clsx(
        'fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/90 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-xl transition-transform duration-300 lg:hidden',
        hidden && 'translate-y-full',
      )}
    >
      <div className="mx-auto flex max-w-2xl items-center gap-2">
        <button type="button" onClick={startComment} className="btn-primary h-11 flex-1">
          <MessageCircle className="size-4" /> {t('conversation.write')}
        </button>
        {comments > 0 && <span className="min-w-0 px-2 text-sm font-semibold whitespace-nowrap text-muted tabular-nums">{t('conversation.count', { count: comments })}</span>}
        <button type="button" onClick={share} className="icon-btn border border-line" aria-label={copied ? t('article.copied') : t('article.share')}>
          {copied ? <Check className="size-4 text-emerald-600" /> : <Share2 className="size-4" />}
        </button>
      </div>
    </div>
  );
}

/** Side column: who's talking, with a button to join. */
export function ConversationCard() {
  const t = useTranslations('conversation');
  const { comments } = useConversation();
  const people = [...new Map(comments.map((c) => [c.author, c])).values()];

  return (
    <section aria-labelledby="talk" className="rounded-3xl border border-line bg-surface p-5 shadow-card">
      <h2 id="talk" className="flex items-center gap-2 text-sm font-bold">
        <MessageCircle className="size-4 text-accent" /> {t('title')}
      </h2>
      {people.length > 0 ? (
        <div className="mt-4 flex items-center gap-3">
          <div className="flex -space-x-2">
            {people.slice(0, 5).map((c) => (
              <Avatar key={c.author} name={c.author} newsroom={c.newsroom} className="size-8 ring-2 ring-surface" />
            ))}
          </div>
          <p className="text-sm leading-snug text-muted">
            {t('count', { count: comments.length })}
            <br />
            {t('people', { count: people.length })}
          </p>
        </div>
      ) : (
        <p className="mt-3 text-sm text-muted">{t('empty')}</p>
      )}
      <button type="button" onClick={startComment} className="btn-primary mt-5 w-full">
        <MessageCircle className="size-4" /> {t('write')}
      </button>
    </section>
  );
}
