// What a match waits for before it is shown: every champion model the match
// can put on the field, and the authored spell effects. A match starts when
// everything is loaded, so nobody ever plays, or plays against, the
// procedural figure that stands in for a model while it downloads. The
// renderer still fails soft on a model that never loads (the figure stays,
// the match plays), so this resolves on every answer, loaded or not: it
// only ever waits, never blocks.

import { preloadElowenEffects } from '../vfx/elowen_fx';
import { preloadSylraEffects } from '../vfx/sylra_fx';
import { preloadChampionAssets, whenChampionTemplateReady } from './assets';
import { forgedChampionTemplate } from './forged';
import { CHAMPION_VISUALS } from './manifest';

// The models a match may need: the whole roster (a 5v5 on the fill draws
// on nearly all of it, and the rest is already coming for the next match)
// plus the forged champions this match brought, once each.
export function matchModelIds(forgedIds: readonly string[] = []): string[] {
  const ids = new Set<string>(Object.keys(CHAMPION_VISUALS));
  for (const id of forgedIds) ids.add(id);
  return [...ids];
}

export type ModelProgress = (loaded: number, total: number) => void;
// A broken or stalled asset request must never hold a whole match at the
// loading card forever. The renderer keeps its procedural figure when a
// model misses this deadline, so the match can still begin.
const ASSET_WAIT_LIMIT_MS = 15_000;

async function settleAsset<T>(work: Promise<T>, label: string): Promise<T | undefined> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      work,
      new Promise<undefined>((resolve) => {
        timer = setTimeout(() => {
          console.warn(`Champion asset timed out after ${ASSET_WAIT_LIMIT_MS}ms: ${label}`);
          resolve(undefined);
        }, ASSET_WAIT_LIMIT_MS);
      }),
    ]);
  } catch (err) {
    console.warn(`Champion asset failed: ${label}`, err);
    return undefined;
  } finally {
    if (timer !== undefined) clearTimeout(timer);
  }
}


export async function whenChampionModelsReady(
  forgedIds: readonly string[] = [],
  onProgress?: ModelProgress,
): Promise<void> {
  // Idempotent: the home, the select screen or a renderer usually started
  // the downloads long before this; a host that reached here first starts
  // them now.
  preloadChampionAssets();
  const ids = matchModelIds(forgedIds);
  let loaded = 0;
  onProgress?.(loaded, ids.length);
  const one = async (id: string): Promise<void> => {
    await settleAsset(
      (async () => {
        (await whenChampionTemplateReady(id)) ?? (await forgedChampionTemplate(id));
      })(),
      id,
    );
    // Fail-soft, like the renderer: the figure stands in for a missing model.
    loaded++;
    onProgress?.(loaded, ids.length);
  };
  await Promise.all([
    ...ids.map(one),
    settleAsset(preloadSylraEffects(), 'Sylra spell effects'),
    settleAsset(preloadElowenEffects(), 'Elowen spell effects'),
  ]);
}
