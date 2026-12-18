/** Escapes text for XML elements and attributes (feeds and sitemaps). */
export const xml = (s: string) =>
  s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
    // Characters XML 1.0 doesn't allow.
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '');
