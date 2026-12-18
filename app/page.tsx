import { getTranslations } from 'next-intl/server';
import { getPosts } from '@/lib/posts';
import { PostCard } from '@/components/post-card';
import { FeedLayout, HotConversations, HowItWorks } from '@/components/feed-sidebar';

// Built once and reused for 60 seconds, so a post published from /admin shows within a minute.
export const revalidate = 60;

export default async function Home() {
  const [t, posts] = await Promise.all([getTranslations(), getPosts()]);

  return (
    <main>
      <FeedLayout posts={posts}>
        <section className="relative isolate overflow-hidden rounded-3xl border border-line bg-surface p-6 shadow-card sm:p-8">
          <div aria-hidden className="absolute -top-24 -right-16 -z-10 size-64 rounded-full bg-[#9820fc]/15 blur-3xl" />
          <p className="eyebrow">{t('feed.heroEyebrow')}</p>
          <h1 className="headline mt-2 text-2xl leading-tight sm:text-[1.85rem]">{t('feed.heroTitle')}</h1>
          <p className="mt-3 max-w-xl leading-relaxed text-muted">{t('feed.heroText')}</p>
        </section>

        <h2 className="sr-only">{t('feed.latest')}</h2>
        {posts.length === 0 && <p className="mt-5 rounded-3xl border border-dashed border-line p-8 text-center text-muted">{t('home.empty')}</p>}
        <div className="mt-5 space-y-5">
          {posts.map((p, i) => (
            <PostCard key={p.id} post={p} priority={i === 0} />
          ))}
        </div>

        {/* On screens without the right column, show it after the feed. */}
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:hidden">
          {posts.length > 0 && <HotConversations posts={posts} />}
          <HowItWorks />
        </div>

      </FeedLayout>
    </main>
  );
}
