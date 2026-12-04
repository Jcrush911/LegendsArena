// Generates ability, sigil, and item descriptions from the data-as-code
// records THEMSELVES, so a tooltip can never drift from the live mechanics
// (the world-of-claudecraft tooltip rule). kits-v2 raised the bar from
// keyword dumps to full sentences with the genre's color language: values
// are wrapped in the classes of ui/rich_text.ts (physical red, magic blue,
// true white, healing green, shields teal, crowd control gold). The lines
// are trusted generated HTML, rendered via setRichLine / the tooltip layer.

import type { AbilityDef, CastSpec } from '../sim/combat/casting';
import type { EffectPredicate, EffectSpec } from '../sim/combat/effects';
import { ITEM_PASSIVES } from '../sim/content/item_passives';
import { ITEMS, type ItemDef, type ItemStats } from '../sim/content/items';
import type { SigilDef } from '../sim/content/sigils';
import type { AbilityKey } from '../sim/types';
import { t } from './i18n';

const pct = (v: number): string => `${Math.round(v * 100)}%`;
const span = (cls: string, text: string): string => `<span class="${cls}">${text}</span>`;

// Authored strings (a forged champion's names and flavor lines) are the
// one user input these lines carry; everything else is the repo's own
// data. They are escaped here, once, so every renderer that sets these
// lines as HTML stays safe.
export function escapeAuthored(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

const DTYPE_CLS: Record<string, string> = {
  physical: 'tt-phys',
  magic: 'tt-magic',
  true: 'tt-true',
};

// A value with its scaling ratios, each colored by the stat it scales on.
function amount(base: number, adRatio: number, apRatio: number, cls: string): string {
  let s = span(cls, `${Math.round(base)}`);
  if (adRatio) s += ` ${span('tt-phys', `(+${pct(adRatio)} к физ. атаке)`)}`;
  if (apRatio) s += ` ${span('tt-magic', `(+${pct(apRatio)} к силе умений)`)}`;
  return s;
}

// "a, b and c": clauses joined the way a sentence would.
function joinAnd(parts: string[]): string {
  if (parts.length <= 1) return parts[0] ?? '';
  return `${parts.slice(0, -1).join(', ')} и ${parts[parts.length - 1]}`;
}

const ORDINALS: Record<number, string> = { 1: 'первую', 2: 'вторую', 3: 'третью', 4: 'четвёртую' };

function predicatePhrase(p: EffectPredicate): string {
  switch (p.kind) {
    case 'distanceAtLeast':
      return `после перемещения не менее чем на ${p.distance}`;
    case 'targetHpBelow':
      return `по целям с уровнем здоровья ниже ${span('tt-cc', pct(p.frac))}`;
    case 'targetDying':
      return 'если удар убивает цель';
    case 'targetIsolated':
      return `по цели, рядом с которой нет союзников в радиусе ${p.radius}`;
    case 'targetSlowed':
      return 'по цели, на которую уже наложен эффект';
    case 'targetNearTerrain':
      return 'по цели, прижатой к стене';
    case 'targetIsChampion':
      return 'при попадании по герою';
    case 'targetHasSourceDot':
      return 'по цели, на которую наложено кровотечение';
    case 'withinCenter':
      return `в эпицентре (радиус ${p.radius})`;
    case 'targetSworn':
      return 'по вашему Клятвенному';
  }
}

// One effect as a verb-led clause, lowercase, no trailing period.
function clause(e: EffectSpec): string {
  switch (e.kind) {
    case 'damage':
      return `наносит ${amount(e.base, e.adRatio ?? 0, e.apRatio ?? 0, DTYPE_CLS[e.dtype] ?? 'tt-true')} ${e.dtype === 'physical' ? 'физического' : e.dtype === 'magic' ? 'магического' : 'чистого'} урона`;
    case 'heal': {
      let s = `восстанавливает ${amount(e.base, 0, e.apRatio ?? 0, 'tt-heal')}`;
      if (e.maxHpPct) s += ` и дополнительно ${span('tt-heal', `${pct(e.maxHpPct)} от максимального здоровья`)}`;
      return `${s} здоровья`;
    }
    case 'shield': {
      let s = `даёт щит прочностью ${amount(e.base, 0, e.apRatio ?? 0, 'tt-shield')} на ${e.duration} с`;
      if (e.burst) {
        const onBreak = e.burst.onBreak ?? [];
        const onExpire = e.burst.onExpire ?? [];
        const when =
          onBreak.length > 0 && onExpire.length > 0
            ? 'разрушается или истекает'
            : onBreak.length > 0
              ? 'разрушается'
              : 'истекает';
        const payload = joinAnd((onBreak.length > 0 ? onBreak : onExpire).map(clause));
        s += `; когда щит ${when}, он взрывается (радиус ${e.burst.radius}): ${payload}`;
      }
      return s;
    }
    case 'slow':
      return `замедляет на ${span('tt-cc', pct(e.pct))} на ${e.duration} с`;
    case 'root':
      return `обездвиживает на ${span('tt-cc', `${e.duration} с`)}`;
    case 'stun':
      return `оглушает на ${span('tt-cc', `${e.duration} с`)}`;
    case 'taunt':
      return `провоцирует на ${span('tt-cc', `${e.duration} с`)}`;
    case 'stealth':
      return `даёт ${span('tt-util', 'невидимость')} на ${e.duration} с`;
    case 'blind':
      return `ограничивает обзор до ${span('tt-cc', pct(e.factor))} на ${e.duration} с`;
    case 'fumble':
      return `заставляет промахиваться атаками в течение ${span('tt-cc', `${e.duration} с`)}`;
    case 'knockback':
      if (e.direction === 'aside') return `отбрасывает в сторону на ${span('tt-cc', `${e.distance}`)}`;
      if (e.direction === 'toCenter') {
        return `отбрасывает к центру на ${span('tt-cc', `${e.distance}`)}`;
      }
      return `отбрасывает назад на ${span('tt-cc', `${e.distance}`)}`;
    case 'pull':
      return `притягивает на ${span('tt-cc', `${e.distance}`)} ближе`;
    case 'knockup':
      return `подбрасывает в воздух на ${span('tt-cc', `${e.duration} с`)}`;
    case 'untargetable':
      return `становится ${span('tt-util', 'неуязвимым для выбора целью')} на ${e.duration} с`;
    case 'dot': {
      const cls = DTYPE_CLS[e.dtype] ?? 'tt-true';
      if (!e.adRatio && !e.apRatio && !e.refresh) {
        return `наносит ${span(cls, `${e.perSecond}/с`)} ${e.dtype === 'physical' ? 'физического' : e.dtype === 'magic' ? 'магического' : 'чистого'} урона в течение ${e.duration} с`;
      }
      const rate = amount(e.perSecond, e.adRatio ?? 0, e.apRatio ?? 0, cls);
      const renew = e.refresh ? ', эффект обновляется, а не суммируется' : '';
      return `наносит ${rate} ${e.dtype === 'physical' ? 'физического' : e.dtype === 'magic' ? 'магического' : 'чистого'} урона в секунду в течение ${e.duration} с${renew}`;
    }
    case 'grievous':
      return `уменьшает получаемое лечение на ${span('tt-cc', pct(e.factor))} на ${e.duration} с`;
    case 'buff': {
      const parts: string[] = [];
      if (e.msPct) parts.push(span('tt-util', `+${pct(e.msPct)} к скорости передвижения`));
      if (e.asPct) parts.push(span('tt-util', `+${pct(e.asPct)} к скорости атаки`));
      if (e.armor) parts.push(span('tt-util', `+${e.armor} к броне`));
      if (e.mr) parts.push(span('tt-util', `+${e.mr} к сопротивлению магии`));
      return `даёт ${joinAnd(parts)} на ${e.duration} с`;
    }
    case 'mark': {
      const trigger = joinAnd(e.onTrigger.map(clause));
      const nth = ORDINALS[e.stacksToTrigger] ?? `${e.stacksToTrigger}-ю`;
      return `накладывает ${span('tt-util', 'метку')} на ${e.duration} с; ${nth} метка вызывает: ${trigger}`;
    }
    case 'conditional': {
      let s = `${predicatePhrase(e.when)}, ${joinAnd(e.effects.map(clause))}`;
      if (e.otherwise?.length) s += `; в противном случае: ${joinAnd(e.otherwise.map(clause))}`;
      return s;
    }
    case 'swear':
      return `делает цель вашим ${span('tt-util', 'Клятвенным')}`;
    case 'swap':
      return `вы с целью ${span('tt-util', 'меняетесь местами')}`;
    case 'cooldownRefund':
      return `сокращает оставшееся время перезарядки ${e.key} на ${span('tt-util', pct(e.pctOfRemaining))}`;
    case 'empower': {
      const which =
        (e.hits ?? 1) > 1
          ? `каждую атаку в течение ${e.duration} с`
           : `вашу следующую атаку в течение ${e.duration} с`;
      let s = `усиливает ${which}: ${joinAnd(e.bonus.map(clause))}`;
      if (e.splash?.length) {
        s += `; эффект также задевает врагов вокруг цели (радиус ${e.splashRadius ?? 0}): ${joinAnd(
          e.splash.map(clause),
        )}`;
      }
      return s;
    }
    default:
      return '';
  }
}

const sentence = (list: readonly EffectSpec[] | undefined): string =>
  joinAnd((list ?? []).map(clause));

function describeCast(spec: CastSpec, castRange: number): string[] {
  switch (spec.kind) {
    case 'skillshot': {
      const flight = spec.pierce
        ? 'пронзая всех врагов на пути'
        : 'останавливаясь при первом попадании по врагу';
      const lines = [`Выпускает снаряд на расстояние до ${spec.range}: ${flight}. ${sentence(spec.onHit)}.`];
      if (spec.allyEffects?.length) {
        lines.push(`Союзники, которых задевает волна: ${sentence(spec.allyEffects)}.`);
      }
      if (spec.chain) {
        lines.push(
          `Затем снаряд перескакивает на ближайшего другого врага (в радиусе ${spec.chain.radius}): ` +
            `${sentence(spec.chain.onHit)}.`,
        );
      }
      if (spec.leaveWall) {
        lines.push(`След от снаряда остаётся непроходимым в течение ${spec.leaveWall.duration} с.`);
      }
      if (spec.aftershock) {
        lines.push(
          `Вся линия остаётся расколотой и повторно взрывается через ${spec.aftershock.delay} с: ` +
            `${sentence(spec.aftershock.effects)}.`,
        );
      }
      return lines;
    }
    case 'zone': {
      const lines = [
        `Отмечает область на земле (радиус ${spec.radius}, дальность ${castRange})` +
          `${spec.detonateDelay === undefined ? ` на ${spec.duration} с` : ''}.`,
      ];
      if (spec.detonateDelay !== undefined) {
        lines.push(`Через ${spec.detonateDelay} с область взрывается: ${sentence(spec.onDetonate)}.`);
      }
      if (spec.onEnter?.length) lines.push(`Враги, вошедшие в область: ${sentence(spec.onEnter)}.`);
      if (spec.onTick?.length) {
        lines.push(`Враги внутри области, каждые ${spec.tickEvery ?? 0.5} с: ${sentence(spec.onTick)}.`);
      }
      if (spec.allyOnTick?.length) {
        lines.push(`Союзники внутри области, каждые ${spec.tickEvery ?? 0.5} с: ${sentence(spec.allyOnTick)}.`);
      }
      if (spec.reveal) lines.push('Область раскрывает кусты, невидимых героев и скрытые ловушки.');
      if (spec.boundary) {
        lines.push(
          `Враги, пересекающие границу области: ${sentence(spec.boundary.effects)} ` +
            `(не чаще одного раза за ${spec.boundary.perUnitEvery} с; рывки и скачки проходят без штрафа).`,
        );
      }
      if (spec.leaveZone) {
        const inner = spec.leaveZone.onTick?.length ? `: ${sentence(spec.leaveZone.onTick)}` : '';
        lines.push(
          `После взрыва остаётся поле (радиус ${spec.leaveZone.radius}, ` +
            `${spec.leaveZone.duration} с)${inner}.`,
        );
      }
      return lines;
    }
    case 'cone':
      return [`Проводит удар дугой перед вами (дальность ${spec.range}): ${sentence(spec.onHit)}.`];
    case 'burst': {
      const lines = [`Взрывается вокруг вас (радиус ${spec.radius}): ${sentence(spec.effects)}.`];
      if (spec.selfEffects?.length) lines.push(`На вас: ${sentence(spec.selfEffects)}.`);
      return lines;
    }
    case 'dash': {
      const lines = [
        spec.speed
          ? `Совершает рывок на расстояние до ${spec.range}; стены останавливают его.`
          : `Мгновенно перемещается на расстояние до ${spec.range}.`,
      ];
      if (spec.toAlly) lines.push('Перемещается к союзнику в пределах досягаемости.');
      if (spec.untargetableDuringTravel) lines.push('Во время перемещения вас нельзя задеть.');
      if (spec.passThrough?.length) {
        lines.push(`Все противники, сквозь которых вы проходите: ${sentence(spec.passThrough)}.`);
      }
      if (spec.onLand?.length) {
        lines.push(`При приземлении (радиус ${spec.landRadius ?? 0}): ${sentence(spec.onLand)}.`);
      }
      if (spec.selfEffects?.length) lines.push(`На вас: ${sentence(spec.selfEffects)}.`);
      return lines;
    }
    case 'wall':
      return [
        `Возводит каменную стену длиной ${spec.length} на линии прицеливания на ${spec.duration} с.`,
        'Она блокирует проход и рывки, но снаряды пролетают над ней.',
      ];
    case 'oathfield':
      return [
        `Требуется вражеский герой в радиусе ${spec.reach}; ближайший становится вашим Клятвенным.`,
        `Создаёт вокруг вас каменное кольцо радиусом ${spec.radius} на ${spec.duration} с.`,
        'Никто не может пройти или совершить рывок сквозь него, но снаряды пролетают.',
      ];
    case 'trap': {
      const b = spec.burst;
      const lines = [
        `Устанавливает скрытую ловушку (дальность ${castRange}), которая действует ${spec.duration} с и активируется ` +
          `через ${spec.armDelay} с; враги видят её только в раскрытой области. ` +
          `Одновременно может быть установлено не более ${spec.maxLive} ловушек.`,
        `Когда вражеский герой наступает на неё, ловушка выпускает облако (радиус ${b.radius}, ` +
          `${b.duration} с).`,
      ];
      if (b.onEnter?.length) lines.push(`Враги, которых задевает облако: ${sentence(b.onEnter)}.`);
      if (b.onTick?.length) {
        lines.push(`Враги внутри облака, каждые ${b.tickEvery ?? 0.5} с: ${sentence(b.onTick)}.`);
      }
      return lines;
    }
    case 'champion_target': {
      const lines = [`Находит ближайшего к прицелу героя — союзника или врага (дальность ${castRange}).`];
      if (spec.onAlly.length) lines.push(`Союзник: ${sentence(spec.onAlly)}.`);
      if (spec.onEnemy.length) lines.push(`Враг: ${sentence(spec.onEnemy)}.`);
      if (spec.selfEffects?.length) lines.push(`На вас: ${sentence(spec.selfEffects)}.`);
      return lines;
    }
    case 'enemy_target': {
      const lines = [`Поражает врага в радиусе ${castRange}: ${sentence(spec.effects)}.`];
      if (spec.selfEffects?.length) lines.push(`На вас: ${sentence(spec.selfEffects)}.`);
      return lines;
    }
    case 'self_or_ally':
      return [
        spec.searchRadius > 0
          ? `Благословляет вас или ближайшего к прицелу союзника (дальность ${castRange}): ` +
            `${sentence(spec.effects)}.`
          : `На вас: ${sentence(spec.effects)}.`,
      ];
    default:
      return [];
  }
}

export function describeAbility(key: AbilityKey, def: AbilityDef): string[] {
  const lines = [`${escapeAuthored(t(def.name))} (${key})`];
  // The flavor line first, the story; the mechanics follow in the game's
  // own words, derived, the same for every champion.
  if (def.flavor) lines.push(span('tt-flavor', escapeAuthored(t(def.flavor))));
  if (def.charges) {
    lines.push(
      `${def.manaCost} маны. ${span('tt-util', `${def.charges.max} заряда`)}, один восстанавливается каждые ` +
        `${def.charges.every} с; перезарядка между применениями — ${def.cooldown} с.`,
    );
  } else lines.push(`${def.manaCost} маны. Перезарядка: ${def.cooldown} с.`);
  if (def.windup && def.windup > 0) {
    lines.push(`Подготовка длится ${def.windup} с; обе команды видят предупреждение перед ударом.`);
  }
  lines.push(...describeCast(def.spec, def.castRange));
  if (def.recast) {
    lines.push(
      `${span('tt-util', 'Повторное применение')} в течение ${def.recast.window} с: возвращает вас в точку применения.`,
    );
  }
  if (def.atRank) {
    for (const o of def.atRank) {
      lines.push(
        `${span('tt-util', `Уровень ${o.rank}`)}: ${describeCast(o.spec, def.castRange).join(' ')}`,
      );
    }
  }
  return lines;
}

export function describeSigil(def: SigilDef): string[] {
  return [
    `${t(def.name)} (знак)`,
    `Перезарядка: ${def.cooldown} с.`,
    ...describeCast(def.spec, def.castRange),
  ];
}

// Full stat names, not initials: nobody should have to guess what AD means.
export function statLabel(s: ItemStats): string {
  const parts: string[] = [];
  if (s.ad) parts.push(`+${s.ad} к физической атаке`);
  if (s.ap) parts.push(`+${s.ap} к силе умений`);
  if (s.hp) parts.push(`+${s.hp} к здоровью`);
  if (s.mana) parts.push(`+${s.mana} к мане`);
  if (s.armor) parts.push(`+${s.armor} к броне`);
  if (s.mr) parts.push(`+${s.mr} к сопротивлению магии`);
  if (s.attackSpeedPct) parts.push(`+${Math.round(s.attackSpeedPct * 100)}% к скорости атаки`);
  if (s.moveSpeed) parts.push(`+${s.moveSpeed} к скорости передвижения`);
  if (s.armorPen) parts.push(`+${s.armorPen} к пробиванию брони`);
  if (s.mrPen) parts.push(`+${s.mrPen} к пробиванию сопротивления магии`);
  return parts.join(', ');
}

export function describeItem(def: ItemDef, statLine: string): string[] {
  const lines = [`${t(def.name)} (${def.cost} зол.)`];
  if (statLine) lines.push(statLine);
  if (def.drink) {
    lines.push(`Зелье: восстанавливает ${def.drink.heal} здоровья за ${def.drink.seconds} с. Можно использовать по одному.`);
  }
  const passive = ITEM_PASSIVES[def.id];
  if (passive) lines.push(`Пассивный эффект, ${t(passive.name)}: ${t(passive.description)}`);
  if (def.buildsFrom) {
    const names = def.buildsFrom.map((id) => t(ITEMS[id]?.name ?? id));
    lines.push(`Собирается из: ${names.join(' + ')}.`);
  }
  return lines;
}
