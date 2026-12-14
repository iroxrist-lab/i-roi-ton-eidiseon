// Brand constants (not translated — the brand name is the same in every language).
export const site = {
  name: 'Η Ροή των Ειδήσεων',
  shortName: 'Η Ροή',
  wordmark: { primary: 'Η Ροή', secondary: 'των Ειδήσεων' },
  /** Public URL of the deployed site. Set NEXT_PUBLIC_SITE_URL in production. */
  url: (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/$/, ''),
  brandColor: '#c1121f',
} as const;

export const absoluteUrl = (path = '/') => `${site.url}${path.startsWith('/') ? path : `/${path}`}`;
