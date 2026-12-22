import { getTranslations } from 'next-intl/server';
import { getPosts } from '@/lib/posts';
import { site } from '@/lib/site';
import { PostCard } from '@/components/post-card';
import { FeedLayout, HotConversations, HowItWorks } from '@/components/feed-sidebar';
import { NewsCarousel } from '@/components/news-carousel';
import { IntroCard } from '@/components/intro-card';

/** How many of the newest stories with a photo go in the carousel. */
const CAROUSEL = 5;

// Built once and reused for 60 seconds, so a post published from /admin shows within a minute.
export const revalidate = 60;

export default async function Home() {
  const [t, posts] = await Promise.all([getTranslations(), getPosts()]);
  // The newest stories with a photo slide at the top. The feed continues with the rest, once there
  // are enough of them; until then it lists every story, so it is never nearly empty.
  const featured = posts.filter((p) => p.image).slice(0, CAROUSEL);
  const carousel = featured.length >= 2 ? featured : [];
  const shown = new Set(carousel.map((p) => p.id));
  const rest = posts.filter((p) => !shown.has(p.id));
  const feed = rest.length > 5 ? rest : posts;

  return (
    <main>
      <FeedLayout posts={posts}>
        {/* The page's heading stays when the intro card is hidden. */}
        <h1 className="sr-only">{site.name}</h1>
        {carousel.length > 0 && (
          <NewsCarousel slides={carousel.map(({ id, slug, title, image, imageAlt, categoryName, color, date }) => ({ id, slug, title, image, imageAlt, categoryName, color, date }))} />
        )}

        <IntroCard>
          <section className={`relative isolate overflow-hidden rounded-2xl border border-line bg-surface p-5 shadow-card sm:rounded-3xl sm:p-8 ${carousel.length > 0 ? 'mt-4 sm:mt-5' : ''}`}>
            <div aria-hidden className="absolute -top-24 -right-16 -z-10 size-64 rounded-full bg-[#9820fc]/15 blur-3xl" />
            <p className="eyebrow">{t('feed.heroEyebrow')}</p>
            <h2 className="headline mt-2 text-2xl leading-tight sm:text-[1.85rem]">{t('feed.heroTitle')}</h2>
            <p className="mt-3 max-w-xl leading-relaxed text-muted">{t('feed.heroText')}</p>
          </section>
        </IntroCard>

        <h2 className="sr-only">{t('feed.latest')}</h2>
        {posts.length === 0 && <p className="mt-5 rounded-3xl border border-dashed border-line p-8 text-center text-muted">{t('home.empty')}</p>}
        <div className="mt-4 grid grid-cols-1 gap-4 sm:mt-5 sm:gap-5 @3xl:grid-cols-2">
          {feed.map((p, i) => (
            <PostCard key={p.id} post={p} priority={i === 0 && carousel.length === 0} />
          ))}
        </div>

        {/* On screens without the right column, show it after the feed. */}
        <div className="mt-6 grid grid-cols-1 gap-4 sm:mt-8 sm:grid-cols-2 sm:gap-5 xl:hidden">
          {posts.length > 0 && <HotConversations posts={posts} />}
          <HowItWorks />
        </div>

      </FeedLayout>
    </main>
  );
}
