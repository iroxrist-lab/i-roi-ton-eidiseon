import type { Metadata } from 'next';
import { Handshake, Mail, PenLine } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { getTranslations } from 'next-intl/server';
import { PageHeader } from '@/components/page-header';
import { InfoCards } from '@/components/info-cards';
import { DemoNotice } from '@/components/demo-notice';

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
        <div className="mt-8">
          <DemoNotice>{t('demoNotice')}</DemoNotice>
        </div>
      </div>
    </main>
  );
}
