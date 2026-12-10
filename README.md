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
