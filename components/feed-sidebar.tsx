import Link from 'next/link';
import { clsx } from 'clsx';
import { BookOpen, Flame, MessagesSquare, Vote } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { categorySlugs, type CategorySlug } from '@/lib/articles';
import { hottest, seedCount } from '@/lib/conversations';
import { categoryDot } from '@/lib/category-style';
import type { Post } from '@/lib/posts';
import { CommentCount } from './conversation/comment-count';

/** Horizontal topic chips (mobile) / vertical topic list (desktop). `active` is the current category, or null for the whole feed. */
export function TopicNav({ active, layout }: { active: CategorySlug | null; layout: 'chips' | 'list' }) {
  const t = useTranslations();
  const items = [{ href: '/', slug: null, label: t('feed.allTopics') }, ...categorySlugs.map((slug) => ({ href: `/category/${slug}`, slug, label: t(`categories.${slug}`) }))];

  if (layout === 'chips') {
    return (
      <nav aria-label={t('feed.topics')} className="-mx-4 overflow-x-auto px-4 scrollbar-none sm:mx-0 sm:px-0">
        <ul className="flex w-max gap-2">
          {items.map((i) => (
            <li key={i.href}>
              <Link
                href={i.href}
                aria-current={active === i.slug ? 'page' : undefined}
                className={clsx(
                  'inline-flex h-9 items-center gap-2 rounded-full border px-4 text-sm font-medium whitespace-nowrap transition-colors',
                  active === i.slug ? 'border-ink bg-ink text-canvas' : 'border-line bg-surface text-muted hover:border-ink hover:text-ink',
                )}
              >
                {i.slug && <span aria-hidden className={clsx('size-1.5 rounded-full', categoryDot[i.slug])} />}
                {i.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    );
  }

  return (
    <nav aria-label={t('feed.topics')}>
      <p className="eyebrow mb-3 px-3">{t('feed.topics')}</p>
      <ul className="space-y-0.5">
        {items.map((i) => (
          <li key={i.href}>
            <Link
              href={i.href}
              aria-current={active === i.slug ? 'page' : undefined}
              className={clsx(
                'flex h-10 items-center gap-3 rounded-xl px-3 text-[0.95rem] font-medium transition-colors',
                active === i.slug ? 'bg-ink text-canvas' : 'text-muted hover:bg-subtle hover:text-ink',
              )}
            >
              <span aria-hidden className={clsx('size-2 rounded-full', i.slug ? categoryDot[i.slug] : 'bg-accent')} />
              {i.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export function HotConversations({ posts }: { posts: Post[] }) {
  const t = useTranslations();
  return (
    <section aria-labelledby="hot" className="rounded-3xl border border-line bg-surface p-5 shadow-card">
      <h2 id="hot" className="flex items-center gap-2 text-sm font-bold">
        <Flame className="size-4 text-accent" /> {t('feed.hot')}
      </h2>
      <ol className="mt-4 space-y-4">
        {hottest(posts).map((a, i) => (
          <li key={a.id} className="group relative flex gap-3">
            <span className="w-5 shrink-0 font-serif text-2xl leading-none font-bold text-accent/30 transition-colors group-hover:text-accent">{i + 1}</span>
            <div className="min-w-0">
              <Link href={`/article/${a.slug}#conversation`} className="line-clamp-2 text-sm leading-snug font-semibold transition-colors after:absolute after:inset-0 group-hover:text-accent">
                {a.title}
              </Link>
              <p className="mt-1 flex items-center gap-1.5 text-xs text-faint">
                <MessagesSquare className="size-3.5" />
                <CommentCount slug={a.slug} seed={seedCount(a)} />
              </p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function HowItWorks() {
  const t = useTranslations('feed');
  const steps = [
    { icon: BookOpen, title: t('howRead'), text: t('howReadText') },
    { icon: Vote, title: t('howStance'), text: t('howStanceText') },
    { icon: MessagesSquare, title: t('howTalk'), text: t('howTalkText') },
  ];
  return (
    <section aria-labelledby="how" className="rounded-3xl bg-[#121216] p-5 text-white">
      <h2 id="how" className="text-sm font-bold">{t('howTitle')}</h2>
      <ol className="mt-4 space-y-4">
        {steps.map(({ icon: Icon, title, text }) => (
          <li key={title} className="flex gap-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-white/10">
              <Icon className="size-4" />
            </span>
            <div className="text-sm">
              <p className="font-semibold">{title}</p>
              <p className="mt-0.5 text-white/65">{text}</p>
            </div>
          </li>
        ))}
      </ol>
      <p className="mt-5 border-t border-white/10 pt-4 text-xs leading-relaxed text-white/55">{t('rules')}</p>
    </section>
  );
}

/** The three-column feed frame: topics | posts | conversations. */
export function FeedLayout({ active, posts, children }: { active: CategorySlug | null; posts: Post[]; children: React.ReactNode }) {
  return (
    <div className="container-page grid gap-8 py-6 sm:py-8 lg:grid-cols-[13rem_minmax(0,1fr)] xl:grid-cols-[13rem_minmax(0,1fr)_19rem]">
      <aside className="hidden lg:block">
        <div className="sticky top-24">
          <TopicNav active={active} layout="list" />
        </div>
      </aside>
      <div className="mx-auto w-full max-w-2xl min-w-0">{children}</div>
      <aside className="hidden xl:block">
        <div className="sticky top-24 space-y-5">
          {posts.length > 0 && <HotConversations posts={posts} />}
          <HowItWorks />
        </div>
      </aside>
    </div>
  );
}
