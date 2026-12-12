# Where we left off

**Live site:** https://animelog-xi.vercel.app. Vercel redeploys on every push to `main`.

## Done
- Next.js app with AniList posters, trailers, browse, anime pages and the Instagram story maker (6 styles).
- Security pass: CSP, headers, rate limits, image proxy lock-down, safe redirects, database rules.
- Single violet accent `#7b5cff` (lighter `#9a82ff` for small text and stars). No gradients.
- Menu bar scrolls away with the page, so it never covers the anime title.

- Fan features (need Supabase to show up): episode heat strip, spoiler shield from your progress,
  taste match % on anime pages, compatibility on profiles. Whole anime page tinted with the poster colour.
  Re-run `supabase/schema.sql` after setting up Supabase; it adds the new columns, table and functions.

- Accounts (sign up / in, Google, reset password, magic link, /welcome setup, export + delete), legal pages,
  footer, SEO (sitemap, robots, previews, structured data). Emoji replaced with line icons; rounded panel.
- Tested against a real local Supabase: 47 account checks pass on iPhone 15, plus crawls of every page on
  iPhone 15 and desktop with no errors. Fixed a bug where reviews, feeds, comments and lists failed to load
  on real Supabase (ambiguous table links).

## Launch
See LAUNCH.md for the steps that need your accounts: Supabase, Google sign-in, Vercel settings, Search Console.

## Next
1. Test and polish on iPhone 15 (393×852): nav, anime page, story maker and sharing to Instagram.
2. Set up Supabase: create a project, run `supabase/schema.sql`, add the env vars from `.env.example` in Vercel.
3. Turn on Google login (Supabase → Auth → Providers). Apple login needs the $99/yr developer account.
4. Optional: run a Strix pentest against the live site (see README).
