# Cloudflare game-server migration (experimental)

## Safety boundary

This work lives only on `cloudflare-game-server-experiment`, branched from
`cloudflare-migration`. It must not be merged into `main` or deployed to the
production Worker until the migration is complete and verified. The currently
published game, account API, registration, sessions, and cosmetic shop remain
unchanged.

## Current architecture

- `cloudflare/worker.ts` owns account registration, login, sessions, and the
  cosmetic shop through the existing `GameDatabase` Durable Object.
- `server/main.ts` is a large Node.js application. It owns HTTP routes,
  account/session state, static-file delivery, queues, lobbies, classic matches,
  battle royale, Thornfray, replay storage, generation services, and the
  authoritative WebSocket endpoint.
- `server/match.ts` exports a reusable `Match` class. Its public seam includes `tick()`, `handleCommand(clientId, msg)`, `buildSnapshotFor(clientId)`, `handleDisconnect()`, and `restorePlayer()`. It builds the simulation through the shared `buildMatchSim()` path in `src/net/replay.ts`, so the existing match rules and replay construction can remain the source of truth.
- `src/net/protocol.ts` is the shared client/server wire protocol. The Worker room should speak this protocol rather than invent a second client protocol.
- The current client defaults its WebSocket to the site origin. The production
  Cloudflare Worker does not yet implement the game's `/ws` protocol, which is
  why account registration can work while joining a match fails.

## Cloudflare target

Use a separate Durable Object class for each live match/room, with hibernatable
WebSockets. Keep `GameDatabase` and all existing account/shop routes intact.
The Worker should route only the game socket path to the room object. The room
object must own authoritative match state and serialize writes/ticks; it must
not rely on process-global state shared between Worker isolates.

## Migration order

1. Keep production routing untouched; add the new match-room implementation
   only on this experimental branch.
2. First run a compatibility/bundle test that imports the existing `Match`
   and simulation modules in the Workers runtime. Measure bundle size and
   Worker CPU/memory behavior before adding matchmaking.
3. Extract and test the smallest classic 5v5 path: identity handoff,
   queue/select messages, match start, client commands, authoritative ticks,
   snapshots, disconnect/rejoin, and match cleanup.
3. Reuse the shared simulation and wire protocol where compatible. Replace
   Node-only persistence and process orchestration with Durable Object storage
   and lifecycle-safe scheduling. Do not emulate `worker_threads`: the
   existing Arena worker-thread runner is a separate feature and must remain
   disabled or be ported explicitly.
5. Preserve authentication semantics: the game socket must validate the
   existing account session (or supported guest ticket) without moving or
   weakening account credentials. The account database must not be duplicated.
6. Add integration tests for two clients, reconnect, invalid messages, match
   completion, and account/shop regression.
7. Only after tests pass, create a separate preview deployment and verify it
   manually. Production `/ws` routing changes only after explicit approval.

## Known blockers to resolve

- The current server process is not a single match loop: `server/main.ts`
  coordinates many services and routes. Porting only a WebSocket echo endpoint
  is not a game-server migration.
- The Arena runner uses `worker_threads`; Cloudflare's Node compatibility
  entry for this module is a stub, not a substitute for a Node worker thread.
- `Match.tick()` itself advances the full simulation, but the existing 20 Hz
  cadence is driven by a process-level timer in `server/main.ts`. A Durable
  Object timer strategy must be proven under real Worker limits before this
  is considered viable; a WebSocket handshake or a few successful ticks is
  not enough.
- Server account state currently lives in JSON-backed Node stores, while the
  new Cloudflare account API uses SQLite in `GameDatabase`. The migration must
  use one identity/session authority and must not create divergent accounts.
- The client currently routes all `/api/*` requests and `/ws` through one
  optional server origin. Keep account/shop requests on the current Worker and
  route only the game socket to the match-room Durable Object.

## Release rule

Never change `wrangler.jsonc`, the production Worker routes, or the client
socket origin on the production branch as part of an unverified experiment.


## Production Match core extraction (2026-12-03)

- The authoritative class implementation now lives in `server/match_core.ts`.
  It receives a `StarOrchard` map as an explicit constructor dependency and
  no longer imports the Node filesystem-backed `server/star_orchard.ts`.
- `server/match.ts` remains the Node adapter and preserves the existing
  `new Match(seed, picks)` call shape for the Node server and test suite.
- `cloudflare/match_core_probe.ts` constructs that production Match class
  with the actual Star Orchard assets and exercises 10 player seats, 100
  authoritative ticks, per-player snapshots, and the production scoreboard.
- The isolated preview exposes `GET /match-core-test`. This is a compatibility
  milestone only: it does not yet provide authenticated player sockets,
  matchmaking, a persistent 20 Hz live match loop, or production deployment.
  Those remain release blockers.


## Authenticated playable preview (2026-12-03)

- The isolated Worker now serves the built browser client at `/` and
  forwards `/api/*` to its own `GameDatabase` Durable Object. Preview
  accounts are intentionally separate from production accounts.
- `/ws` is routed to `LiveMatchRoom`, which validates the preview session
  against that same account database before accepting a socket.
- The first queued player opens the champion-select phase for a 5v5 `Match`
  with house-bot backfill. Other players can join before lock-in or take open
  bot seats after the match starts. The room
  streams production `Match.buildSnapshotFor()` snapshots at 20 Hz and
  forwards movement, attacks, casts, skills, chat and pings through the
  production match command path. Disconnects become bot-controlled seats;
  a reconnect reservation is held in the room while it remains alive.
- The deployment smoke test passed on the isolated preview: the browser root
  returns HTML; two separately registered accounts selected Fenn and Korrath,
  the server confirmed both lock-ins, placed them on opposing teams, sent
  authoritative snapshots, and acknowledged a movement order through the
  production Match instance.
- This is now a playable preview, not a production release. It has a short
  champion-select window, validates champion/sigils/skin/lane picks, balances
  human seats across teams, and fills remaining seats with bots. The public
  room is single-match and resets after an idle reconnect grace period; match
  state and reconnect reservations remain in memory. Durable multi-room
  matchmaking, ratings/results/replay persistence, and production
  account/session integration remain to be completed. No production Worker
  or `main` branch route was changed.


### Authoritative ability verification

- The 10-client protocol harness now runs through `server/Match`, not the
  former direct-simulation test adapter.
- The QWER smoke test routes through `Match.handleCommand` and uses an
  explicit designated test seat. It passed with 10 connected clients: that
  one hero learned Q/W/E/R and all four cast events were observed.
- The playable preview now uses the existing champion-select UI, with bot
  backfill; a smoke test confirms two human accounts lock picks and start on
  opposing teams. Durable multi-room queueing, match-result/rating persistence,
  and recovery after a Durable Object restart are still outstanding.
