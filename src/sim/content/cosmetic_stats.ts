// Small, additive bonuses for equipped profile cosmetics.
// The server copies these IDs into the match pick; the sim applies the
// resolved values to the champion. Cosmetics never grant stats from ownership alone.
import type { ItemStats } from './items';

export type CosmeticTier = 'bronze' | 'azure' | 'emerald' | 'crimson' | 'royal';

const TIER_SCALE: Readonly<Record<CosmeticTier, number>> = {
  bronze: 1,
  azure: 1.25,
  emerald: 1.5,
  crimson: 1.75,
  royal: 2,
};

type StatKey = keyof ItemStats;
type StatSeed = Partial<Record<StatKey, number>>;

const FRAMES: Readonly<Record<string, StatSeed>> = {
  frame_bronze: { hp: 5, armor: 0.5, mr: 0.5 },
  frame_azure: { hp: 5, armor: 0.5, mr: 0.5 },
  frame_emerald: { hp: 5, armor: 0.5, mr: 0.5 },
  frame_crimson: { hp: 5, armor: 0.5, mr: 0.5 },
  frame_royal: { hp: 5, armor: 0.5, mr: 0.5 },
};

const FAMILIES: Readonly<Record<string, StatSeed>> = {
  crystal_charm: { mana: 8, ap: 1, magicHastePct: 0.005 },
  hero_glow: { hp: 6, mr: 0.5, hpRegen: 0.1 },
  hero_wings: { moveSpeed: 0.025, attackSpeedPct: 0.01 },
  hero_crown: { ap: 1, critChance: 0.003, critDamagePct: 0.01 },
  hero_pauldron: { hp: 6, armor: 1, mr: 0.5 },
  hero_cape: { hp: 8, mr: 1, mana: 4 },
  hero_runes: { mana: 8, ap: 0.75, magicHastePct: 0.0075 },
  hero_phoenix: { ad: 1, critChance: 0.004, attackSpeedPct: 0.01 },
  hero_dragon_eye: { mana: 5, manaRegen: 0.12, ap: 0.8, magicHastePct: 0.004 },
  hero_bastion: { hp: 9, armor: 1, mr: 1 },
  hero_wind_compass: { moveSpeed: 0.02, attackSpeedPct: 0.008, critChance: 0.0025 },
};

function tierOf(id: string): CosmeticTier | null {
  const tier = id.slice(id.lastIndexOf('_') + 1);
  return tier === 'bronze' || tier === 'azure' || tier === 'emerald' ||
    tier === 'crimson' || tier === 'royal' ? tier : null;
}

function familyOf(id: string): string | null {
  if (id.startsWith('crystal_charm_')) return 'crystal_charm';
  if (id.startsWith('hero_glow_')) return 'hero_glow';
  if (id.startsWith('hero_wings_')) return 'hero_wings';
  if (id.startsWith('hero_crown_')) return 'hero_crown';
  if (id.startsWith('hero_pauldron_')) return 'hero_pauldron';
  if (id.startsWith('hero_cape_')) return 'hero_cape';
  if (id.startsWith('hero_runes_')) return 'hero_runes';
  if (id.startsWith('hero_phoenix_')) return 'hero_phoenix';
  if (id.startsWith('hero_dragon_eye_')) return 'hero_dragon_eye';
  if (id.startsWith('hero_bastion_')) return 'hero_bastion';
  if (id.startsWith('hero_wind_compass_')) return 'hero_wind_compass';
  return null;
}

export function cosmeticStats(frameId: string | null | undefined, accessoryIds: readonly string[] = []): ItemStats {
  const total: Record<StatKey, number> = {
    hp: 0, mana: 0, ad: 0, ap: 0, armor: 0, mr: 0,
    attackSpeedPct: 0, moveSpeed: 0, armorPen: 0, mrPen: 0,
    armorPenPct: 0, mrPenPct: 0, hpRegen: 0, manaRegen: 0,
    critChance: 0, critDamagePct: 0, magicHastePct: 0, allStatsPct: 0,
  };
  const add = (seed: StatSeed, scale: number) => {
    for (const key of Object.keys(total) as StatKey[]) total[key] += (seed[key] ?? 0) * scale;
  };
  if (frameId && FRAMES[frameId]) add(FRAMES[frameId]!, TIER_SCALE[tierOf(frameId) ?? 'bronze']);
  // The server enforces one item per category. De-duplicate defensively so
  // malformed or old account data cannot stack two items from one category.
  const seen = new Set<string>();
  for (const id of accessoryIds) {
    if (id === 'hero_mantle') { total.allStatsPct = 0.03; continue; }
    const family = familyOf(id);
    const tier = tierOf(id);
    const category = family === 'crystal_charm' ? 'charm' : family === 'hero_glow' ? 'glow' : 'ornament';
    if (!family || !tier || seen.has(category)) continue;
    seen.add(category);
    const seed = FAMILIES[family];
    if (seed) add(seed, TIER_SCALE[tier]);
  }
  return total;
}

export function cosmeticStatsLabel(frameId: string | null | undefined, accessoryIds: readonly string[] = []): string {
  const stats = cosmeticStats(frameId, accessoryIds);
  const rows: [keyof ItemStats, string, boolean][] = [
    ['hp', 'Здоровье', false], ['mana', 'Мана', false],
    ['ad', 'Физ. атака', false], ['ap', 'Маг. атака', false],
    ['armor', 'Физ. защита', false], ['mr', 'Маг. защита', false],
    ['hpRegen', 'Реген. HP/с', false], ['manaRegen', 'Реген. MP/с', false],
    ['attackSpeedPct', 'Скорость физ. атаки', true],
    ['magicHastePct', 'Перезарядка магии', true],
    ['critChance', 'Шанс крит. удара', true],
    ['critDamagePct', 'Сила крит. удара', true],
    ['moveSpeed', 'Скорость передвижения', false],
  ];
  const mantle = stats.allStatsPct ? 'Все характеристики +3%' : '';
  const details = rows
    .filter(([key]) => (stats[key] ?? 0) !== 0)
    .map(([key, label, percent]) => {
      const value = stats[key] ?? 0;
      const shown = percent ? `+${(value * 100).toFixed(1)}%` : `+${Number(value.toFixed(2))}`;
      return `${label} ${shown}`;
    })
    .join(' · ');
  return [mantle, details].filter(Boolean).join(' · ');
}
