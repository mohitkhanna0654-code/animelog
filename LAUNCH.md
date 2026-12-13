# Launch checklist

The code is ready. These steps need your own accounts, so they're yours to click through.
Do them in order; each takes a few minutes.

## 1. Create the database (one click in Vercel, free)
1. Vercel → project **animelog** → **Storage** tab → **Create Database** → **Supabase** → free plan → **Create**,
   and connect it to the project (Production, Preview and Development).
   This creates the database and fills in all the connection settings for you.
2. Vercel → **Deployments** → ⋯ on the latest one → **Redeploy**. The build creates all the tables by itself
   (you'll see "[migrate] database schema is up to date" in the build log).
3. In Vercel's Storage tab, open the database in Supabase, then **Authentication → URL Configuration**:
   - Site URL: `https://animelog-xi.vercel.app`
   - Redirect URLs: add `https://animelog-xi.vercel.app/**`
   Without this, confirmation emails send people to the wrong address.
4. **Emails (before going public):** Supabase's built-in email only sends a few emails an hour.
   Add your own sender under **Authentication → Emails → SMTP Settings** (Resend has a free plan).

## 2. Google sign-in (optional but recommended)
1. console.cloud.google.com → create a project → **APIs & Services → OAuth consent screen**: app name Animelog, your support email,
   add links to `/privacy` and `/terms`.
2. **Credentials → Create credentials → OAuth client ID → Web application**.
   Authorised redirect URI: `https://YOUR-PROJECT.supabase.co/auth/v1/callback` (Supabase shows the exact one on the Google provider page).
3. Paste the Client ID and Secret into Supabase → **Authentication → Providers → Google** → enable.

## 3. Contact email
Vercel → **Settings → Environment Variables** → add `NEXT_PUBLIC_CONTACT_EMAIL` (shown publicly on the Contact page)
and `NEXT_PUBLIC_SITE_URL` = `https://animelog-xi.vercel.app`, then Redeploy. Sign up on the live site to check the email arrives.

## 4. Get on Google
1. search.google.com/search-console → **Add property → URL prefix** → `https://animelog-xi.vercel.app`.
2. Choose **HTML tag**. Copy only the code inside `content="…"`.
3. Vercel → add env var `GOOGLE_SITE_VERIFICATION` = that code → Redeploy → back in Search Console press **Verify**.
4. **Sitemaps** → enter `sitemap.xml` → Submit. It lists the main pages plus ~400 popular anime pages.
5. **URL inspection** → paste the home page URL → **Request indexing**.

Google usually shows a new site within a few days to a few weeks. Anime pages like "Frieren reviews" tend to appear before the brand name does,
because other sites are already called Animelog. Your own domain (step 5) and people linking to you speed this up.

## 5. Optional: your own domain
Buy one (about $10–15 a year, e.g. Cloudflare, Namecheap or in Vercel → Domains), add it in Vercel → **Settings → Domains**, then change
`NEXT_PUBLIC_SITE_URL`, the Supabase Site URL / Redirect URLs, and add the new domain as a second Search Console property.

## What's already in the code
- Sign up, sign in, Google sign-in, forgot password, email sign-in links, first-time setup (/welcome), change password,
  download my data, delete account.
- About, Community guidelines, Privacy policy, Terms, Contact pages, and a footer linking them all.
- Search engine setup: page titles and descriptions, link previews (Open Graph image), sitemap.xml, robots.txt,
  structured data on anime pages, app icon and manifest. Private pages (settings, sign-in) are hidden from search.
- The privacy policy and terms are a solid plain-English starting point written for how Animelog actually works,
  but they aren't legal advice. Have someone qualified check them if you add ads, payments or grow large.
