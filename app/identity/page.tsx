import type { Metadata } from 'next';
import { useTranslations } from 'next-intl';
import { getTranslations } from 'next-intl/server';
import { PageHeader } from '@/components/page-header';
import { publisher, site } from '@/lib/site';

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('legal.identity'))('metaTitle') };
}

/** Ταυτότητα: who publishes the site and who is responsible for its content. */
export default function Identity() {
  const t = useTranslations('legal');
  const rows = [
    ['title', site.name],
    ['owner', publisher.owner],
    ['representative', publisher.representative],
    ['editor', publisher.editor],
    ['address', publisher.address],
    ['vat', publisher.vat],
    ['phone', publisher.phone],
    ['email', site.contactEmail],
    ['website', site.url.replace(/^https?:\/\//, '')],
    ['hosting', publisher.hosting],
    ['registry', publisher.registry],
  ] as const;

  return (
    <main>
      <PageHeader eyebrow={t('identity.eyebrow')} title={t('identity.title')} description={t('identity.description')} />
      <div className="container-page max-w-3xl pt-12">
        <dl className="divide-y divide-line rounded-2xl border border-line bg-surface">
          {rows.map(([key, value]) => (
            <div key={key} className="grid gap-1 px-5 py-4 sm:grid-cols-[14rem_1fr] sm:gap-4">
              <dt className="text-sm font-semibold text-muted">{t(`identity.fields.${key}`)}</dt>
              <dd className={value ? 'text-ink' : 'text-faint italic'}>
                {key === 'email' && value ? (
                  <a href={`mailto:${value}`} className="text-accent hover:underline">
                    {value}
                  </a>
                ) : (
                  value || t('notSet')
                )}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </main>
  );
}
