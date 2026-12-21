import type { Metadata } from 'next';
import { Handshake, Lightbulb, Mail, PenLine } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { getTranslations } from 'next-intl/server';
import { PageHeader } from '@/components/page-header';
import { Breadcrumbs } from '@/components/breadcrumbs';
import { CopyText } from '@/components/copy-text';
import { TikTokIcon } from '@/components/tiktok-icon';
import { InstagramIcon } from '@/components/instagram-icon';
import { site } from '@/lib/site';

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('contact'))('metaTitle') };
}

export default function Contact() {
  const t = useTranslations();
  const email = site.contactEmail;
  const topics = [
    { icon: PenLine, title: t('contact.topics.corrections.title'), text: t('contact.topics.corrections.text') },
    { icon: Lightbulb, title: t('contact.topics.suggestions.title'), text: t('contact.topics.suggestions.text') },
    { icon: Handshake, title: t('contact.topics.partnerships.title'), text: t('contact.topics.partnerships.text') },
  ];

  return (
    <main>
      <PageHeader
        eyebrow={t('contact.eyebrow')}
        title={t('contact.title')}
        description={t('contact.description')}
        breadcrumbs={<Breadcrumbs label={t('article.breadcrumb')} items={[{ label: t('nav.allFeed'), href: '/' }, { label: t('nav.contact') }]} />}
      />

      <div className="container-page py-12 sm:py-16">
        <div className="max-w-5xl">
          {/* The address first, with a copy button. */}
          {email && (
            <section aria-labelledby="email">
              <h2 id="email" className="text-sm font-bold tracking-wide uppercase">
                {t('contact.emailTitle')}
              </h2>
              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
                <a href={`mailto:${email}`} className="headline text-2xl break-all transition-colors hover:text-accent">
                  {email}
                </a>
                <CopyText text={email} className="inline-flex cursor-pointer items-center gap-1.5 text-sm font-medium text-muted transition-colors hover:text-ink" />
              </div>
              <p className="mt-2 text-sm text-faint">{t('contact.emailText')}</p>
            </section>
          )}

          {/* What people write to us about, side by side, and one button to write. */}
          <ul className={`grid gap-6 border-y border-line py-8 sm:grid-cols-3 ${email ? 'mt-12' : ''}`}>
            {topics.map(({ icon: Icon, title, text }) => (
              <li key={title}>
                <Icon className="size-5 text-accent" />
                <h3 className="mt-3 font-semibold">{title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-muted">{text}</p>
              </li>
            ))}
          </ul>
          {email && (
            <a href={`mailto:${email}`} className="btn-primary mt-8">
              <Mail className="size-4" /> {t('contact.write')}
            </a>
          )}

          {/* Social accounts. */}
          <section aria-labelledby="follow" className="mt-12">
            <h2 id="follow" className="text-sm font-bold tracking-wide uppercase">
              {t('contact.follow')}
            </h2>
            <ul className="mt-4 flex flex-wrap gap-3">
              {[
                { name: 'Instagram', ...site.instagram, Icon: InstagramIcon },
                { name: 'TikTok', ...site.tiktok, Icon: TikTokIcon },
              ].map(({ name, handle, url, Icon }) => (
                <li key={name}>
                  <a href={url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2.5 rounded-full border border-line bg-surface px-4 py-2 text-sm font-medium text-muted transition-colors hover:border-faint hover:text-ink">
                    <Icon /> {name} <span className="font-semibold text-ink">{handle}</span>
                  </a>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </main>
  );
}
