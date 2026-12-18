// One list of posts for every page.
// Articles published from /admin (Supabase).
import { cache } from 'react';
import { getTranslations } from 'next-intl/server';
import { getCategories, type SiteCategory } from './categories';
import { defaultCategoryColor } from './category-style';
import { getCommentCounts, getPublishedArticles, type PublicArticle } from './public-articles';

export type Post = {
  id: string;
  slug: string;
  title: string;
  summary: string;
  /** Text for search results and shares: the meta description, or the summary. */
  description: string;
  /** Text from the admin, paragraphs separated by blank lines. */
  content: string | null;
  image: string | null;
  /** What the photo shows (alt text); the title when the article has none. */
  imageAlt: string;
  /** Caption or photo credit under the photo, if any. */
  imageCaption: string | null;
  /** ISO date-time. */
  date: string;
  /** Last edit, ISO date-time. */
  updated: string;
  /** The category's slug when it is shown on the site (used for links and category pages); null for a hidden one. */
  categorySlug: string | null;
  categoryName: string | null;
  /** Colour of the category dot (hex). */
  color: string;
  /** Question for the audience. */
  question: string;
  /** Statement for the "Where do you stand?" poll, if the post has one. */
  statement: string | null;
  /** Comments stored in the database. */
  commentCount: number;
  /** The writer's name, if the post has one. */
  author: string | null;
};

function fromAdmin(a: PublicArticle, defaultQuestion: string, categories: Map<string, SiteCategory>): Post {
  const cat = a.categories;
  const known = cat ? categories.get(cat.slug) : undefined;
  return {
    id: a.id,
    slug: a.slug,
    title: a.title,
    summary: a.excerpt ?? '',
    description: a.meta_description?.trim() || a.excerpt?.trim() || a.title,
    content: a.content,
    image: a.cover_image_url,
    imageAlt: a.cover_alt?.trim() || a.title,
    imageCaption: a.cover_caption?.trim() || null,
    date: a.published_at ?? new Date(0).toISOString(),
    updated: a.updated_at ?? a.published_at ?? new Date(0).toISOString(),
    categorySlug: known?.slug ?? null,
    categoryName: cat?.name ?? null,
    color: known?.color ?? defaultCategoryColor,
    question: a.question?.trim() || defaultQuestion,
    statement: a.statement?.trim() || null,
    commentCount: 0,
    author: a.author_name?.trim() || null,
  };
}

export const getPosts = cache(async (): Promise<Post[]> => {
  const [published, t, categories] = await Promise.all([getPublishedArticles(), getTranslations('feed'), getCategories()]);
  const bySlug = new Map(categories.map((c) => [c.slug, c]));
  const posts = published.map((a) => fromAdmin(a, t('defaultQuestion'), bySlug));
  const counts = await getCommentCounts(posts.map((p) => p.slug));
  return posts.map((p) => ({ ...p, commentCount: counts.get(p.slug) ?? 0 }));
});

export const getPost = async (slug: string) => (await getPosts()).find((p) => p.slug === slug);

export async function getRelated(post: Post, count = 3) {
  const others = (await getPosts()).filter((p) => p.id !== post.id);
  const same = others.filter((p) => post.categorySlug && p.categorySlug === post.categorySlug);
  return [...same, ...others.filter((p) => !same.includes(p))].slice(0, count);
}
