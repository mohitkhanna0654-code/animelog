export type Mini = { id: number; title: string; cover: string | null };

export type Profile = {
  id: string;
  handle: string;
  name: string;
  bio: string;
  avatar_url: string | null;
  favs: Mini[];
  created_at: string;
};

export type Status = {
  user_id: string;
  anime_id: number;
  title: string;
  cover: string | null;
  watched: boolean;
  liked: boolean;
  watchlist: boolean;
  rating: number | null;
  updated_at: string;
};

export type Log = {
  id: string;
  user_id: string;
  anime_id: number;
  title: string;
  cover: string | null;
  watched_on: string;
  rating: number | null;
  liked: boolean;
  rewatch: boolean;
  review: string | null;
  spoiler: boolean;
  created_at: string;
  profiles?: Pick<Profile, "handle" | "name" | "avatar_url"> | null;
};

export type List = {
  id: string;
  user_id: string;
  title: string;
  description: string;
  ranked: boolean;
  public: boolean;
  created_at: string;
  updated_at: string;
  profiles?: Pick<Profile, "handle" | "name" | "avatar_url"> | null;
  list_items?: ListItem[];
};

export type ListItem = { list_id: string; anime_id: number; title: string; cover: string | null; position: number };

export type Comment = {
  id: string;
  log_id: string;
  user_id: string;
  body: string;
  created_at: string;
  profiles?: Pick<Profile, "handle" | "name" | "avatar_url"> | null;
};
