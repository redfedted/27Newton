-- 27 NEWTON — Supabase Database & Storage Schema
-- Run this in your Supabase SQL Editor

-- 1. Prompts
CREATE TABLE IF NOT EXISTS public.prompts (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL,
  title TEXT NOT NULL,
  vibe TEXT NOT NULL CHECK (vibe IN ('EASY', 'CHILL', 'RARE')),
  cadence TEXT NOT NULL DEFAULT 'daily' CHECK (cadence IN ('daily', 'weekly')),
  description TEXT NOT NULL,
  is_featured BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- If you already created the prompts table earlier, run this once:
ALTER TABLE public.prompts
  ADD COLUMN IF NOT EXISTS cadence TEXT NOT NULL DEFAULT 'daily'
  CHECK (cadence IN ('daily', 'weekly'));

-- 2. Uploads (Photo Journal entries)
CREATE TABLE IF NOT EXISTS public.uploads (
  id TEXT PRIMARY KEY,
  prompt_id TEXT NOT NULL REFERENCES public.prompts(id) ON DELETE CASCADE,
  caption TEXT NOT NULL,
  location TEXT NOT NULL DEFAULT 'Outdoors',
  time_tag TEXT NOT NULL DEFAULT 'Golden Hour',
  weather_tag TEXT NOT NULL DEFAULT 'Cloudy',
  author TEXT NOT NULL DEFAULT '@you',
  explorer_id TEXT NOT NULL,
  image_url TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. Likes
CREATE TABLE IF NOT EXISTS public.likes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  upload_id TEXT NOT NULL REFERENCES public.uploads(id) ON DELETE CASCADE,
  explorer_id TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(upload_id, explorer_id)
);

-- 4. Community Drop Upvotes
CREATE TABLE IF NOT EXISTS public.drop_votes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  upload_id TEXT NOT NULL REFERENCES public.uploads(id) ON DELETE CASCADE,
  explorer_id TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(upload_id, explorer_id)
);

-- 5. Custom Tee Merch Requests
CREATE TABLE IF NOT EXISTS public.merch_requests (
  id TEXT PRIMARY KEY,
  upload_id TEXT REFERENCES public.uploads(id) ON DELETE SET NULL,
  prompt_code TEXT NOT NULL,
  color_name TEXT NOT NULL,
  size TEXT NOT NULL,
  placement TEXT NOT NULL,
  stamp TEXT NOT NULL DEFAULT '',
  requester_name TEXT NOT NULL,
  requester_email TEXT NOT NULL DEFAULT '',
  explorer_id TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'QUEUED',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 6. Explorer Profiles (Emoji avatar + handle)
CREATE TABLE IF NOT EXISTS public.profiles (
  explorer_id TEXT PRIMARY KEY,
  handle TEXT UNIQUE NOT NULL,
  display_name TEXT NOT NULL,
  avatar_emoji TEXT NOT NULL DEFAULT '🌿',
  bio TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Enable Row Level Security (public read/write for anonymous field explorers; tighten with Supabase Auth if desired)
ALTER TABLE public.prompts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.uploads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.likes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.drop_votes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.merch_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public read prompts" ON public.prompts FOR SELECT USING (true);
CREATE POLICY "Public read uploads" ON public.uploads FOR SELECT USING (true);
CREATE POLICY "Public insert uploads" ON public.uploads FOR INSERT WITH CHECK (true);

CREATE POLICY "Public read likes" ON public.likes FOR SELECT USING (true);
CREATE POLICY "Public insert likes" ON public.likes FOR INSERT WITH CHECK (true);
CREATE POLICY "Public delete likes" ON public.likes FOR DELETE USING (true);

CREATE POLICY "Public read drop_votes" ON public.drop_votes FOR SELECT USING (true);
CREATE POLICY "Public insert drop_votes" ON public.drop_votes FOR INSERT WITH CHECK (true);
CREATE POLICY "Public delete drop_votes" ON public.drop_votes FOR DELETE USING (true);

CREATE POLICY "Public read merch_requests" ON public.merch_requests FOR SELECT USING (true);
CREATE POLICY "Public insert merch_requests" ON public.merch_requests FOR INSERT WITH CHECK (true);

CREATE POLICY "Public read profiles" ON public.profiles FOR SELECT USING (true);
CREATE POLICY "Public insert profiles" ON public.profiles FOR INSERT WITH CHECK (true);
CREATE POLICY "Public update profiles" ON public.profiles FOR UPDATE USING (true) WITH CHECK (true);

-- Seed initial prompts
INSERT INTO public.prompts (id, code, title, vibe, description, is_featured) VALUES
  ('p01', '#01', 'A leaf shaped like a heart', 'EASY', 'Look under trees, hedges, or sidewalk cracks for a natural heart shape.', true),
  ('p02', '#02', 'Shadow of a fence at 4 PM', 'CHILL', 'Catch long afternoon shadows creating stripes or geometric patterns.', false),
  ('p03', '#03', 'Moss growing on concrete', 'EASY', 'Find tiny green ecosystems reclaiming walls, steps, or damp curbs.', false),
  ('p04', '#04', 'A spiderweb catching morning dew', 'RARE', 'Spot glistening silk threads stretched between branches or railings.', false),
  ('p05', '#05', 'Three different shades of green', 'CHILL', 'Frame one shot that contrasts mint, olive, lime, or deep forest green.', false),
  ('p06', '#06', 'A cloud that looks like an animal', 'CHILL', 'Tilt your head up. Bonus XP for dragons, dogs, or sleepy whales.', false)
ON CONFLICT (id) DO NOTHING;

-- Storage Bucket: journal-photos
INSERT INTO storage.buckets (id, name, public)
VALUES ('journal-photos', 'journal-photos', true)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Public read journal-photos"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'journal-photos');

CREATE POLICY "Public upload journal-photos"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'journal-photos');
