// Node-server adapter for the runtime-neutral authoritative match core.
// Cloudflare imports match_core.ts directly and supplies its asset-loaded map.
import { Match as MatchCore, type MatchPick } from './match_core';
import { starOrchard } from './star_orchard';
export * from './match_core';

export class Match extends MatchCore {
  constructor(seed: number, picks: readonly MatchPick[]) {
    super(seed, picks, starOrchard());
  }
}
