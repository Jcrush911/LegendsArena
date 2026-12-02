// Russian announcer: fixed Russian lines read by the browser's Russian
// speech voice. English recordings are intentionally bypassed so they can
// never play over the localized game.

import { type AnnouncerState, announcerVerdict } from './announcer_policy';
import { cancelSpeech, speakLine, speechBusy } from './announcer_speech';
import { duckMusic } from './music';
import { playSfx } from './sfx';
import { VOICE_LINES, type VoiceLineId } from './voice_lines';

let announcerEnabled = true;
const state: AnnouncerState = { lastId: null, lastAt: 0, busy: false };

function silence(): void {
  cancelSpeech();
}

export function setAnnouncerEnabled(on: boolean): void {
  announcerEnabled = on;
  if (!on) silence();
}

const SHAPES: readonly { duckMs: number; duckDepth: number; impact: number }[] = [
  { duckMs: 300, duckDepth: 0.3, impact: 0 },
  { duckMs: 700, duckDepth: 0.18, impact: 0.8 },
  { duckMs: 1100, duckDepth: 0.08, impact: 1 },
];

export function announceVoice(
  id: VoiceLineId,
  priority = false,
  repeatable = false,
  intensity = 0,
): void {
  if (!announcerEnabled) return;
  const now = performance.now();
  state.busy = speechBusy();
  const verdict = announcerVerdict(state, id, now, priority, repeatable);
  if (verdict === 'drop') return;
  if (verdict === 'interrupt') silence();

  const rung = Math.max(0, Math.min(SHAPES.length - 1, intensity));
  const shape = SHAPES[rung] ?? SHAPES[0];
  if (!shape) return;
  if (shape.impact > 0) playSfx('multikill', shape.impact);

  const text = VOICE_LINES[id];
  if (!speakLine(text, rung)) return;
  duckMusic(600 + text.length * 85 + shape.duckMs, shape.duckDepth);
  state.lastAt = now;
  state.lastId = id;
}
