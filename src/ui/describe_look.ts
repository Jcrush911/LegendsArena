// A spell look in one readable line, the way describe.ts turns a spec
// into the game's own words: the creator reads what they are about to
// apply without opening the JSON, and the proposal panel stays a card.
// Presentation only; the renderer is the authority on what a look does.

import type { LookBurst, SpellLook } from '../sim/spell_look';
import { t } from './i18n';

function hex(color: number): string {
  return `#${color.toString(16).padStart(6, '0')}`;
}

function burstLine(label: string, b: LookBurst): string {
  const extras: string[] = [];
  if (b.smoke) extras.push('дым');
  if (b.mark && b.mark !== 'none') extras.push(`${t(b.mark)} на земле`);
  if (typeof b.shake === 'number' && b.shake > 0) extras.push('дрожание камеры');
  const tail = extras.length > 0 ? `: ${extras.join(', ')}` : '';
  return `${t(label)}: ${t(b.shape)}${tail}`;
}

// Every part the look declares, in the order the eye meets them: the
// wind-up, the cast, the flight, the landing.
export function describeLook(look: SpellLook | null | undefined): string {
  if (!look) return 'Внешний вид не задан: используются стандартные эффекты умения.';
  const parts: string[] = [];
  if (look.windup) parts.push(`подготавливается движением: ${t(look.windup.motion)}`);
  if (look.cast) parts.push(burstLine('cast', look.cast));
  if (look.projectile) {
    const p = look.projectile;
    const trail = p.trail && p.trail !== 'none' ? ` со следом ${t(p.trail)}` : '';
    const spin = typeof p.spin === 'number' && p.spin !== 0 ? ', вращается' : '';
    parts.push(`снаряд: ${t(p.body)}${trail}${spin}`);
  }
  if (look.zone) {
    const z = look.zone;
    const motion = z.motion && z.motion !== 'still' ? `, ${t(z.motion)}` : '';
    parts.push(`область: ${t(z.floor)}${z.edge ? `, край: ${t(z.edge)}` : ''}${motion}`);
  }
  if (look.impact) parts.push(burstLine('Удар', look.impact));
  if (look.detonate) parts.push(burstLine('Взрыв', look.detonate));
  if (look.palette) parts.push(`цвет ${hex(look.palette.main)}, свечение ${hex(look.palette.glow)}`);
  if (parts.length === 0) return 'Пустой внешний вид: используются стандартные эффекты умения.';
  return `${parts.join('; ')}.`;
}
