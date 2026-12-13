/* Supabase connection details. These two values are public by design (every visitor's browser receives them);
   the database's row level security rules decide what each person may read or change.
   Environment variables, set by hand or by Vercel's Supabase integration, override the built-in values. */
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://osjrjodopmytrmxncoyr.supabase.co";
export const SUPABASE_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || "sb_publishable_SdH-8oI4_z2VCRbi3_Jl5Q_-FZHtG0d";
