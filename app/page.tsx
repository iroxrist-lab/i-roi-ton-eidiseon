import { useTranslations } from 'next-intl';
import { articles } from '@/lib/articles';
import { PostCard } from '@/components/post-card';
import { FeedLayout, HotConversations, HowItWorks, TopicNav } from '@/components/feed-sidebar';
import { DemoNotice } from '@/components/demo-notice';

export default function Home() {
  const t = useTranslations();

  return (
    <main>
      <FeedLayout active={null}>
        <section className="relative isolate overflow-hidden rounded-3xl border border-line bg-surface p-6 shadow-card sm:p-8">
          <div aria-hidden className="absolute -top-24 -right-16 -z-10 size-64 rounded-full bg-accent/15 blur-3xl" />
          <p className="eyebrow">{t('feed.heroEyebrow')}</p>
          <h1 className="headline mt-2 text-3xl leading-tight sm:text-4xl">{t('feed.heroTitle')}</h1>
          <p className="mt-3 max-w-xl leading-relaxed text-muted">{t('feed.heroText')}</p>
        </section>

        <div className="mt-5 lg:hidden">
          <TopicNav active={null} layout="chips" />
        </div>

        <h2 className="sr-only">{t('feed.latest')}</h2>
        <div className="mt-5 space-y-5">
          {articles.map((a, i) => (
            <PostCard key={a.id} article={a} priority={i === 0} />
          ))}
        </div>

        {/* On screens without the right column, show it after the feed. */}
        <div className="mt-8 grid gap-5 sm:grid-cols-2 xl:hidden">
          <HotConversations />
          <HowItWorks />
        </div>

        <div className="mt-8">
          <DemoNotice>{t('home.demoNotice')}</DemoNotice>
        </div>
      </FeedLayout>
    </main>
  );
}
