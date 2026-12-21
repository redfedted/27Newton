# 27 NEWTON — Nature Photo Journal (Next.js + Tailwind + Supabase PWA)

A minimal nature-awareness photo journal and custom merch studio built with **Next.js (App Router)**, **Tailwind CSS**, **Supabase**, and **PWA** support.

## Design System
- **Colors**: Crisp White (`#FFFFFF`), Electric Cobalt (`#0000FF`), Ice Blue (`#EEF2FF`)
- **Typography**: `Micro 5` (27 NEWTON logo), `Cal Sans` (headings & card titles), `Space Mono` (labels, pills, buttons, subtext)

## Setup

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Configure Supabase (optional — falls back to `localStorage` if not set)**:
   - Copy `.env.local.example` to `.env.local` and fill in your Supabase project URL and anon key.
   - Run [`supabase/schema.sql`](supabase/schema.sql) in your Supabase SQL Editor to create the `prompts`, `uploads`, `likes`, `drop_votes`, and `merch_requests` tables, seed the 6 prompts, and configure the `journal-photos` Storage bucket.

3. **Run locally**:
   ```bash
   npm run dev
   ```
