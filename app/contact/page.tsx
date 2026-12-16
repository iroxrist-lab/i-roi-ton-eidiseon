import type { Metadata } from 'next';
import { Handshake, Mail, PenLine } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { getTranslations } from 'next-intl/server';
import { PageHeader } from '@/components/page-header';
import { InfoCards } from '@/components/info-cards';
import { site } from '@/lib/site';

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('contact'))('metaTitle') };
}

export default function Contact() {
  const t = useTranslations('contact');
  const topics = [
    { icon: PenLine, title: t('topics.corrections.title'), text: t('topics.corrections.text') },
    { icon: Mail, title: t('topics.suggestions.title'), text: t('topics.suggestions.text') },
    { icon: Handshake, title: t('topics.partnerships.title'), text: t('topics.partnerships.text') },
  ];

  return (
    <main>
      <PageHeader eyebrow={t('eyebrow')} title={t('title')} description={t('description')} />
      <div className="container-page max-w-4xl pt-12">
        <InfoCards items={topics} />
        {site.contactEmail && (
          <div className="mt-8 flex flex-col gap-4 rounded-2xl border border-line bg-surface p-6 shadow-card sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-semibold">{t('emailTitle')}</h2>
              <p className="mt-1 text-sm text-muted">{t('emailText')}</p>
            </div>
            <a href={`mailto:${site.contactEmail}`} className="btn-primary shrink-0">
              <Mail className="size-4" /> {site.contactEmail}
            </a>
          </div>
        )}
      </div>
    </main>
  );
}
