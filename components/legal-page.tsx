import { getFormatter, getTranslations } from 'next-intl/server';
import { PageHeader } from '@/components/page-header';
import { publisher, site } from '@/lib/site';

type Section = { title: string; body: string[] };

/** The privacy policy or terms of use, from messages `legal.<page>`, filled in with the publisher details. */
export async function LegalPage({ page }: { page: 'privacy' | 'terms' }) {
  const [t, format] = await Promise.all([getTranslations('legal'), getFormatter()]);
  const values: Record<string, string> = {
    site: site.name,
    publisher: publisher.owner || site.name,
    email: site.contactEmail || t('notSet'),
  };
  const fill = (text: string) => text.replace(/\{(\w+)\}/g, (m, key: string) => values[key] ?? m);
  const sections = t.raw(`${page}.sections`) as Section[];

  return (
    <main>
      <PageHeader eyebrow={t(`${page}.eyebrow`)} title={t(`${page}.title`)} description={t(`${page}.description`)}>
        <p className="mt-4 text-sm text-faint">{t('updated', { date: format.dateTime(new Date(publisher.legalUpdated), { dateStyle: 'long' }) })}</p>
      </PageHeader>
      <div className="container-page max-w-3xl pt-12">
        <div className="prose max-w-none text-ink prose-headings:font-serif prose-headings:text-ink prose-p:leading-relaxed prose-p:text-ink/85">
          {sections.map((s) => (
            <section key={s.title}>
              <h2>{s.title}</h2>
              {s.body.map((p) => (
                <p key={p}>{fill(p)}</p>
              ))}
            </section>
          ))}
        </div>
      </div>
    </main>
  );
}
