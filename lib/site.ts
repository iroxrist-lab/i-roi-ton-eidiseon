// Brand constants (not translated — the brand name is the same in every language).
export const site = {
  name: 'Η Ροή',
  shortName: 'Η Ροή',
  /** Public URL of the deployed site. Set NEXT_PUBLIC_SITE_URL in production. */
  url: (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/$/, ''),
  brandColor: '#2e0a63',
  /** The site's social accounts. */
  tiktok: { handle: '@iroi.media', url: 'https://www.tiktok.com/@iroi.media' },
  instagram: { handle: '@iroi.media', url: 'https://www.instagram.com/iroi.media/' },
  /** Public contact address; NEXT_PUBLIC_CONTACT_EMAIL overrides it. */
  contactEmail: process.env.NEXT_PUBLIC_CONTACT_EMAIL || 'roieidiseon@gmail.com',
  /**
   * Google Tag Manager container. On by default only for Vercel's production deploy, so staging,
   * previews and local runs don't count as visits. NEXT_PUBLIC_GTM_ID overrides it (empty = off).
   */
  gtmId: process.env.NEXT_PUBLIC_GTM_ID ?? (process.env.NEXT_PUBLIC_VERCEL_ENV === 'production' ? 'GTM-5M7SM7DZ' : ''),
} as const;

/**
 * Publisher details for the Ταυτότητα (/identity), privacy and terms pages.
 * Fill these in before launch; empty fields show as "to be added".
 */
export const publisher = {
  /** Company or person that owns the site, e.g. "Ονοματεπώνυμο" or "Επωνυμία Ι.Κ.Ε.". */
  owner: '',
  representative: '',
  editor: '',
  address: '',
  /** ΑΦΜ / ΔΟΥ */
  vat: '',
  phone: '',
  /** Μητρώο Ηλεκτρονικού Τύπου registration number, once registered. */
  registry: '',
  hosting: 'Vercel Inc.',
  /** Date the legal texts were last changed (YYYY-MM-DD). */
  legalUpdated: '2026-12-18',
};

export const absoluteUrl = (path = '/') => `${site.url}${path.startsWith('/') ? path : `/${path}`}`;
