# NexusGG

The competitive Fortnite grind OS: HUD, schedule, AI coach War Room, Lab and Squad. Built with Next.js (App Router), TypeScript, Tailwind v4, Framer Motion, Supabase, Stripe, Claude and ElevenLabs.

**Developed by @SELAHH**

## Run locally

```bash
npm install
cp .env.example .env.local   # every key is optional
npm run dev                  # http://localhost:3000
```

With **no keys at all** the app is fully usable:

| Feature | Without keys |
|---|---|
| Data | Stored in the browser (localStorage) |
| AI coach, VOD analysis, memory synthesis | Built-in simulation engine |
| Voice | Browser `speechSynthesis` |
| Stats | Seeded simulated stats |
| Cosmetics | Bundled fallback list |
| Nexus Pro | Simulated checkout, unlocked locally |

The `X-Nexus-Engine` response header on `/api/coach/chat` shows which engine answered (`claude` or `simulation`).

## Deploy

### 1. Supabase
1. Create a project.
2. Run `supabase/migrations/001_nexusgg_schema.sql` in the SQL editor, or with `supabase db push`. The migration is idempotent.
3. Under **Auth → URL Configuration**, set the Site URL to your domain and add `https://YOUR_DOMAIN/auth/callback` as a redirect URL.
4. (Optional) Enable the Discord and Google providers under **Auth → Providers**.

The migration sets up:

- Tables, indexes and row-level security
- Realtime on `coach_messages`, `coach_memory_profiles`, `daily_grind_logs` and `squad_rosters`
- A 13+ age gate, enforced in the signup trigger and by a check constraint
- The `consume_ai_message` RPC, which holds the free tier to 3 AI messages a day
- A trigger that stops users from granting themselves Pro

### 2. Stripe
1. Copy your secret and publishable keys. Prices are created inline: $9.99/mo or $79.99/yr, with a 7-day trial.
2. Add a webhook endpoint at `https://YOUR_DOMAIN/api/stripe/webhook` for these events:
   - `checkout.session.completed`
   - `customer.subscription.created`
   - `customer.subscription.updated`
   - `customer.subscription.deleted`
3. Put the signing secret in `STRIPE_WEBHOOK_SECRET`. The webhook writes Pro status with `SUPABASE_SERVICE_ROLE_KEY`.

### 3. Vercel
Import the repo and set the variables from `.env.example`:

- `NEXT_PUBLIC_SITE_URL`
- **Supabase:** `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`
- **Claude:** `ANTHROPIC_API_KEY`, plus `ANTHROPIC_MODEL` (optional; the default is `claude-opus-5-5`)
- **ElevenLabs:** `ELEVENLABS_API_KEY`, plus the optional `ELEVENLABS_VOICE_*` voice IDs
- **Stats:** `FORTNITE_API_KEY` (fortnite-api.com), `FORTNITE_TRACKER_API_KEY`
- **Stripe:** `STRIPE_SECRET_KEY`, `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`, `STRIPE_WEBHOOK_SECRET`
- `CRON_SECRET`: Vercel Cron sends this as a Bearer token to `/api/coach/synthesize` once a day at 06:17 UTC (see `vercel.json`; Vercel Hobby allows daily crons only)
- `ANON_DAILY_AI_LIMIT`: Claude calls allowed per IP per day for signed-out users (default 20). After that, signed-out users get the simulation engine.

## Cost guards
- Free accounts get 3 Claude messages a day. When the limit is hit, the paywall opens.
- Demo-mode and signed-out users fall back to the simulation engine instead of paying for Claude calls without limit.
- Demo data is never written to Supabase.

## Scripts
- `npm run dev`
- `npm run build`
- `npm run start`
- `npm run typecheck`

## Notes
- Season wallpapers are generated in the app, not official key art. In Settings you can paste your own image URL for any season.
- Fortnite Tracker power rankings are best-effort, depending on the API key and region.
- Cup calendar dates follow the typical weekly schedule. Check them against Epic's official calendar.
