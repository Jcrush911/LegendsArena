// The battle royale as the front door and the home offer it (ADR 0031):
// its two rule sets, Respawn and One life, each with its name, its line and
// its call, and the 5v5 beside them under the name it keeps there. Pure
// data, no DOM, so a test reads the offer without a browser; ui/landing.ts
// and ui/home_screen.ts draw it.

import { versioned } from '../game/asset_version';
import type { RoyaleCrew, RoyaleVariant } from '../sim/royale/types';

export interface RoyaleMode {
  variant: RoyaleVariant;
  title: string;
  // What the rules are, in a line: said the same on the landing, the home
  // and the quick pick.
  line: string;
  // What its button says where it has one of its own.
  call: string;
}

// The kicker over the two: what they both are.
export const ROYALE_LABEL = 'Королевская битва';

export const RESPAWN_LINE =
  'Пятьдесят героев на маленькой планете, в одиночку или командами. Возвращайтесь через пять секунд после гибели. Побеждает тот, кто набрал больше устранений к исчезновению света.';
export const ONE_LIFE_LINE =
  'Пятьдесят героев, одна жизнь на каждого, в одиночку или командами. Побеждает последний выживший.';

// Respawn first: it is what Play now launches.
export const ROYALE_MODES: readonly RoyaleMode[] = [
  { variant: 'respawn', title: 'Возрождение', line: RESPAWN_LINE, call: 'Играть: Возрождение' },
  { variant: 'one_life', title: 'Одна жизнь', line: ONE_LIFE_LINE, call: 'Играть: Одна жизнь' },
];

export function royaleMode(variant: RoyaleVariant): RoyaleMode {
  return ROYALE_MODES.find((m) => m.variant === variant) ?? ROYALE_MODES[0]!;
}

// The crew sizes either rule set is played in (CONTEXT.md: Crew; ADR 0034),
// Solo first: the quick pick offers them (ui/royale_pick.ts), the joining
// card and the HUD name them.
export interface CrewChoice {
  crew: RoyaleCrew;
  title: string;
  line: string;
}

export const CREW_CHOICES: readonly CrewChoice[] = [
  { crew: 1, title: 'Соло', line: 'Каждый сам за себя: пятьдесят героев.' },
  { crew: 3, title: 'Тройки', line: 'Шестнадцать команд по три героя: общий обзор и счёт.' },
  { crew: 5, title: 'Пятёрки', line: 'Десять команд по пять героев: общий обзор и счёт.' },
];

export function crewChoice(crew: RoyaleCrew | undefined): CrewChoice {
  return CREW_CHOICES.find((c) => c.crew === (crew ?? 1)) ?? CREW_CHOICES[0]!;
}

// The other rule set: what the end screen offers to try next.
export function otherVariant(variant: RoyaleVariant): RoyaleVariant {
  return variant === 'respawn' ? 'one_life' : 'respawn';
}

// The 5v5 on the Star Orchard, as the landing names it now that Play now
// is the battle royale: the game it has always been, as one tile of three.
export const CLASSIC_TITLE = 'Классика 5 на 5';
export const CLASSIC_LINE =
  'Пять на пять в Звёздном саду: три линии, башни и захват Святилища.';

// The Wanderseed's own pictures (public/art/royale/, made from the planet's
// Blender previews, docs/planet.md): the globe seen from orbit, round on a
// transparent rim, for Respawn, and the same globe fallen into the Dusk for
// One life; and a view on the ground behind each, for the home's tiles and
// the landing's banner. Stamped like every public file
// (game/asset_version.ts).
export type RoyaleArt = 'globe' | 'globe_dusk' | 'view' | 'view_dusk';
export const ROYALE_ART: readonly RoyaleArt[] = ['globe', 'globe_dusk', 'view', 'view_dusk'];

export function royaleArtUrl(art: RoyaleArt): string {
  return versioned(`/art/royale/${art}.webp`);
}

// The globe a rule set wears, and the ground under it.
export function globeArt(variant: RoyaleVariant): RoyaleArt {
  return variant === 'one_life' ? 'globe_dusk' : 'globe';
}

export function viewArt(variant: RoyaleVariant): RoyaleArt {
  return variant === 'one_life' ? 'view_dusk' : 'view';
}
