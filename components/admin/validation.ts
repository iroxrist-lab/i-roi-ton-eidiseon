// Article rules, so every post in the feed looks the same: a clear title, a full-sentence description,
// a real body, a category, a photo and the writer's name. Drafts only need a title; publishing or
// submitting for approval needs everything.
import { SLUG_PATTERN } from '@/lib/slugify';

export const LIMITS = {
  title: { min: 20, max: 120 },
  excerpt: { min: 60, max: 300 },
  contentWords: 80,
  author: 80,
  metaDescription: { min: 70, max: 160 },
  coverAlt: 150,
  coverCaption: 200,
  question: 200,
  statement: 200,
} as const;

export type Field = 'title' | 'slug' | 'excerpt' | 'content' | 'category' | 'image' | 'coverAlt' | 'coverCaption' | 'author' | 'metaDescription' | 'question' | 'statement';
/** A message key under admin.validation, with its values. */
export type Problem = { key: string; values?: Record<string, number> };
export type Problems = Partial<Record<Field, Problem>>;

export type Draft = {
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  categoryId: string;
  hasImage: boolean;
  author: string;
  /** False when the database has no author_name column yet (writers.sql not run). */
  authorEnabled: boolean;
  metaDescription: string;
  coverAlt: string;
  coverCaption: string;
  /** False when the database has no search fields yet (seo.sql not run). */
  seoEnabled: boolean;
  question: string;
  statement: string;
};

/** One line: trimmed, with single spaces. */
export const tidyLine = (s: string) => s.replace(/\s+/g, ' ').trim();

/** Body text: one blank line between paragraphs, no stray spaces. */
export const tidyText = (s: string) =>
  s
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((line) => line.replace(/[ \t ]+/g, ' ').trim())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

export const wordCount = (s: string) => s.split(/\s+/).filter(Boolean).length;

/** Mostly capital letters ("ΣΟΚ ΣΤΗΝ ΑΘΗΝΑ"): shouting, and hard to read. */
function isShouting(s: string) {
  const letters = s.match(/\p{L}/gu) ?? [];
  if (letters.length < 8) return false;
  const upper = letters.filter((c) => c !== c.toLocaleLowerCase('el')).length;
  return upper / letters.length > 0.6;
}

/** Greek uses ";" as its question mark. */
const endsSentence = (s: string) => /[.!;?…»"')]$/.test(s);

export function validate(d: Draft, complete: boolean): Problems {
  const p: Problems = {};
  const title = tidyLine(d.title);
  const excerpt = tidyLine(d.excerpt);
  const content = tidyText(d.content);
  const author = tidyLine(d.author);

  // Title: always needed, even for a draft.
  if (!title) p.title = { key: 'titleRequired' };
  else if (title.length > LIMITS.title.max) p.title = { key: 'titleTooLong', values: { max: LIMITS.title.max } };
  else if (complete && title.length < LIMITS.title.min) p.title = { key: 'titleTooShort', values: { min: LIMITS.title.min } };
  else if (complete && /\.$/.test(title) && !/\.\.\.$/.test(title)) p.title = { key: 'titlePeriod' };
  else if (complete && isShouting(title)) p.title = { key: 'titleCaps' };

  if (d.slug && !SLUG_PATTERN.test(d.slug)) p.slug = { key: 'slug' };

  if (excerpt.length > LIMITS.excerpt.max) p.excerpt = { key: 'excerptTooLong', values: { max: LIMITS.excerpt.max } };
  else if (complete) {
    if (!excerpt) p.excerpt = { key: 'excerptRequired' };
    else if (excerpt.length < LIMITS.excerpt.min) p.excerpt = { key: 'excerptTooShort', values: { min: LIMITS.excerpt.min } };
    else if (excerpt.toLocaleLowerCase('el') === title.toLocaleLowerCase('el')) p.excerpt = { key: 'excerptSameAsTitle' };
    else if (!endsSentence(excerpt)) p.excerpt = { key: 'excerptSentence' };
    else if (isShouting(excerpt)) p.excerpt = { key: 'excerptCaps' };
  }

  if (complete) {
    if (!content) p.content = { key: 'contentRequired' };
    else if (wordCount(content) < LIMITS.contentWords) p.content = { key: 'contentTooShort', values: { min: LIMITS.contentWords, count: wordCount(content) } };
    if (!d.categoryId) p.category = { key: 'categoryRequired' };
    if (!d.hasImage) p.image = { key: 'imageRequired' };
    if (d.authorEnabled && !author) p.author = { key: 'authorRequired' };
  }
  if (author.length > LIMITS.author) p.author = { key: 'authorTooLong', values: { max: LIMITS.author } };

  if (d.seoEnabled) {
    // The Google description is optional (the summary is used instead), but when written it should fit.
    const meta = tidyLine(d.metaDescription);
    if (meta.length > LIMITS.metaDescription.max) p.metaDescription = { key: 'metaTooLong', values: { max: LIMITS.metaDescription.max } };
    else if (complete && meta && meta.length < LIMITS.metaDescription.min) p.metaDescription = { key: 'metaTooShort', values: { min: LIMITS.metaDescription.min } };
    const alt = tidyLine(d.coverAlt);
    if (alt.length > LIMITS.coverAlt) p.coverAlt = { key: 'tooLong', values: { max: LIMITS.coverAlt } };
    else if (complete && d.hasImage && !alt) p.coverAlt = { key: 'coverAltRequired' };
    if (tidyLine(d.coverCaption).length > LIMITS.coverCaption) p.coverCaption = { key: 'tooLong', values: { max: LIMITS.coverCaption } };
  }
  if (d.question.trim().length > LIMITS.question) p.question = { key: 'tooLong', values: { max: LIMITS.question } };
  if (d.statement.trim().length > LIMITS.statement) p.statement = { key: 'tooLong', values: { max: LIMITS.statement } };
  return p;
}

/** The order fields appear in the editor, to focus the first one with a problem. */
export const FIELD_ORDER: Field[] = ['title', 'slug', 'excerpt', 'content', 'metaDescription', 'author', 'category', 'image', 'coverAlt', 'coverCaption', 'question', 'statement'];
