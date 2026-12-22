import Link from 'next/link';
import { BookOpen, Flame, MessagesSquare, Vote } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { hottest } from '@/lib/conversations';
import type { Post } from '@/lib/posts';
import { getCategories } from '@/lib/categories';
import { CommentCount } from './conversation/comment-count';
import { CategoryLinks } from './nav-links';

export function HotConversations({ posts }: { posts: Post[] }) {
  const t = useTranslations();
  return (
    <section aria-labelledby="hot" className="rounded-2xl border border-line bg-surface p-5">
      <h2 id="hot" className="flex items-center gap-2 text-sm font-bold">
        <Flame className="size-4 text-accent" /> {t('feed.hot')}
      </h2>
      <ol className="mt-4 space-y-4">
        {hottest(posts).map((a, i) => (
          <li key={a.id} className="group relative flex gap-3">
            <span className="w-5 shrink-0 font-serif text-2xl leading-none font-bold text-brand-ink/30 transition-colors group-hover:text-accent">{i + 1}</span>
            <div className="min-w-0">
              <Link href={`/article/${a.slug}#conversation`} className="line-clamp-2 text-sm leading-snug font-semibold transition-colors after:absolute after:inset-0 group-hover:text-accent">
                {a.title}
              </Link>
              <p className="mt-1 flex items-center gap-1.5 text-xs text-faint">
                <MessagesSquare className="size-3.5" />
                <CommentCount slug={a.slug} count={a.commentCount} />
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
    <section aria-labelledby="how" className="rounded-2xl bg-brand p-5 text-white dark:bg-brand-soft dark:ring-1 dark:ring-white/10">
      <h2 id="how" className="text-sm font-bold">{t('howTitle')}</h2>
      <ol className="mt-4 space-y-4">
        {steps.map(({ icon: Icon, title, text }) => (
          <li key={title} className="flex gap-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-white/10 text-white ring-1 ring-white/15">
              <Icon className="size-4" />
            </span>
            <div className="text-sm">
              <p className="font-semibold">{title}</p>
              <p className="mt-0.5 text-white/70">{text}</p>
            </div>
          </li>
        ))}
      </ol>
      <p className="mt-5 border-t border-white/15 pt-4 text-xs leading-relaxed text-white/60">{t('rules')}</p>
    </section>
  );
}

/** Small print under the side column, so About/Contact stay one glance away without a top bar. */
function RailFooter() {
  const t = useTranslations();
  return (
    <nav aria-label={t('footer.outlet')} className="flex gap-3 px-1 text-xs text-faint">
      <Link href="/about" className="hover:text-ink">{t('nav.about')}</Link>
      <Link href="/contact" className="hover:text-ink">{t('nav.contact')}</Link>
    </nav>
  );
}

/**
 * The feed frame: categories | posts | conversations. The categories column shows from laptop width
 * (smaller screens have them in the ☰ menu); the conversations column needs a wide screen and
 * otherwise follows the feed.
 */
export async function FeedLayout({ posts, children }: { posts: Post[]; children: React.ReactNode }) {
  const categories = await getCategories();
  return (
    <div className="container-page py-4 sm:py-8">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[12.5rem_minmax(0,1fr)] xl:grid-cols-[12.5rem_minmax(0,1fr)_19rem] xl:gap-10 2xl:grid-cols-[14rem_minmax(0,1fr)_22rem] 2xl:gap-12">
        <aside className="hidden lg:block">
          <div className="sticky top-24 max-h-[calc(100vh-7rem)] overflow-y-auto pb-4 scrollbar-none">
            <CategoryLinks categories={categories} variant="sidebar" />
          </div>
        </aside>
        {/* A container, so the feed inside can go two across once this column is wide enough. */}
        <div className="@container w-full min-w-0">
          {/* Phones and tablets: the categories as a row to swipe (the left column on laptops). */}
          <div className="-mx-4 mb-4 sm:-mx-6 sm:mb-6 lg:hidden">
            <CategoryLinks categories={categories} variant="chips" />
          </div>
          {children}
        </div>
        <aside className="hidden xl:block">
          {/* Stays in view while scrolling only on screens tall enough to show all of it; on shorter
              ones it scrolls with the page, so the bottom of the purple box is never cut off. */}
          <div className="space-y-5 [@media(min-height:60rem)]:sticky [@media(min-height:60rem)]:top-24">
            {posts.length > 0 && <HotConversations posts={posts} />}
            <HowItWorks />
            <RailFooter />
          </div>
        </aside>
      </div>
    </div>
  );
}
