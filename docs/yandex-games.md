# Yandex Games adaptation

## Platform integration

The browser client has an optional Yandex Games SDK adapter in
`src/platform/yandex.ts`. Outside Yandex-hosted domains, the SDK is skipped
so ordinary local browser development still works.

- Initializes the SDK before the game boot sequence.
- Signals `LoadingAPI.ready()` after the first playable screen is mounted.
- Tracks match activity with `GameplayAPI.start()` and `GameplayAPI.stop()`,
  including platform pause/resume events.
- Requests a fullscreen interstitial only after a completed match when the
  player returns to the menu. It is not requested during combat or when a
  player abandons an unfinished match.
- Synchronizes the player's `loc-settings` snapshot through Yandex Player
  cloud data. The newest timestamp wins when the game starts; settings changes
  are debounced before upload. This includes preferences and remembered
  selections stored by the existing settings module.

The cloud snapshot is intentionally limited to client settings. Competitive
career, currency, collection, accounts, match results and other authoritative
records remain on the game's own server and must not be trusted from client
cloud data.

Official references:
- SDK overview: https://yandex.com/dev/games/doc/en/sdk/sdk-about
- Player cloud data: https://yandex.com/dev/games/doc/en/sdk/sdk-player
- Gameplay and pause events: https://yandex.com/dev/games/doc/en/sdk/sdk-game-events
- Interstitial advertising: https://yandex.com/dev/games/doc/en/sdk/sdk-adv
- Progress-saving requirements: https://yandex.com/dev/games/doc/en/requirements/1/9

## Build and upload

The `Yandex Games package` GitHub Actions workflow runs:

1. `pnpm check`
2. `pnpm test`
3. `pnpm lint`
4. `pnpm build`
5. Packages the contents of `dist/` into `yandex-games.zip`.

The archive is published as the `yandex-games-html5` workflow artifact.
Upload that ZIP in the Yandex Games Developer Console. The built
`index.html` is at the archive root.

## Online multiplayer deployment

The HTML5 archive is only the browser client. This project also has an
authoritative WebSocket/API server (default port 8787). For production online
matches, deploy the server separately with persistent storage, HTTPS/WSS,
environment secrets and the correct allowed-origin configuration. The
client's `/ws` and `/api` routes must be reverse-proxied to that server.
Without this deployment, the offline practice path may run, but a public
5v5 service is not ready.

## Localization

The SDK language is detected at startup from `ysdk.environment.i18n.lang`
(as required by Yandex Games item 2.14), with the browser language used only
outside the platform. The shared UI text helper now has an initial Russian
translation set for common navigation, queue, champion selection and HUD
labels. This is a first localization pass, not a complete translation: many
long descriptions, dynamic messages, account flows, the Academy, chat and
match-result details still need Russian copy and a full screen-by-screen QA
pass. Do not declare Russian as a completed localization in the Yandex draft
until that review is finished.

## Commercial asset review

The repository's source code is MIT-licensed. That license does not
automatically apply to every media file. Review `CREDITS.md` and preserve
each asset's individual terms before commercial publication. In particular,
the Meshy and Tripo entries refer to provider-plan terms; verify the exact
plan and output rights for the assets in this checkout. CC0 assets are the
clearest redistribution subset.
