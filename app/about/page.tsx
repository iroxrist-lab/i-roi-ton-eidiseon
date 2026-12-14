import type { Metadata } from 'next';
import { Eye, FileCheck2, Scale } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { getTranslations } from 'next-intl/server';
import { PageHeader } from '@/components/page-header';
import { InfoCards } from '@/components/info-cards';

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('about'))('metaTitle') };
}

export default function About() {
  const t = useTranslations('about');
  const values = [
    { icon: FileCheck2, title: t('values.evidence.title'), text: t('values.evidence.text') },
    { icon: Eye, title: t('values.clarity.title'), text: t('values.clarity.text') },
    { icon: Scale, title: t('values.respect.title'), text: t('values.respect.text') },
  ];

  return (
    <main>
      <PageHeader eyebrow={t('eyebrow')} title={t('title')} description={t('description')} />
      <div className="container-page max-w-4xl pt-12">
        <div className="prose prose-lg max-w-none font-serif text-ink prose-p:text-ink/90">
          <p>{t('p1')}</p>
          <p>{t('p2')}</p>
        </div>
        <div className="mt-12">
          <InfoCards items={values} />
        </div>
      </div>
    </main>
  );
}
