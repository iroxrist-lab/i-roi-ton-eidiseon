import { getPosts } from '@/lib/posts';
import { absoluteUrl, site } from '@/lib/site';
import { xml } from '@/lib/xml';

// Google News sitemap: articles from the last two days, as Google asks.
// https://developers.google.com/search/docs/crawling-indexing/sitemaps/news-sitemap
// Rebuilt at most once a minute.
export const revalidate = 60;

const TWO_DAYS = 2 * 24 * 60 * 60 * 1000;

export async function GET() {
  const since = Date.now() - TWO_DAYS;
  const posts = (await getPosts()).filter((p) => new Date(p.date).getTime() >= since).slice(0, 1000);
  const urls = posts
    .map(
      (p) => `  <url>
    <loc>${xml(absoluteUrl(`/article/${p.slug}`))}</loc>
    <news:news>
      <news:publication>
        <news:name>${xml(site.name)}</news:name>
        <news:language>el</news:language>
      </news:publication>
      <news:publication_date>${xml(p.date)}</news:publication_date>
      <news:title>${xml(p.title)}</news:title>
    </news:news>
  </url>`,
    )
    .join('\n');
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">
${urls}
</urlset>
`;
  return new Response(body, { headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=300' } });
}
