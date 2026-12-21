import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, Eye, FileCheck2, Scale } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { getTranslations } from 'next-intl/server';
import { PageHeader } from '@/components/page-header';
import { Breadcrumbs } from '@/components/breadcrumbs';

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('about'))('metaTitle') };
}

export default function About() {
  const t = useTranslations();
  const values = [
    { icon: FileCheck2, title: t('about.values.evidence.title'), text: t('about.values.evidence.text') },
    { icon: Eye, title: t('about.values.clarity.title'), text: t('about.values.clarity.text') },
    { icon: Scale, title: t('about.values.respect.title'), text: t('about.values.respect.text') },
  ];

  return (
    <main>
      <PageHeader
        eyebrow={t('about.eyebrow')}
        title={t('about.title')}
        description={t('about.description')}
        breadcrumbs={<Breadcrumbs label={t('article.breadcrumb')} items={[{ label: t('nav.allFeed'), href: '/' }, { label: t('nav.about') }]} />}
      />

      <div className="container-page py-12 sm:py-16">
        <div className="max-w-[65ch] space-y-5 font-serif text-lg leading-relaxed text-ink/90">
          <p>{t('about.p1')}</p>
          <p>{t('about.p2')}</p>
          <p className="text-base text-muted italic">{t('about.p3')}</p>
        </div>

        <section aria-labelledby="values" className="mt-14">
          <h2 id="values" className="text-sm font-bold tracking-wide uppercase">
            {t('about.valuesTitle')}
          </h2>
          <ul className="mt-6 grid gap-8 border-t border-line pt-8 sm:grid-cols-3">
            {values.map(({ icon: Icon, title, text }) => (
              <li key={title}>
                <Icon className="size-5 text-accent" />
                <h3 className="mt-3 font-semibold">{title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-muted">{text}</p>
              </li>
            ))}
          </ul>
        </section>

        <p className="mt-14 border-t border-line pt-8 text-muted">
          {t('about.ctaTitle')}{' '}
          <Link href="/contact" className="inline-flex items-center gap-1 font-semibold text-accent hover:underline">
            {t('nav.contact')} <ArrowRight className="size-4" />
          </Link>
        </p>
      </div>
    </main>
  );
}
