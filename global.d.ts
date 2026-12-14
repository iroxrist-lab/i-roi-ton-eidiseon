import type messages from './messages/el.json';
import type { Locale } from './i18n/config';

// Type-safe translation keys: a typo in t('...') becomes a compile error.
declare module 'next-intl' {
  interface AppConfig {
    Locale: Locale;
    Messages: typeof messages;
  }
}
