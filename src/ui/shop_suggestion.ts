// The item the shop lights for the player (ui/hud.ts): the next step of the
// build the house bots follow for the champion's role (src/sim/playbook/
// kit.ts), so a player who does not know the items yet buys what a bot of
// that champion would, and the first steps can point at it
// (ui/first_steps.ts). Null when the build has nothing to buy next, or
// would have to sell first to buy it.

import { CHAMPIONS } from '../sim/content/champions';
import { ITEMS } from '../sim/content/items';
import { nextKitStep, roleBuild } from '../sim/playbook/kit';

export function suggestedItem(championId: string | null, bag: readonly string[]): string | null {
  const step = nextKitStep(roleBuild(championId), bag, Number.POSITIVE_INFINITY);
  return step?.kind === 'buy' ? step.itemId : null;
}


const ROLE_LABELS: Readonly<Record<string, string>> = {
  Marksman: 'Стрелок',
  Assassin: 'Убийца',
  Skirmisher: 'Боец',
  Mage: 'Маг',
  Battlemage: 'Боевой маг',
  Tank: 'Танк',
  Fighter: 'Воин',
  Support: 'Поддержка',
};

export interface ShopRecommendations {
  role: string;
  nextItemId: string | null;
  itemIds: string[];
}

// A short, champion-role-specific shopping path for the shop's top panel.
// The immediate recipe step comes first; the following slots show the
// core items the champion's role build is working toward.
export function shopRecommendations(
  championId: string | null,
  bag: readonly string[],
): ShopRecommendations {
  const role = championId ? CHAMPIONS[championId]?.role : undefined;
  const nextItemId = suggestedItem(championId, bag);
  const core = roleBuild(championId).filter((id) => ITEMS[id] !== undefined).slice(0, 4);
  const itemIds = [...new Set([...(nextItemId ? [nextItemId] : []), ...core])].slice(0, 4);
  return { role: role ? (ROLE_LABELS[role] ?? role) : 'Универсальная сборка', nextItemId, itemIds };
}
