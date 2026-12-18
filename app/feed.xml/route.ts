import { getTranslations } from 'next-intl/server';
import { getPosts } from '@/lib/posts';
import { absoluteUrl, site } from '@/lib/site';
import { xml } from '@/lib/xml';

// RSS feed of the latest articles, for Google News, news apps and feed readers.
// Rebuilt at most once a minute.
export const revalidate = 60;

export async function GET() {
  const [posts, t] = await Promise.all([getPosts(), getTranslations('metadata')]);
  const items = posts
    .slice(0, 50)
    .map((p) => {
      const url = absoluteUrl(`/article/${p.slug}`);
      return `    <item>
      <title>${xml(p.title)}</title>
      <link>${xml(url)}</link>
      <guid isPermaLink="true">${xml(url)}</guid>
      <pubDate>${new Date(p.date).toUTCString()}</pubDate>
      <description>${xml(p.description)}</description>${p.author ? `\n      <dc:creator>${xml(p.author)}</dc:creator>` : ''}${p.categoryName ? `\n      <category>${xml(p.categoryName)}</category>` : ''}${p.image ? `\n      <media:content url="${xml(p.image)}" medium="image"><media:description>${xml(p.imageAlt)}</media:description></media:content>` : ''}
    </item>`;
    })
    .join('\n');
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:media="http://search.yahoo.com/mrss/">
  <channel>
    <title>${xml(site.name)}</title>
    <link>${xml(absoluteUrl('/'))}</link>
    <atom:link href="${xml(absoluteUrl('/feed.xml'))}" rel="self" type="application/rss+xml" />
    <description>${xml(t('description'))}</description>
    <language>el</language>${posts[0] ? `\n    <lastBuildDate>${new Date(posts[0].date).toUTCString()}</lastBuildDate>` : ''}
${items}
  </channel>
</rss>
`;
  return new Response(body, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8', 'Cache-Control': 'public, max-age=300' } });
}
