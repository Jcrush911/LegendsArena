# Yandex Games adaptation

## Current integration

- Loads the official Yandex Games SDK from the platform-relative `/sdk.js` path on Yandex hosts. Local development remains SDK-free.
- Calls `LoadingAPI.ready()` when the first playable landing/home screen is mounted.
- Marks live matches with `GameplayAPI.start()` and `GameplayAPI.stop()`, including platform pause/resume events.
- Requests fullscreen interstitial ads only after a match has ended and the player returns to the menu. No ad is requested during combat.
- Exposes a guarded Player API adapter for future cloud-save integration.

Official platform references:
- https://yandex.com/dev/games/doc/en/sdk/sdk-about
- https://yandex.com/dev/games/doc/en/sdk/sdk-game-events
- https://yandex.com/dev/games/doc/en/sdk/sdk-adv
- https://yandex.com/dev/games/doc/en/sdk/sdk-player

## Build

The `Yandex Games package` GitHub Actions workflow runs checks and creates
`yandex-games.zip`. The archive contains the Vite build with `index.html`
at its root and can be uploaded to the Yandex Games Developer Console.

## Important deployment limitation

This repository also contains an authoritative WebSocket/API server. The
static HTML5 archive alone does not host that server. If the online queue,
accounts, lobbies, career data and multiplayer are to work in production,
the server must be deployed separately with HTTPS/WSS and the correct
allowed-origin configuration. Without that deployment, the browser build
can still enter its offline practice path, but it is not a complete online
MOBA service.

## Commercial asset review

The source code is MIT-licensed. Do not assume every media file is MIT:
see `CREDITS.md`. CC0 assets are the clearest commercial-use subset.
Some Meshy/Tripo/generated assets are listed under provider-plan terms and
must be checked against the exact account plan and applicable terms before
commercial release. Keep this distinction when preparing the final upload.
