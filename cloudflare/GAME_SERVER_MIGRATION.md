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
- `server/match.ts`, `server/matchmaker.ts`, and `src/net/protocol.ts`
  contain reusable transport-agnostic match logic and the shared wire protocol.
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
2. Extract and test the smallest classic 5v5 path first: identity handoff,
   queue/select messages, match start, client commands, authoritative ticks,
   snapshots, disconnect/rejoin, and match cleanup.
3. Reuse the shared simulation and wire protocol where compatible. Replace
   Node-only persistence and process orchestration with Durable Object storage
   and lifecycle-safe scheduling. Do not emulate `worker_threads`: the
   existing Arena worker-thread runner is a separate feature and must remain
   disabled or be ported explicitly.
4. Preserve authentication semantics: the game socket must validate the
   existing account session (or supported guest ticket) without moving or
   weakening account credentials. The account database must not be duplicated.
5. Add integration tests for two clients, reconnect, invalid messages, match
   completion, and account/shop regression.
6. Only after tests pass, create a separate preview deployment and verify it
   manually. Production `/ws` routing changes only after explicit approval.

## Known blockers to resolve

- The current server process is not a single match loop: `server/main.ts`
  coordinates many services and routes. Porting only a WebSocket echo endpoint
  is not a game-server migration.
- The Arena runner uses `worker_threads`; Cloudflare's Node compatibility
  entry for this module is a stub, not a substitute for a Node worker thread.
- Server account state currently lives in JSON-backed Node stores, while the
  new Cloudflare account API uses SQLite in `GameDatabase`. The migration must
  use one identity/session authority and must not create divergent accounts.
- The client currently routes all `/api/*` requests and `/ws` through one
  optional server origin. Keep account/shop requests on the current Worker and
  route only the game socket to the match-room Durable Object.

## Release rule

Never change `wrangler.jsonc`, the production Worker routes, or the client
socket origin on the production branch as part of an unverified experiment.
