// One list of posts for every page.
// Articles published from /admin (Supabase) are used when there are any; otherwise the sample posts.
import { cache } from 'react';
import { getTranslations } from 'next-intl/server';
import { articles, isCategory, type ArticleSlug } from './articles';
import { categoryDot } from './category-style';
import { conversations } from './conversations';
import { getCommentCounts, getPublishedArticles, type PublicArticle } from './public-articles';

export type Post = {
  id: string;
  slug: string;
  title: string;
  summary: string;
  /** Text from the admin, paragraphs separated by blank lines. Null for sample posts (they use the sample body). */
  content: string | null;
  image: string | null;
  imageAlt: string;
  /** ISO date-time. */
  date: string;
  /** Our topic slug, when the post's category is one of the site's topics (used for links and topic pages). */
  categorySlug: string | null;
  categoryName: string | null;
  /** Tailwind class for the category colour dot. */
  dot: string;
  /** Question for the audience. */
  question: string;
  /** Statement for the "Where do you stand?" poll, if the post has one. */
  statement: string | null;
  /** Sample comments plus comments stored in the database. */
  commentCount: number;
  /** Set for sample posts, which also come with sample conversations. */
  sampleSlug: ArticleSlug | null;
};

async function samplePosts(): Promise<Post[]> {
  const t = await getTranslations();
  return articles.map((a) => ({
    id: a.id,
    slug: a.slug,
    title: t(`articles.${a.slug}.title`),
    summary: t(`articles.${a.slug}.summary`),
    content: null,
    image: a.image,
    imageAlt: t(`articles.${a.slug}.imageAlt`),
    date: a.date,
    categorySlug: a.categorySlug,
    categoryName: t(`categories.${a.labelKey}`),
    dot: categoryDot[a.labelKey],
    question: t(`articles.${a.slug}.question`),
    statement: t(`articles.${a.slug}.statement`),
    commentCount: conversations[a.slug].comments.length,
    sampleSlug: a.slug,
  }));
}

function fromAdmin(a: PublicArticle, defaultQuestion: string): Post {
  const cat = a.categories;
  const known = cat && isCategory(cat.slug) ? cat.slug : null;
  return {
    id: a.id,
    slug: a.slug,
    title: a.title,
    summary: a.excerpt ?? '',
    content: a.content,
    image: a.cover_image_url,
    imageAlt: a.title,
    date: a.published_at ?? new Date(0).toISOString(),
    categorySlug: known,
    categoryName: cat?.name ?? null,
    dot: known ? categoryDot[known] : 'bg-accent',
    question: a.question?.trim() || defaultQuestion,
    statement: a.statement?.trim() || null,
    commentCount: 0,
    sampleSlug: null,
  };
}

export const getPosts = cache(async (): Promise<Post[]> => {
  const published = await getPublishedArticles();
  let posts: Post[];
  if (published.length === 0) posts = await samplePosts();
  else {
    const t = await getTranslations('feed');
    posts = published.map((a) => fromAdmin(a, t('defaultQuestion')));
  }
  const counts = await getCommentCounts(posts.map((p) => p.slug));
  return posts.map((p) => ({ ...p, commentCount: p.commentCount + (counts.get(p.slug) ?? 0) }));
});

export const getPost = async (slug: string) => (await getPosts()).find((p) => p.slug === slug);

export async function getRelated(post: Post, count = 3) {
  const others = (await getPosts()).filter((p) => p.id !== post.id);
  const same = others.filter((p) => post.categorySlug && p.categorySlug === post.categorySlug);
  return [...same, ...others.filter((p) => !same.includes(p))].slice(0, count);
}
