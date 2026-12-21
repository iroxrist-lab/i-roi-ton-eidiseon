# Launch checklist: Η Ροή

What the site needs to run in production and look professional. Tick items off as they are done.

Priorities:
- **P0**: must be done before launch.
- **P1**: within the first month.
- **P2**: growth.

Already in place: comment rate limits, security headers, error and 404 pages, sitemap and robots.txt, admin access by role, cleanup of replaced images, and a Docker setup for self-hosting (`docs/SELF-HOSTING.md`).

## P0: Before launch

### Production and infrastructure
- [x] **Fix Vercel deploys.** The repository is public, so deploys from any author run.
- [x] **Connect the Porkbun domain.** www.iroimedia.com (production, `main`), iroimedia.com redirects to it, staging.iroimedia.com (`development`).
- [x] **`NEXT_PUBLIC_SITE_URL`** set in Vercel for Production and Preview.
- [ ] **Contact email.** Create `info@iroimedia.com` (Porkbun → Email Forwarding), set `NEXT_PUBLIC_CONTACT_EMAIL` in Vercel (Production and Preview) and redeploy.
- [x] **Run `supabase/new-categories.sql`.** Lifestyle, Αστυνομικά and Social Media are live.
- [ ] **Redirect or remove the old address** `i-roi-ton-eidiseon.vercel.app` (Vercel → Settings → Domains → redirect to www.iroimedia.com).
- [x] **Remove the sample posts, sample comments and "demo" notices.**
- [x] **Make the contact page real.** It shows the email from `NEXT_PUBLIC_CONTACT_EMAIL`.
- [ ] **Keep Supabase from pausing.** Free projects pause after 7 days without activity. Upgrade to Pro, which also adds daily backups.

### Legal (Greece / EU)
- [x] **Privacy policy (GDPR)** page at `/privacy`. Template done; publisher details still to fill in.
- [x] **Terms of use** page at `/terms`. Template done; publisher details still to fill in.
- [x] **"Ταυτότητα" page** at `/identity` with the publisher, owner, editor and contact details. Template done.
- [ ] **Fill in the publisher details** in `lib/site.ts` (`publisher`), then have the legal texts checked by a lawyer.

### Admin security
- [x] **Two-factor login** for admins and writers (`supabase/admin-mfa.sql`). Accounts can be exempted from the SQL Editor only.
- [x] **Roles and the Team page:** writers submit, admins publish (`supabase/writers.sql`). Check the Team page lists only the right people.

## P1: First month

### Admin panel
- [x] **Writer role, field checks and author names** on articles.
- [ ] **Comments moderation page:** all recent comments in one list, with delete and ban-device actions.
- [x] **Categories page:** add, rename, recolour, reorder and hide categories without SQL (`supabase/categories.sql`).
- [ ] **Rich text in the post body:** bold, links, sub-headings, quotes, and embedded images and videos.
- [ ] **Preview** a post before publishing.
- [ ] **Scheduled publishing:** set the date and time a post goes live.
- [x] **SEO fields per post:** meta description, image alt text and caption (`supabase/seo.sql`).

### Production
- [x] **Analytics:** Google Tag Manager behind a cookie consent banner. Still to do in Tag Manager: add the GA4 tag and publish the container.
- [ ] **Error tracking:** for example Sentry.
- [ ] **Google Search Console and Google News:** submit `/sitemap.xml` and `/news-sitemap.xml`; add `/feed.xml` in Google News Publisher Center.
- [x] **Cache pages** for 60 seconds instead of building them on every visit, and run Vercel functions in Frankfurt next to the database.
- [ ] **Uptime monitoring:** for example UptimeRobot.

## P2: Growth
- [x] Multiple authors with roles (writer vs admin), and an author name on each post.
- [ ] Tags, related articles and "most read".
- [x] Breaking-news banner managed from the admin (`/admin/breaking`, needs `supabase/breaking.sql`).
- [ ] Newsletter sign-up.
- [x] Push notifications: readers turn them on with the bell; admins tick "Notify readers" in the editor. Needs `supabase/push.sql` and the two VAPID keys in Vercel.
- [ ] Image cropping and compression on upload.
- [ ] Registration in the Μητρώο Ηλεκτρονικού Τύπου (Greek register of online media).
- [ ] Vercel Pro if the site runs ads. The Hobby plan doesn't allow commercial use.
- [ ] Automated tests for the admin flows: create, edit, publish and delete.
