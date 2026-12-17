import { cookies, headers } from 'next/headers';
import { getRequestConfig } from 'next-intl/server';
import { defaultLocale, isLocale, LOCALE_COOKIE, localeSwitchEnabled, type Locale } from './config';

async function resolveLocale(): Promise<Locale> {
  if (!localeSwitchEnabled) return defaultLocale;
  const fromCookie = (await cookies()).get(LOCALE_COOKIE)?.value;
  if (isLocale(fromCookie)) return fromCookie;
  // First visit: honour the browser's preferred language if supported.
  const preferred = (await headers()).get('accept-language')?.split(',')[0]?.slice(0, 2).toLowerCase();
  return isLocale(preferred) ? preferred : defaultLocale;
}

export default getRequestConfig(async () => {
  const locale = await resolveLocale();
  return {
    locale,
    messages: (await import(`../messages/${locale}.json`)).default,
    timeZone: 'Europe/Athens',
  };
});
