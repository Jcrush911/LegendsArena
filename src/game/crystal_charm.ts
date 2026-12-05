// Shared cosmetic palette: crystal variants deliberately match profile-frame colors.
export const CRYSTAL_CHARM_VARIANTS = [
  { id: 'bronze', name: 'Бронзовый', color: 0xbd8755, emissive: 0x895126, halo: 0xd6a16a, css: '#bd8755', glow: 'rgba(189,135,85,.48)' },
  { id: 'azure', name: 'Лазурный', color: 0x55b8ef, emissive: 0x167eb8, halo: 0x8bdcff, css: '#55b8ef', glow: 'rgba(85,184,239,.5)' },
  { id: 'emerald', name: 'Изумрудный', color: 0x57d6a0, emissive: 0x168b62, halo: 0x8affc9, css: '#57d6a0', glow: 'rgba(87,214,160,.5)' },
  { id: 'crimson', name: 'Багровый', color: 0xe36b83, emissive: 0xa92f50, halo: 0xff9bb0, css: '#e36b83', glow: 'rgba(227,107,131,.52)' },
  { id: 'royal', name: 'Королевский', color: 0xf0cf70, emissive: 0xb58a28, halo: 0xffe9a6, css: '#f0cf70', glow: 'rgba(240,207,112,.55)' },
] as const;
export type CrystalCharmVariantId = (typeof CRYSTAL_CHARM_VARIANTS)[number]['id'];
export function crystalCharmVariant(id: string | null | undefined) {
  return CRYSTAL_CHARM_VARIANTS.find((variant) => variant.id === id) ?? CRYSTAL_CHARM_VARIANTS[1];
}
