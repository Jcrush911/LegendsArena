// Six universal accessory families, each available in the five established frame colors.
export const ACCESSORY_PALETTES = [
  { id:'bronze', name:'Бронзовый', color:0xbd8755, emissive:0x895126, halo:0xd6a16a, css:'#bd8755', glow:'rgba(189,135,85,.48)' },
  { id:'azure', name:'Лазурный', color:0x55b8ef, emissive:0x167eb8, halo:0x8bdcff, css:'#55b8ef', glow:'rgba(85,184,239,.5)' },
  { id:'emerald', name:'Изумрудный', color:0x57d6a0, emissive:0x168b62, halo:0x8affc9, css:'#57d6a0', glow:'rgba(87,214,160,.5)' },
  { id:'crimson', name:'Багровый', color:0xe36b83, emissive:0xa92f50, halo:0xff9bb0, css:'#e36b83', glow:'rgba(227,107,131,.52)' },
  { id:'royal', name:'Королевский', color:0xf0cf70, emissive:0xb58a28, halo:0xffe9a6, css:'#f0cf70', glow:'rgba(240,207,112,.55)' },
] as const;
export const HERO_ORNAMENT_FAMILIES = [
  { key:'wings', title:'Крылья стража', description:'Небольшие декоративные крылья за спиной героя.', icon:'🪽' },
  { key:'crown', title:'Корона чемпиона', description:'Парящая корона с ярким центральным камнем.', icon:'♛' },
  { key:'pauldron', title:'Наплечник титана', description:'Магический наплечник на одном плече.', icon:'🛡' },
  { key:'cape', title:'Эфирный плащ', description:'Полупрозрачный плащ, слегка колышущийся при движении.', icon:'◈' },
  { key:'runes', title:'Рунический круг', description:'Тонкие руны вращаются вокруг ног героя.', icon:'ᚱ' },
  { key:'phoenix', title:'След феникса', description:'Короткий цветной шлейф за героем во время движения.', icon:'✦' },
  { key:'dragon_eye', title:'Око дракона', description:'Парящая магическая сфера с вращающимся зрачком и тонким световым кольцом.', icon:'◉' },
  { key:'bastion', title:'Щит бастиона', description:'Небольшой парящий щит с сияющим центральным кристаллом.', icon:'⬟' },
  { key:'wind_compass', title:'Компас ветров', description:'Звёздный компас с вращающимися кольцами и светящимися указателями.', icon:'✥' },
] as const;
export const HERO_ORNAMENT_VARIANTS = HERO_ORNAMENT_FAMILIES.flatMap((family) =>
  ACCESSORY_PALETTES.map((palette) => ({
    id: family.key + '_' + palette.id,
    accessoryId: 'hero_' + family.key + '_' + palette.id,
    family: family.key,
    title: family.title,
    description: family.description,
    icon: family.icon,
    color: palette.color,
    emissive: palette.emissive,
    halo: palette.halo,
    css: palette.css,
    glow: palette.glow,
    tier: palette.name,
  })),
);
export function heroOrnamentVariant(id: string | null | undefined) {
  return HERO_ORNAMENT_VARIANTS.find((variant) => variant.accessoryId === id || variant.id === id) ?? null;
}
