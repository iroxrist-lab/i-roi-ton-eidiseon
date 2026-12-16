import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { LegalPage } from '@/components/legal-page';

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('legal.terms'))('metaTitle') };
}

export default function Terms() {
  return <LegalPage page="terms" />;
}
