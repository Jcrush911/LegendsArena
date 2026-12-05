// Five separately owned universal accessories. Palette matches the profile-frame tiers.
export const CRYSTAL_CHARM_VARIANTS = [
  { id: 'bronze', accessoryId: 'crystal_charm_bronze', name: 'Бронзовый', color: 0xbd8755, emissive: 0x895126, halo: 0xd6a16a, css: '#bd8755', glow: 'rgba(189,135,85,.48)' },
  { id: 'azure', accessoryId: 'crystal_charm_azure', name: 'Лазурный', color: 0x55b8ef, emissive: 0x167eb8, halo: 0x8bdcff, css: '#55b8ef', glow: 'rgba(85,184,239,.5)' },
  { id: 'emerald', accessoryId: 'crystal_charm_emerald', name: 'Изумрудный', color: 0x57d6a0, emissive: 0x168b62, halo: 0x8affc9, css: '#57d6a0', glow: 'rgba(87,214,160,.5)' },
  { id: 'crimson', accessoryId: 'crystal_charm_crimson', name: 'Багровый', color: 0xe36b83, emissive: 0xa92f50, halo: 0xff9bb0, css: '#e36b83', glow: 'rgba(227,107,131,.52)' },
  { id: 'royal', accessoryId: 'crystal_charm_royal', name: 'Королевский', color: 0xf0cf70, emissive: 0xb58a28, halo: 0xffe9a6, css: '#f0cf70', glow: 'rgba(240,207,112,.55)' },
] as const;
export type CrystalCharmVariantId = (typeof CRYSTAL_CHARM_VARIANTS)[number]['id'];
export type CrystalCharmAccessoryId = (typeof CRYSTAL_CHARM_VARIANTS)[number]['accessoryId'];
export function crystalCharmVariant(id: string | null | undefined) {
  return CRYSTAL_CHARM_VARIANTS.find((variant) => variant.accessoryId === id || variant.id === id) ?? null;
}

export const HERO_GLOW_VARIANTS = [
  { id: 'bronze', accessoryId: 'hero_glow_bronze', name: 'Бронзовое', color: 0xbd8755, halo: 0xd6a16a, css: '#bd8755', glow: 'rgba(189,135,85,.55)' },
  { id: 'azure', accessoryId: 'hero_glow_azure', name: 'Лазурное', color: 0x55b8ef, halo: 0x8bdcff, css: '#55b8ef', glow: 'rgba(85,184,239,.58)' },
  { id: 'emerald', accessoryId: 'hero_glow_emerald', name: 'Изумрудное', color: 0x57d6a0, halo: 0x8affc9, css: '#57d6a0', glow: 'rgba(87,214,160,.58)' },
  { id: 'crimson', accessoryId: 'hero_glow_crimson', name: 'Багровое', color: 0xe36b83, halo: 0xff9bb0, css: '#e36b83', glow: 'rgba(227,107,131,.6)' },
  { id: 'royal', accessoryId: 'hero_glow_royal', name: 'Королевское', color: 0xf0cf70, halo: 0xffe9a6, css: '#f0cf70', glow: 'rgba(240,207,112,.62)' },
] as const;
export function heroGlowVariant(id: string | null | undefined) {
  return HERO_GLOW_VARIANTS.find((variant) => variant.accessoryId === id || variant.id === id) ?? null;
}
