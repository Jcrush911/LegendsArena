# Cloudflare migration (first stage)

This branch adds a Cloudflare Worker for persistent account login and the Arena cosmetic shop, backed by a SQLite Durable Object. It also serves the Vite-built game from the same origin, so the existing relative `/api/*` requests and HttpOnly session cookie remain same-origin.

## Important scope

The existing authoritative Node.js game server (`server/main.ts`) is NOT ported by this first stage. It uses Node filesystem APIs, a `ws` WebSocket server and worker threads for match simulation. This Worker currently implements account registration/login, sessions, `/api/me`, logout, and the profile-frame shop endpoints. The real-time match server needs a separate migration before online multiplayer can run entirely on Cloudflare.

## Free-tier notes

The Worker uses one SQLite-backed Durable Object. Cloudflare's free Workers plan currently includes up to 100,000 Worker requests/day and Durable Objects have their own daily request/compute and 5 GB SQLite storage allowances. Exceeding free limits can stop further operations until reset; this is not an unlimited game server.

## Deploy

1. Create a Cloudflare account and open Workers & Pages.
2. Create an API token with permission to deploy Workers and manage Workers resources. Keep it private.
3. In GitHub repository Settings → Secrets and variables → Actions, add repository secrets:
   - `CLOUDFLARE_API_TOKEN`
   - `CLOUDFLARE_ACCOUNT_ID`
4. Open Actions → “Deploy Legends Arena to Cloudflare” → Run workflow.
5. After a successful deployment, open the `workers.dev` URL shown in the run log. Do not change the GitHub Pages site until this URL has been tested.

The Worker initializes its SQLite tables automatically on first request. No D1 database needs to be created manually.

## Account rules

Names are 3–16 ASCII letters/digits/underscore/hyphen; passwords are 8–200 characters. Passwords are PBKDF2-SHA-256 hashes with per-account random salts. Session IDs are opaque random tokens stored server-side and issued in Secure, HttpOnly, SameSite=Lax cookies. New accounts start with zero Arena crystals; the server, not the client, owns item prices and debits.
