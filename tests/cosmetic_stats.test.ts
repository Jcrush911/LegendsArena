import { describe, expect, it } from 'vitest';
import { CRYSTAL_CHARM_VARIANTS, HERO_GLOW_VARIANTS } from '../src/game/crystal_charm';
import { HERO_ORNAMENT_FAMILIES, HERO_ORNAMENT_VARIANTS } from '../src/game/hero_ornaments';
import { cosmeticStats, cosmeticStatsLabel } from '../src/sim/content/cosmetic_stats';

const score = (id: string) => Object.values(cosmeticStats(null, [id])).reduce((sum, value) => sum + Math.abs(value ?? 0), 0);

describe('equipped cosmetic combat stats', () => {
  it('gives every frame a stat bonus and scales bronze through royal upward', () => {
    const ids = ['frame_bronze', 'frame_azure', 'frame_emerald', 'frame_crimson', 'frame_royal'];
    const values = ids.map((id) => Object.values(cosmeticStats(id)).reduce((sum, value) => sum + Math.abs(value ?? 0), 0));
    expect(values.every((value) => value > 0)).toBe(true);
    for (let i = 1; i < values.length; i++) expect(values[i]).toBeGreaterThan(values[i - 1]!);
  });

  it('gives all five crystal and glow variants increasing bonuses', () => {
    for (const family of [CRYSTAL_CHARM_VARIANTS, HERO_GLOW_VARIANTS]) {
      const values = family.map((item) => score(item.accessoryId));
      expect(values.every((value) => value > 0)).toBe(true);
      for (let i = 1; i < values.length; i++) expect(values[i]).toBeGreaterThan(values[i - 1]!);
    }
  });

  it('gives all six ornament families five increasing stat tiers', () => {
    expect(HERO_ORNAMENT_FAMILIES).toHaveLength(9);
    expect(HERO_ORNAMENT_VARIANTS).toHaveLength(45);
    for (const family of HERO_ORNAMENT_FAMILIES) {
      const values = HERO_ORNAMENT_VARIANTS
        .filter((item) => item.family === family.key)
        .map((item) => score(item.accessoryId));
      expect(values).toHaveLength(5);
      for (let i = 1; i < values.length; i++) expect(values[i]).toBeGreaterThan(values[i - 1]!);
    }
  });

  it('combines equipped frame and one item from each accessory category', () => {
    const result = cosmeticStats('frame_royal', [
      'crystal_charm_royal',
      'hero_glow_royal',
      'hero_wind_compass_royal',
    ]);
    expect(result.hp).toBeGreaterThan(0);
    expect(result.mana).toBeGreaterThan(0);
    expect(result.ap).toBeGreaterThan(0);
    expect(result.critChance).toBeGreaterThan(0);
    expect(result.attackSpeedPct).toBeGreaterThan(0);
    expect(result.magicHastePct).toBeGreaterThan(0);
    expect(cosmeticStats(null, ['hero_crown_royal']).critDamagePct).toBeGreaterThan(0);
  });

  it('gives the Hero Mantle exactly three percent to all combat stats', () => {
    const result = cosmeticStats(null, ['hero_mantle']);
    expect(result.allStatsPct).toBe(0.03);
    expect(cosmeticStats(null, []).allStatsPct).toBe(0);
    expect(cosmeticStatsLabel(null, ['hero_mantle'])).toContain('Все характеристики +3%');
  });

  it('never stacks multiple ornament families from the same category', () => {
    const single = cosmeticStats(null, ['hero_wings_royal']);
    const two = cosmeticStats(null, ['hero_wings_royal', 'hero_crown_royal']);
    expect(two).toEqual(single);
  });

  it('prints localized stat descriptions for the shop', () => {
    expect(cosmeticStatsLabel('frame_royal')).toContain('Здоровье');
    expect(cosmeticStatsLabel(null, ['hero_phoenix_royal'])).toContain('Шанс крит. удара');
  });
});
