// The announcer's lines, data-as-code: every sentence the voice can say,
// keyed by the event that says it. The clips under public/voice/ are
// rendered from this table by scripts/build_voice.mjs, one file per key,
// and announcer.ts plays them by key; the text is also what the speech
// synthesis fallback reads while a clip is missing. Nothing here is built
// at runtime: the voice never names a champion or a player (playtest
// round 3: ten invented names read aloud is noise, and the line runs long
// enough to still be talking over the next fight), so every line is fixed
// and is recorded once.

import { versioned } from './asset_version';

export const VOICE_LINES = {
  first_blood: 'Первая кровь!',
  self_slain: 'Вы погибли',
  self_kill: 'Вы уничтожили врага!',
  double_kill: 'Двойное убийство!',
  triple_kill: 'Тройное убийство!',
  rampage: 'Неудержимый!',
  enemy_slain: 'Враг уничтожен',
  ally_slain: 'Союзник погиб',
  minions_spawned: 'Миньоны вышли на линии',
  tower_fallen: 'Башня разрушена',
  warden_awoken: 'Страж пробудился!',
  boon_ours: 'Ваша команда получила усиление!',
  boon_theirs: 'Вражеская команда получила усиление',
  pyrefang_risen: 'Пламенный клык появился!',
  voidmaul_risen: 'Пустотный молот появился!',
  favor_ours: 'Ваша команда получила благословение!',
  favor_theirs: 'Вражеская команда получила благословение',
  pyrefang_ascendant_risen: 'Вознесённый Пламенный клык появился!',
  voidmaul_ascendant_risen: 'Вознесённый Пустотный молот появился!',
  wrath_ours: 'Ваша команда владеет Гневом!',
  wrath_theirs: 'Враг владеет Гневом',
  victory: 'Победа!',
  defeat: 'Поражение',
} as const;

export type VoiceLineId = keyof typeof VOICE_LINES;

export const VOICE_LINE_IDS = Object.keys(VOICE_LINES) as readonly VoiceLineId[];

// Lines written before their clips (docs/plan-rings.md): the browser's
// speech synthesis reads them until scripts/build_voice.mjs renders them
// with the maintainer's key. tests/voice_bank.test.ts tolerates a missing
// clip for these only, and refuses a clip that has landed while its line
// still sits here, so the list is meant to empty.
export const PENDING_VOICE_LINES: readonly VoiceLineId[] = [
  'pyrefang_risen',
  'voidmaul_risen',
  'favor_ours',
  'favor_theirs',
  'pyrefang_ascendant_risen',
  'voidmaul_ascendant_risen',
  'wrath_ours',
  'wrath_theirs',
];

export const RECORDED_VOICE_LINE_IDS: readonly VoiceLineId[] = VOICE_LINE_IDS.filter(
  (id) => !PENDING_VOICE_LINES.includes(id),
);

// Where a rendered clip is served from (public/voice/, tracked with git-lfs).
export function voiceClipUrl(id: VoiceLineId): string {
  return versioned(`/voice/${id}.mp3`);
}
