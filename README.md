# Animelog

A social anime diary: log what you watch, rate it in half stars, write reviews, keep a watchlist, build ranked lists, follow friends, and share it all to your Instagram story.

- **Anime data, official posters and trailers** come from [AniList](https://anilist.co)'s free public API. There's nothing to download or store: any season (e.g. Summer 2023), any year and every new show appears automatically.
- **Sign in** with Google, Apple or an email link, handled by [Supabase](https://supabase.com).
- **Your data** (diary, ratings, reviews, lists, follows) lives in Supabase's Postgres database.
- **Instagram stories**: five styles (Now watching, Just finished, My top 4, Polaroid picks, Weekly receipt), drawn as 1080×1920 images. On a phone, *Share to Instagram* opens the share sheet; on a computer, *Save image*.

Built with Next.js 16 (App Router), TypeScript and plain CSS.

---

## Run it on your computer

```bash
npm install
npm run dev:offline   # no accounts needed: sample anime, placeholder posters
```

Open http://localhost:3000. Offline mode uses a built-in catalogue so you can try the design without internet or accounts. Sign-in and saving need Supabase (below).

With real AniList data:

```bash
cp .env.example .env.local   # then fill it in (next section)
npm run dev
```

## Set up Supabase (login + database), about 10 minutes

1. Create a free project at https://supabase.com.
2. **SQL Editor → New query**: paste all of `supabase/schema.sql` and press **Run**.
3. **Project Settings → API**: copy the *Project URL* and the *anon public* key into `.env.local`:
   ```
   NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
   ```
4. **Authentication → URL Configuration**:
   - Site URL: `http://localhost:3000` (change it to your real address after deploying)
   - Redirect URLs: add `http://localhost:3000/auth/callback` and later `https://YOUR-SITE.vercel.app/auth/callback`

Email sign-in links work right away.

### Google sign-in

1. https://console.cloud.google.com → create a project → **APIs & Services → OAuth consent screen** (External, fill in app name and email).
2. **Credentials → Create credentials → OAuth client ID → Web application**.
3. Authorized redirect URI: `https://YOUR-PROJECT.supabase.co/auth/v1/callback` (Supabase shows this exact URL on the Google provider page).
4. Copy the Client ID and Client secret into **Supabase → Authentication → Sign In / Providers → Google** and enable it.

### Apple sign-in

This needs a paid Apple Developer account ($99/year). Follow Supabase's guide: https://supabase.com/docs/guides/auth/social-login/auth-apple. Until it's set up, the Apple button shows an error; you can hide it by deleting it from `src/app/login/LoginForm.tsx`.

### Demo content (optional)

Add `SUPABASE_SERVICE_ROLE_KEY` (Project Settings → API → *service_role*; keep it secret) to `.env.local`, then:

```bash
npm run seed
```

This creates 5 demo members (aiko, marcus, noor, kenji, lena) with diaries, reviews, lists, likes, comments and follows, using real AniList posters.

## Put it online (Vercel, free)

1. Push this folder to a GitHub repository.
2. https://vercel.com → **Add New → Project** → import the repository.
3. Add the environment variables `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
4. Deploy. Then add `https://YOUR-SITE.vercel.app` as the Site URL and `https://YOUR-SITE.vercel.app/auth/callback` as a Redirect URL in Supabase.

## Security

What's in place (and tested):

| Area | How |
| --- | --- |
| Secrets | Only the Supabase *anon* key reaches the browser (it's designed to be public; the database rules below protect the data). The *service_role* key is used only by `npm run seed` on your machine. `.env*` files are git-ignored. |
| Login | Supabase Auth: Google, Apple or email link. No passwords are stored by Animelog at all; Supabase handles tokens. Session cookies are refreshed in `src/proxy.ts`. |
| Who can change what | Row-level security on every table: everyone can read public data, people can only create, edit or delete their own rows. Private lists and their items are invisible to others. Triggers stop anyone changing a row's owner or creation date. Signed-out visitors can't write anything. |
| Input checks | Enforced in the database, not just the forms: handle format, length limits on every text field, at most 4 favourites, list size cap, poster links must be AniList image URLs. |
| XSS | React escapes all text; no raw HTML is rendered. A strict Content-Security-Policy with a fresh nonce per request only lets the site's own scripts run. |
| Rate limits | API routes are limited per IP (`src/proxy.ts`, returns 429). The database limits each account to 20 comments, 60 diary entries and 10 lists per minute. Supabase Auth has its own sign-in rate limits. For stronger protection on Vercel, add Firewall rate-limit rules too. |
| Headers | CSP, HSTS, X-Frame-Options DENY, nosniff, Referrer-Policy, Permissions-Policy; the `X-Powered-By` header is removed. |
| Image proxy | `/api/img` only fetches https images from AniList and YouTube's image hosts: no redirects, no SVG, 8 MB cap, 8 s timeout. |
| Redirects | The `?next=` after sign-in only accepts paths on this site. |
| Debug | Production builds ship no source maps and no debug output. `ANILIST_MOCK` is for local testing only; leave it unset in production. |
| Dependencies | `npm audit` reports 0 known vulnerabilities. Run `npm audit` and `npm outdated` before each release. |

### Testing the database rules

`supabase/schema.sql` was run against PostgreSQL 16 and attacked as two users and a signed-out visitor (24 checks: editing others' diaries, faking ownership, private lists, poster URL injection, comment floods). All passed.

### Pentest with Strix (recommended after deploying)

[Strix](https://github.com/usestrix/strix) runs AI agents that attack your site and suggest fixes. It needs Docker and an API key for an AI model.

```bash
pipx install strix-agent
export STRIX_LLM="anthropic/claude-sonnet-5-5"   # or another model Strix supports
export LLM_API_KEY="your-api-key"
strix --target https://YOUR-SITE.vercel.app      # the live site
strix --target ./                                # and/or this code folder
```

Only scan sites you own. Point it at a staging copy with demo data rather than real users' data.

## How it fits together

| Part | Where |
| --- | --- |
| AniList queries (browse, seasons, search, anime details, trailers), cached 1 hour | `src/lib/anilist.ts` |
| Pages | `src/app/` (`/`, `/browse`, `/anime/[id]`, `/u/[handle]`, `/u/[handle]/diary`, `/lists`, `/list/[id]`, `/list/new`, `/activity`, `/login`, `/settings`) |
| Database tables + security rules (everyone reads, you edit only your own rows) | `supabase/schema.sql` |
| Login session refresh | `src/proxy.ts`, `src/app/auth/callback/route.ts` |
| Instagram story maker | `src/components/story/` |
| Poster proxy so stories can draw AniList images | `src/app/api/img/route.ts` |

Ratings are stored as 1–10 (half stars: 7 = ★★★½).

Anime data and images belong to AniList and their rights holders. Animelog is a fan project and not affiliated with AniList.
