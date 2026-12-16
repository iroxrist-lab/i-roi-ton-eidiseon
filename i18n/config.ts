export const locales = ['el', 'en'] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = 'el';
export const LOCALE_COOKIE = 'NEXT_LOCALE';
/** Off: the language switch is hidden and every visitor gets the default language (Greek). */
export const localeSwitchEnabled = false;
export const isLocale = (v: unknown): v is Locale => locales.includes(v as Locale);
