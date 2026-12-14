# Η Ροή των Ειδήσεων

Ελληνικό ειδησεογραφικό website σε **Next.js 15**, **Tailwind CSS v4** και **next-intl** (Ελληνικά / Αγγλικά), με PWA υποστήριξη.

## Τοπική εκτέλεση
Απαιτείται Node.js ≥ 20.9.

```bash
npm install
npm run dev        # http://localhost:3000
```

| Script | Περιγραφή |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Production build / server |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript έλεγχος |
| `npm run icons` | Αναδημιουργία εικονιδίων & OG εικόνας από `public/logo-mark.svg` |

## Δομή
- `app/` — σελίδες (αρχική, άρθρο, κατηγορία, αναζήτηση, ταυτότητα, επικοινωνία, offline, 404/σφάλμα), `sitemap.ts`, `robots.ts`, `manifest.ts`
- `components/` — header, footer, κάρτες άρθρων, share buttons, κ.λπ.
- `lib/articles.ts` — demo δεδομένα άρθρων (χωρίς κείμενο)
- `lib/site.ts` — όνομα brand και URL του site
- `messages/el.json`, `messages/en.json` — **όλα τα κείμενα** του site (UI και άρθρα)
- `app/globals.css` — design tokens (χρώματα light/dark, γραμματοσειρές)

## Μεταφράσεις
Κάθε κείμενο είναι κλειδί στα `messages/*.json`, π.χ. `t('home.latest')`. Τα κλειδιά είναι type-safe: λάθος κλειδί = σφάλμα στο build. Πρόσθεσε κάθε νέο κλειδί **και στα δύο** αρχεία. Η γλώσσα αποθηκεύεται στο cookie `NEXT_LOCALE` (προεπιλογή: γλώσσα browser, αλλιώς Ελληνικά).

## Πριν από δημόσια δημοσίευση
- [ ] Όρισε `NEXT_PUBLIC_SITE_URL` (βλ. `.env.example`) — χρησιμοποιείται σε canonical URLs, sitemap, Open Graph.
- [ ] Αντικατάστησε τα ενδεικτικά άρθρα με πραγματικό περιεχόμενο (ή σύνδεσε το Supabase, `supabase/schema.sql`).
- [ ] Χρησιμοποίησε εικόνες για τις οποίες έχεις δικαίωμα χρήσης.
- [ ] Πρόσθεσε email επικοινωνίας, πολιτική απορρήτου, όρους χρήσης και ρυθμίσεις cookies.
- [ ] Υλοποίησε ασφαλές admin authentication για τη διαχείριση άρθρων.

Ήδη έτοιμα: security headers, sitemap/robots, Open Graph & Twitter cards, NewsArticle structured data, σελίδες 404/σφάλματος, dark mode, PWA (ο service worker ενεργοποιείται μόνο σε production), CI (`.github/workflows/ci.yml`: lint, typecheck, build).

> Για να τρέξει το CI, κάνε commit και το `package-lock.json`.
