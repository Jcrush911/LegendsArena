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
    title: 'Рейтинг',
    line: 'Публичная очередь. Свободные места занимают боты; рейтинг меняется, только если в каждой команде есть живой игрок.',
    goes: { to: 'mode', mode: 'queue' },
    cta: 'Играть онлайн',
    art: 'ranked',
    accent: '#c9a84a',
    tall: false,
    hero: true,
  },
  {
    id: 'bots',
    title: 'Боты',
    line: 'Выставьте своего бота вместо себя. Составьте ему тактику вместе с тренером, быстро проверьте её в тренировке, а затем выпустите бота в матч и руководите им.',
    goes: { to: 'section', key: 'academy' },
    cta: 'Открыть Академию',
    art: 'bots',
    accent: '#5b9dd9',
    tall: true,
    hero: false,
  },
  {
    id: 'forge',
    title: 'Очередь Кузницы',
    line: 'Очередь для героев, созданных в Кузнице, со своими умениями и отдельным рейтингом. Выберите своего героя или познакомьтесь с творениями других игроков.',
    goes: { to: 'mode', mode: 'forge-queue' },
    cta: 'Играть в очереди Кузницы',
    art: 'forge',
    accent: '#d98a5c',
    tall: true,
    hero: false,
  },
  {
    id: 'lobby',
    title: 'Своя комната',
    line: 'Играйте с друзьями по общему коду. Матчи не влияют на рейтинг.',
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
    line: 'Полный матч 5 на 5 против ботов прямо в этой вкладке, без подключения к сети.',
    goes: { to: 'mode', mode: 'practice' },
    cta: 'Играть без сети',
    art: 'practice',
    accent: '#6fb08a',
    tall: true,
    hero: false,
  },
];

export function tileArtUrl(art: string): string {
  return versioned(`/art/tiles/${art}.webp`);
}
