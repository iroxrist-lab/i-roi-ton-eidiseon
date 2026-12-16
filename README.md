# Η Ροή

Ελληνικό ειδησεογραφικό website-ροή συζητήσεων: κάθε ανάρτηση φέρνει ένα ερώτημα προς το κοινό, ψηφοφορία «Πού στέκεσαι;» και σχόλια με απαντήσεις. Χτισμένο σε **Next.js 15**, **Tailwind CSS v4** και **next-intl** (Ελληνικά / Αγγλικά), με PWA υποστήριξη.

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
| `npm run og` | Αναδημιουργία της εικόνας κοινοποίησης (`public/og-default.png`) από το `public/logo.png` |

## Δομή
- `app/` — σελίδες (αρχική, άρθρο, κατηγορία, αναζήτηση, σχετικά, επικοινωνία, ταυτότητα, απόρρητο, όροι χρήσης, offline, 404/σφάλμα), `sitemap.ts`, `robots.ts`, `manifest.ts`
- `components/` — header, footer, κάρτες άρθρων, share buttons, κ.λπ.
- `lib/articles.ts` — οι ενότητες (κατηγορίες) του site
- `lib/posts.ts` — οι αναρτήσεις που δημοσιεύονται από το `/admin`
- `components/conversation/provider.tsx` — φόρτωση/αποθήκευση σχολίων και ψήφων στο Supabase (`supabase/comments.sql`)· χωρίς Supabase, δοκιμαστική λειτουργία μόνο στον browser (`lib/conversation-store.ts`)
- `lib/site.ts` — όνομα brand, URL, email επικοινωνίας και **στοιχεία εκδότη** (για την Ταυτότητα και τα νομικά κείμενα)
- `messages/el.json`, `messages/en.json` — **όλα τα κείμενα** του site (UI και νομικά κείμενα)
- `app/globals.css` — design tokens (χρώματα light/dark, γραμματοσειρές)

## Admin (`/admin`)
Γράφεις και διαχειρίζεσαι αναρτήσεις στο `/admin` (Supabase: πίνακες `articles`, `categories`, `profiles`, bucket `article-images`).

- **Ρυθμίσεις:** `NEXT_PUBLIC_SUPABASE_URL` και `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` στο `.env.local` (τοπικά) και στο Vercel.
- **Πρόσβαση:** χρήστης στο Supabase → Authentication → Users, με `role = 'admin'` στον πίνακα `profiles`.
- **Σχόλια:** τρέξε μία φορά το `supabase/comments.sql` στο SQL Editor. Τα σχόλια, τα «μου αρέσει» και οι ψήφοι αποθηκεύονται στη βάση και τα βλέπουν όλοι. Οι επισκέπτες δεν κάνουν λογαριασμό· κάθε browser έχει ένα τυχαίο κλειδί (η βάση κρατά μόνο το hash του) για να διαγράφει τα δικά του σχόλια. Οι διαχειριστές μπορούν να διαγράψουν οποιοδήποτε σχόλιο από τη σελίδα της ανάρτησης, και τα σχόλιά τους εμφανίζονται ως «Σύνταξη».
- **Μία φορά:** τρέξε το `supabase/admin-upgrade.sql` στο SQL Editor. Προσθέτει τα πεδία «Ερώτημα προς το κοινό» και «Πού στέκεσαι;» και επιτρέπει τη διαγραφή αναρτήσεων/εικόνων.
- Λίστα με φίλτρα και αναζήτηση, νέα ανάρτηση, επεξεργασία, δημοσίευση/απόσυρση, διαγραφή, ανέβασμα φωτογραφίας και προεπισκόπηση κειμένου.

## Branches & deployment
| Branch | Ρόλος | Vercel |
| --- | --- | --- |
| `main` | **Production** | https://i-roi-ton-eidiseon.vercel.app |
| `development` | **Staging** | Preview deployment του branch `development` |
| `feature/*` | Νέες αλλαγές | Preview deployment ανά pull request |

Ροή εργασίας:
1. Νέο branch από το `development`: `git switch development && git pull && git switch -c feature/<όνομα>`.
2. Pull request **προς το `development`** → έλεγχος στο staging.
3. Όταν το staging είναι εντάξει: pull request **`development` → `main`** → production.

Μην κάνεις αλλαγές απευθείας στο `main`. Διορθώσεις έκτακτης ανάγκης: branch `hotfix/*` από το `main`, PR στο `main` και μετά merge του `main` πίσω στο `development`.

## Μεταφράσεις
Κάθε κείμενο είναι κλειδί στα `messages/*.json`, π.χ. `t('home.latest')`. Τα κλειδιά είναι type-safe: λάθος κλειδί = σφάλμα στο build. Πρόσθεσε κάθε νέο κλειδί **και στα δύο** αρχεία. Η γλώσσα αποθηκεύεται στο cookie `NEXT_LOCALE` (προεπιλογή: γλώσσα browser, αλλιώς Ελληνικά).

## Πριν από δημόσια δημοσίευση
- [ ] Όρισε `NEXT_PUBLIC_SITE_URL` (βλ. `.env.example`) — χρησιμοποιείται σε canonical URLs, sitemap, Open Graph.
- [ ] Αντικατάστησε τα ενδεικτικά άρθρα με πραγματικό περιεχόμενο (ή σύνδεσε το Supabase, `supabase/schema.sql`).
- [ ] Χρησιμοποίησε εικόνες για τις οποίες έχεις δικαίωμα χρήσης.
- [ ] Πρόσθεσε email επικοινωνίας, πολιτική απορρήτου, όρους χρήσης και ρυθμίσεις cookies.
- [ ] Πρόσθεσε αναφορά σχολίων από τους επισκέπτες και, αν χρειαστεί, CAPTCHA κατά του spam.

Ήδη έτοιμα: security headers, sitemap/robots, Open Graph & Twitter cards, NewsArticle structured data, σελίδες 404/σφάλματος, dark mode, PWA (ο service worker ενεργοποιείται μόνο σε production), CI (`.github/workflows/ci.yml`: lint, typecheck, build).

> Για να τρέξει το CI, κάνε commit και το `package-lock.json`.
