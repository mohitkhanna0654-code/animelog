# Launch checklist

The code is ready. These steps need your own accounts, so they're yours to click through.
Do them in order; each takes a few minutes.

## 1. Turn on accounts (Supabase, free)
1. Go to supabase.com → **New project**. Pick a region near your users. Save the database password somewhere safe.
2. **SQL Editor** → New query → paste all of `supabase/schema.sql` → **Run**. (Safe to run again after updates.)
3. **Authentication → URL Configuration**
   - Site URL: `https://animelog-xi.vercel.app` (or your own domain later)
   - Redirect URLs: add `https://animelog-xi.vercel.app/**`
4. **Authentication → Sign In / Providers → Email**: keep "Confirm email" ON. Set minimum password length to 8.
5. **Emails (important before going public):** Supabase's built-in email only sends a few emails an hour and is meant for testing.
   Add your own sender under **Authentication → Emails → SMTP Settings**. Resend (resend.com) has a free plan and a Supabase guide.
6. **Project Settings → API**: copy the Project URL and the `anon` public key for step 3.

## 2. Google sign-in (optional but recommended)
1. console.cloud.google.com → create a project → **APIs & Services → OAuth consent screen**: app name Animelog, your support email,
   add links to `/privacy` and `/terms`.
2. **Credentials → Create credentials → OAuth client ID → Web application**.
   Authorised redirect URI: `https://YOUR-PROJECT.supabase.co/auth/v1/callback` (Supabase shows the exact one on the Google provider page).
3. Paste the Client ID and Secret into Supabase → **Authentication → Providers → Google** → enable.

## 3. Connect the site (Vercel)
Vercel → project **animelog** → **Settings → Environment Variables**, add for Production:

| Name | Value |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Project URL from Supabase |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | `anon` public key from Supabase |
| `NEXT_PUBLIC_SITE_URL` | `https://animelog-xi.vercel.app` |
| `NEXT_PUBLIC_CONTACT_EMAIL` | the email people should write to (it will be public) |

Then **Deployments → ⋯ → Redeploy**. Sign up on the live site to check the confirmation email arrives.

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
