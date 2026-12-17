# Launch checklist: Η Ροή των Ειδήσεων

What the site needs to run in production and look professional. Tick items off as they are done.

Priorities:
- **P0**: must be done before launch.
- **P1**: within the first month.
- **P2**: growth.

Already in place: comment rate limits, security headers, error and 404 pages, sitemap and robots.txt, admin access by role, and cleanup of replaced images.

## P0: Before launch

### Production and infrastructure
- [ ] **Fix Vercel deploys.** Deploys from the Git author `Giannadimi` are blocked. Add that account to the Vercel project, or connect Vercel to the GitHub account that pushes.
- [ ] **Connect the Porkbun domain.**
  - In Vercel, go to Settings → Domains and add the domain and `www`.
  - In Porkbun DNS, delete the parking records. Add an A record `@` → `76.76.21.21` and a CNAME `www` → `cname.vercel-dns.com`.
- [ ] **Set the production environment variables** in Vercel (Production), then redeploy:
  - `NEXT_PUBLIC_SITE_URL` = `https://<domain>`
  - `NEXT_PUBLIC_CONTACT_EMAIL` = the public contact address
- [ ] **Run `supabase/new-categories.sql`** in the Supabase SQL Editor. It adds Lifestyle, Αστυνομικά and Social Media.
- [x] **Remove the sample posts, sample comments and "demo" notices.**
- [x] **Make the contact page real.** It shows the email from `NEXT_PUBLIC_CONTACT_EMAIL`.
- [ ] **Keep Supabase from pausing.** Free projects pause after 7 days without activity. Upgrade to Pro, which also adds daily backups.

### Legal (Greece / EU)
- [x] **Privacy policy (GDPR)** page at `/privacy`. Template done; publisher details still to fill in.
- [x] **Terms of use** page at `/terms`. Template done; publisher details still to fill in.
- [x] **"Ταυτότητα" page** at `/identity` with the publisher, owner, editor and contact details. Template done.
- [ ] **Fill in the publisher details** in `lib/site.ts` (`publisher`), then have the legal texts checked by a lawyer.

### Admin security
- [ ] **Turn on two-factor login (MFA)** for admin accounts in Supabase, or at least use strong passwords.
- [ ] **Check the admin list.** Only the right accounts should have `role = 'admin'` in `public.profiles`.

## P1: First month

### Admin panel
- [ ] **Comments moderation page:** all recent comments in one list, with delete and ban-device actions.
- [ ] **Categories page:** add, rename and hide categories without SQL.
- [ ] **Rich text in the post body:** bold, links, sub-headings, quotes, and embedded images and videos.
- [ ] **Preview** a post before publishing.
- [ ] **Scheduled publishing:** set the date and time a post goes live.
- [ ] **SEO fields per post:** share image, meta description and image alt text.

### Production
- [ ] **Analytics:** Vercel Analytics or Plausible. Google Analytics would also need a cookie banner.
- [ ] **Error tracking:** for example Sentry.
- [ ] **Google Search Console and Google News:** submit `/sitemap.xml`.
- [ ] **Cache article pages** for about 60 seconds instead of `force-dynamic`.
- [ ] **Uptime monitoring:** for example UptimeRobot.

## P2: Growth
- [ ] Multiple authors and editors with roles (editor vs admin), and an author name on each post.
- [ ] Tags, related articles and "most read".
- [ ] Breaking-news banner managed from the admin.
- [ ] Newsletter sign-up.
- [ ] Push notifications (the service worker is already there).
- [ ] Image cropping and compression on upload.
- [ ] Registration in the Μητρώο Ηλεκτρονικού Τύπου (Greek register of online media).
- [ ] Vercel Pro if the site runs ads. The Hobby plan doesn't allow commercial use.
- [ ] Automated tests for the admin flows: create, edit, publish and delete.
