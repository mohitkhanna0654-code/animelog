# Where we left off

**Live site:** https://animelog-xi.vercel.app. Vercel redeploys on every push to `main`.

## Done
- Next.js app with AniList posters, trailers, browse, anime pages and the Instagram story maker (5 styles).
- Security pass: CSP, headers, rate limits, image proxy lock-down, safe redirects, database rules.
- Single violet accent `#7b5cff` (lighter `#9a82ff` for small text and stars). No gradients.
- Menu bar scrolls away with the page, so it never covers the anime title.

- Fan features (need Supabase to show up): episode heat strip, spoiler shield from your progress,
  taste match % on anime pages, compatibility on profiles. Whole anime page tinted with the poster colour.
  Re-run `supabase/schema.sql` after setting up Supabase; it adds the new columns, table and functions.

## Next
1. Test and polish on iPhone 15 (393×852): nav, anime page, story maker and sharing to Instagram.
2. Set up Supabase: create a project, run `supabase/schema.sql`, add the env vars from `.env.example` in Vercel.
3. Turn on Google login (Supabase → Auth → Providers). Apple login needs the $99/yr developer account.
4. Optional: run a Strix pentest against the live site (see README).
