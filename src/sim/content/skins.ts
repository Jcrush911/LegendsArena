// Champion skins: purely cosmetic appearance variants (CONTEXT.md). Data
// only, zero engine logic and zero gameplay effect; the renderer maps these
// palettes onto the champion silhouettes, and the Policy observation never
// sees them. Index 0 is the default skin: a null body means "use the team
// color", which is how default skins keep team readability. The fourth skin
// of every champion is the same line, Gloamglass: a dark glass body lit from
// within by a bright accent.

export interface SkinDef {
  name: string;
  // Body color, or null for the team color (default skins).
  body: number | null;
  // Head and prop color.
  accent: number;
}

export const SKINS: Readonly<Record<string, readonly SkinDef[]>> = {
  korrath: [
    { name: 'Стандартный', body: null, accent: 0x8f9aa8 },
    { name: 'Лазурный', body: 0x2788c7, accent: 0x9fe4ff },
    { name: 'Изумрудный', body: 0x218c62, accent: 0x9affcf },
    { name: 'Багровый', body: 0x9d3048, accent: 0xffa0b2 },
  ],
  dain: [
    { name: 'Стандартный', body: null, accent: 0xe07a3a },
    { name: 'Лазурный', body: 0x2788c7, accent: 0x9fe4ff },
    { name: 'Изумрудный', body: 0x218c62, accent: 0x9affcf },
    { name: 'Багровый', body: 0x9d3048, accent: 0xffa0b2 },
  ],
  sylra: [
    { name: 'Стандартный', body: null, accent: 0x64c95e },
    { name: 'Лазурный', body: 0x2788c7, accent: 0x9fe4ff },
    { name: 'Изумрудный', body: 0x218c62, accent: 0x9affcf },
    { name: 'Багровый', body: 0x9d3048, accent: 0xffa0b2 },
  ],
  fenn: [
    { name: 'Стандартный', body: null, accent: 0x9a63d8 },
    { name: 'Лазурный', body: 0x2788c7, accent: 0x9fe4ff },
    { name: 'Изумрудный', body: 0x218c62, accent: 0x9affcf },
    { name: 'Багровый', body: 0x9d3048, accent: 0xffa0b2 },
  ],
  elowen: [
    { name: 'Стандартный', body: null, accent: 0xbfe4f0 },
    { name: 'Лазурный', body: 0x2788c7, accent: 0x9fe4ff },
    { name: 'Изумрудный', body: 0x218c62, accent: 0x9affcf },
    { name: 'Багровый', body: 0x9d3048, accent: 0xffa0b2 },
  ],
  vesk: [
    { name: 'Стандартный', body: null, accent: 0xc9b458 },
    { name: 'Лазурный', body: 0x2788c7, accent: 0x9fe4ff },
    { name: 'Изумрудный', body: 0x218c62, accent: 0x9affcf },
    { name: 'Багровый', body: 0x9d3048, accent: 0xffa0b2 },
  ],
  ashvyn: [
    { name: 'Стандартный', body: null, accent: 0x5f5f8a },
    { name: 'Лазурный', body: 0x2788c7, accent: 0x9fe4ff },
    { name: 'Изумрудный', body: 0x218c62, accent: 0x9affcf },
    { name: 'Багровый', body: 0x9d3048, accent: 0xffa0b2 },
  ],
  maera: [
    { name: 'Стандартный', body: null, accent: 0x4fb8c9 },
    { name: 'Лазурный', body: 0x2788c7, accent: 0x9fe4ff },
    { name: 'Изумрудный', body: 0x218c62, accent: 0x9affcf },
    { name: 'Багровый', body: 0x9d3048, accent: 0xffa0b2 },
  ],
  torv: [
    { name: 'Стандартный', body: null, accent: 0xb0733a },
    { name: 'Лазурный', body: 0x2788c7, accent: 0x9fe4ff },
    { name: 'Изумрудный', body: 0x218c62, accent: 0x9affcf },
    { name: 'Багровый', body: 0x9d3048, accent: 0xffa0b2 },
  ],
  rhoka: [
    { name: 'Стандартный', body: null, accent: 0xd85e5e },
    { name: 'Лазурный', body: 0x2788c7, accent: 0x9fe4ff },
    { name: 'Изумрудный', body: 0x218c62, accent: 0x9affcf },
    { name: 'Багровый', body: 0x9d3048, accent: 0xffa0b2 },
  ],
  nisk: [
    { name: 'Стандартный', body: null, accent: 0x9bd64a },
    { name: 'Лазурный', body: 0x2788c7, accent: 0x9fe4ff },
    { name: 'Изумрудный', body: 0x218c62, accent: 0x9affcf },
    { name: 'Багровый', body: 0x9d3048, accent: 0xffa0b2 },
  ],
  ostrand: [
    { name: 'Стандартный', body: null, accent: 0xb83a3a },
    { name: 'Лазурный', body: 0x2788c7, accent: 0x9fe4ff },
    { name: 'Изумрудный', body: 0x218c62, accent: 0x9affcf },
    { name: 'Багровый', body: 0x9d3048, accent: 0xffa0b2 },
  ],
  ysmer: [
    { name: 'Стандартный', body: null, accent: 0xf2b24a },
    { name: 'Лазурный', body: 0x2788c7, accent: 0x9fe4ff },
    { name: 'Изумрудный', body: 0x218c62, accent: 0x9affcf },
    { name: 'Багровый', body: 0x9d3048, accent: 0xffa0b2 },
  ],
};

// Resolves a skin index to a valid SkinDef (unknown champion or out-of-range
// index falls back to the default look).
export function skinOf(championId: string | null, index: number): SkinDef {
  const list = championId ? SKINS[championId] : undefined;
  return list?.[index] ?? list?.[0] ?? { name: 'Стандартный', body: null, accent: 0xffffff };
}

// Clamps a client-supplied skin index to the champion's skin list.
export function clampSkin(championId: string, index: unknown): number {
  const list = SKINS[championId];
  if (!list || typeof index !== 'number' || !Number.isInteger(index)) return 0;
  return index >= 0 && index < list.length ? index : 0;
}
