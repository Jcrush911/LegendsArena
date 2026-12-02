// What the play tiles on the home are (CONTEXT.md: Home): one per way to
// get into a match, in the order they stand. Pure data, no DOM, so a test
// reads the row without a browser; ui/play_tiles.ts draws it.
//
// Each tile wears a painted scene of its own (docs/design/tile-art-prompts.md),
// not a champion's portrait: a tile says what the mode IS, and a champion
// standing in it only says which champion. The file is loaded when it is
// there and the tile falls back to its accent wash otherwise, the same way
// the tier emblem falls back to its CSS banner.

// What pressing a tile does. A mode resolves the home's promise and takes
// the page down; a section opens under the bar and the home stays.
import { versioned } from '../game/asset_version';

export type PlayMode = 'queue' | 'forge-queue' | 'create' | 'practice';
export type TileId = 'ranked' | 'bots' | 'forge' | 'lobby' | 'practice';

export type TileGoes = { to: 'mode'; mode: PlayMode } | { to: 'section'; key: string };

export interface PlayTile {
  id: TileId;
  title: string;
  line: string;
  goes: TileGoes;
  // The words on the tile's pill, or none: the tile itself is the button
  // either way, and the pill only says so louder on the big ones.
  cta: string | null;
  // A tall tile stands the whole height of the row, beside Ranked rather
  // than under it and a little narrower than it. The two modes nothing
  // else in the genre has, Bots and the Forge, are the tall ones: a mode
  // you have to be shown does not read from a strip.
  tall: boolean;
  // Painted behind the tile: /art/tiles/<art>.webp.
  art: string;
  // The wash under the art, and what shows when the file is missing.
  accent: string;
  hero: boolean;
}

export const PLAY_TILES: readonly PlayTile[] = [
  {
    id: 'ranked',
    title: 'Рейтинговая игра',
    line: 'Сражайся онлайн 5 на 5. Победы повышают твой рейтинг.',
    goes: { to: 'mode', mode: 'queue' },
    cta: 'Играть онлайн',
    art: 'ranked',
    accent: '#c9a84a',
    tall: false,
    hero: true,
  },
  {
    id: 'bots',
    title: 'Академия',
    line: 'Создавай и обучай собственных бойцов, проверяй их в тренировочных боях.',
    goes: { to: 'section', key: 'academy' },
    cta: 'Открыть академию',
    art: 'bots',
    accent: '#5b9dd9',
    tall: true,
    hero: false,
  },
  {
    id: 'forge',
    title: 'Арена творцов',
    line: 'The queue for champions built in the Forge, kit and all, on a ladder of its own. Bring yours, or come and meet other people\u2019s.',
    goes: { to: 'mode', mode: 'forge-queue' },
    cta: 'Вступить в бой',
    art: 'forge',
    accent: '#d98a5c',
    tall: true,
    hero: false,
  },
  {
    id: 'lobby',
    title: 'Своя комната',
    line: 'Создай комнату и пригласи друзей по коду. Без влияния на рейтинг.',
    goes: { to: 'mode', mode: 'create' },
    cta: 'Создать комнату',
    art: 'lobby',
    accent: '#8f7ad9',
    tall: true,
    hero: false,
  },
  {
    id: 'practice',
    title: 'Тренировка',
    line: 'Полный бой 5 на 5 против компьютерных соперников.',
    goes: { to: 'mode', mode: 'practice' },
    cta: 'Начать тренировку',
    art: 'practice',
    accent: '#6fb08a',
    tall: true,
    hero: false,
  },
];

export function tileArtUrl(art: string): string {
  return versioned(`/art/tiles/${art}.webp`);
}
