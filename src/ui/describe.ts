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
  if (adRatio) s += ` ${span('tt-phys', `(+${pct(adRatio)} от физ. атаки)`)}`;
  if (apRatio) s += ` ${span('tt-magic', `(+${pct(apRatio)} от силы умений)`)}`;
  return s;
}

// "a, b and c": clauses joined the way a sentence would.
function joinAnd(parts: string[]): string {
  if (parts.length <= 1) return parts[0] ?? '';
  return `${parts.slice(0, -1).join(', ')} и ${parts[parts.length - 1]}`;
}

const ORDINALS: Record<number, string> = { 1: 'первая', 2: 'вторая', 3: 'третья', 4: 'четвёртая' };

function damageTypeLabel(dtype: string): string {
  return dtype === 'physical' ? 'физического' : dtype === 'magic' ? 'магического' : 'чистого';
}

function predicatePhrase(p: EffectPredicate): string {
  switch (p.kind) {
    case 'distanceAtLeast':
      return `после полёта минимум на ${p.distance}`;
    case 'targetHpBelow':
      return `по целям, у которых осталось меньше ${span('tt-cc', pct(p.frac))} здоровья`;
    case 'targetDying':
      return 'если удар добивает цель';
    case 'targetIsolated':
      return `по цели, рядом с которой нет союзников в радиусе ${p.radius}`;
    case 'targetSlowed':
      return 'по уже замедленной или обездвиженной цели';
    case 'targetNearTerrain':
      return 'по цели рядом со стеной';
    case 'targetIsChampion':
      return 'если попадает по герою';
    case 'targetHasSourceDot':
      return 'по цели с наложенным вами кровотечением';
    case 'withinCenter':
      return `в центре области (радиус ${p.radius})`;
    case 'targetSworn':
      return 'по отмеченной вами цели';
  }
}

// One effect as a verb-led clause, lowercase, no trailing period.
function clause(e: EffectSpec): string {
  switch (e.kind) {
    case 'damage':
      return `наносит ${amount(e.base, e.adRatio ?? 0, e.apRatio ?? 0, DTYPE_CLS[e.dtype] ?? 'tt-true')} ${damageTypeLabel(e.dtype)} урона`;
    case 'heal': {
      let s = `восстанавливает ${amount(e.base, 0, e.apRatio ?? 0, 'tt-heal')}`;
      if (e.maxHpPct) s += ` и дополнительно ${span('tt-heal', `${pct(e.maxHpPct)} от максимального здоровья`)}`;
      return `${s} здоровья`;
    }
    case 'shield': {
      let s = `даёт щит прочностью ${amount(e.base, 0, e.apRatio ?? 0, 'tt-shield')} на ${e.duration} сек.`;
      if (e.burst) {
        const onBreak = e.burst.onBreak ?? [];
        const onExpire = e.burst.onExpire ?? [];
        const when =
          onBreak.length > 0 && onExpire.length > 0
            ? 'разрушается или заканчивается'
            : onBreak.length > 0
              ? 'разрушается'
              : 'заканчивается';
        const payload = joinAnd((onBreak.length > 0 ? onBreak : onExpire).map(clause));
        s += `; когда щит ${when}, он взрывается (радиус ${e.burst.radius}): ${payload}`;
      }
      return s;
    }
    case 'slow':
      return `замедляет на ${span('tt-cc', pct(e.pct))} на ${e.duration} сек.`;
    case 'root':
      return `обездвиживает на ${span('tt-cc', `${e.duration} сек.`)}`;
    case 'stun':
      return `оглушает на ${span('tt-cc', `${e.duration} сек.`)}`;
    case 'taunt':
      return `заставляет атаковать себя на ${span('tt-cc', `${e.duration} сек.`)}`;
    case 'stealth':
      return `делает невидимым на ${e.duration} сек.`;
    case 'blind':
      return `ухудшает обзор цели на ${span('tt-cc', pct(e.factor))} на ${e.duration} сек.`;
    case 'fumble':
      return `заставляет промахиваться атаками в течение ${span('tt-cc', `${e.duration} сек.`)}`;
    case 'knockback':
      if (e.direction === 'aside') return `отбрасывает в сторону на ${span('tt-cc', `${e.distance}`)}`;
      if (e.direction === 'toCenter') {
        return `отбрасывает к центру на ${span('tt-cc', `${e.distance}`)}`;
      }
      return `отбрасывает назад на ${span('tt-cc', `${e.distance}`)}`;
    case 'pull':
      return `притягивает на ${span('tt-cc', `${e.distance}`)} ближе`;
    case 'knockup':
      return `подбрасывает в воздух на ${span('tt-cc', `${e.duration} сек.`)}`;
    case 'untargetable':
      return `становится ${span('tt-util', 'неуязвимым для выбора целью')} на ${e.duration} сек.`;
    case 'dot': {
      const cls = DTYPE_CLS[e.dtype] ?? 'tt-true';
      if (!e.adRatio && !e.apRatio && !e.refresh) {
        return `наносит ${span(cls, `${e.perSecond} в сек.`)} ${damageTypeLabel(e.dtype)} урона за ${e.duration} сек.`;
      }
      const rate = amount(e.perSecond, e.adRatio ?? 0, e.apRatio ?? 0, cls);
            return `наносит ${rate} ${damageTypeLabel(e.dtype)} урона в секунду в течение ${e.duration} сек.${e.refresh ? ', обновляя эффект, а не суммируя его' : ''}`;
    }
    case 'grievous':
      return `уменьшает получаемое целью лечение на ${span('tt-cc', pct(e.factor))} на ${e.duration} сек.`;
    case 'buff': {
      const parts: string[] = [];
      if (e.msPct) parts.push(span('tt-util', `+${pct(e.msPct)} к скорости передвижения`));
      if (e.asPct) parts.push(span('tt-util', `+${pct(e.asPct)} к скорости атаки`));
      if (e.armor) parts.push(span('tt-util', `+${e.armor} к броне`));
      if (e.mr) parts.push(span('tt-util', `+${e.mr} к сопротивлению магии`));
      return `даёт ${joinAnd(parts)} на ${e.duration} сек.`;
    }
    case 'mark': {
      const trigger = joinAnd(e.onTrigger.map(clause));
      const nth = ORDINALS[e.stacksToTrigger] ?? `${e.stacksToTrigger}-я`;
      return `накладывает ${span('tt-util', 'метку')} на ${e.duration} сек.; ${nth} метка: ${trigger}`;
    }
    case 'conditional': {
      let s = `${predicatePhrase(e.when)}, ${joinAnd(e.effects.map(clause))}`;
      if (e.otherwise?.length) s += `; в противном случае ${joinAnd(e.otherwise.map(clause))}`;
      return s;
    }
    case 'swear':
      return `помечает цель как ${span('tt-util', 'вашу клятву')}`;
    case 'swap':
      return `вы ${span('tt-util', 'меняетесь местами')} с целью`;
    case 'cooldownRefund':
      return `сокращает оставшееся время перезарядки ${e.key} на ${span('tt-util', pct(e.pctOfRemaining))}`;
    case 'empower': {
      const which =
        (e.hits ?? 1) > 1
          ? `каждую вашу атаку в течение ${e.duration} сек.`
          : `вашу следующую атаку в течение ${e.duration} сек.`;
      let s = `усиливает ${which}: ${joinAnd(e.bonus.map(clause))}`;
      if (e.splash?.length) {
        s += `; наносит урон и другим врагам рядом с целью (радиус ${e.splashRadius ?? 0}): ${joinAnd(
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
        ? 'пробивает всех врагов на пути'
        : 'останавливается на первом поражённом враге';
      const lines = [`Выпускает снаряд на расстояние до ${spec.range}: ${flight}. Эффект попадания: ${sentence(spec.onHit)}.`];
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
        lines.push(`След от снаряда остаётся непроходимым ${spec.leaveWall.duration} сек.`);
      }
      if (spec.aftershock) {
        lines.push(
          `Вся линия повторно взрывается через ${spec.aftershock.delay} сек.: ` +
            `${sentence(spec.aftershock.effects)}.`,
        );
      }
      return lines;
    }
    case 'zone': {
      const lines = [
        `Отмечает область на земле (радиус ${spec.radius}, дальность ${castRange})` +
          `${spec.detonateDelay === undefined ? ` на ${spec.duration} сек.` : ''}.`,
      ];
      if (spec.detonateDelay !== undefined) {
        lines.push(`Через ${spec.detonateDelay} сек. область взрывается: ${sentence(spec.onDetonate)}.`);
      }
      if (spec.onEnter?.length) lines.push(`Враги, входящие в область: ${sentence(spec.onEnter)}.`);
      if (spec.onTick?.length) {
        lines.push(`Враги внутри области получают эффект каждые ${spec.tickEvery ?? 0.5} сек.: ${sentence(spec.onTick)}.`);
      }
      if (spec.allyOnTick?.length) {
        lines.push(`Союзники внутри области каждые ${spec.tickEvery ?? 0.5} сек.: ${sentence(spec.allyOnTick)}.`);
      }
      if (spec.reveal) lines.push('Область раскрывает кусты, невидимых героев и скрытые ловушки.');
      if (spec.boundary) {
        lines.push(
          `Враги, выходящие через край области: ${sentence(spec.boundary.effects)} ` +
            `(не чаще раза в ${spec.boundary.perUnitEvery} сек. на цель; рывки и телепортация проходят без эффекта).`,
        );
      }
      if (spec.leaveZone) {
        const inner = spec.leaveZone.onTick?.length ? `: ${sentence(spec.leaveZone.onTick)}` : '';
        lines.push(
          `После взрыва остаётся область (радиус ${spec.leaveZone.radius}, ` +
            `${spec.leaveZone.duration} сек.)${inner}.`,
        );
      }
      return lines;
    }
    case 'cone':
      return [`Бьёт по дуге перед героем (дальность ${spec.range}): ${sentence(spec.onHit)}.`];
    case 'burst': {
      const lines = [`Наносит эффект вокруг героя (радиус ${spec.radius}): ${sentence(spec.effects)}.`];
      if (spec.selfEffects?.length) lines.push(`На самого героя: ${sentence(spec.selfEffects)}.`);
      return lines;
    }
    case 'dash': {
      const lines = [
        spec.speed
          ? `Рывок на расстояние до ${spec.range}; стены останавливают героя.`
          : `Мгновенно перемещает героя на расстояние до ${spec.range}.`,
      ];
      if (spec.toAlly) lines.push('Перемещает героя к союзнику в пределах дальности.');
      if (spec.untargetableDuringTravel) lines.push('Во время перемещения герой неуязвим.');
      if (spec.passThrough?.length) {
        lines.push(`Все враги на пути получают эффект: ${sentence(spec.passThrough)}.`);
      }
      if (spec.onLand?.length) {
        lines.push(`При приземлении (радиус ${spec.landRadius ?? 0}): ${sentence(spec.onLand)}.`);
      }
      if (spec.selfEffects?.length) lines.push(`На самого героя: ${sentence(spec.selfEffects)}.`);
      return lines;
    }
    case 'wall':
      return [
        `Создаёт каменную стену длиной ${spec.length} на ${spec.duration} сек. в выбранном направлении.`,
        'Стена блокирует проход и рывки, но снаряды пролетают над ней.',
      ];
    case 'oathfield':
      return [
        `Требуется вражеский герой в радиусе ${spec.reach}; ближайший становится вашей клятвой.`,
        `Создаёт вокруг героя каменное кольцо радиусом ${spec.radius} на ${spec.duration} сек.`,
        'Через кольцо нельзя пройти или совершить рывок, но снаряды пролетают над ним.',
      ];
    case 'trap': {
      const b = spec.burst;
      const lines = [
        `Устанавливает скрытую ловушку на дальности ${castRange}. Она действует ${spec.duration} сек. и активируется ` +
          `через ${spec.armDelay} сек. Враги видят её, только если раскрывают эту область. ` +
          `Одновременно может быть установлено ловушек: ${spec.maxLive}.`,
        `Вражеский герой, наступивший на ловушку, активирует облако (радиус ${b.radius}, ` +
          `${b.duration} сек.).`,
      ];
      if (b.onEnter?.length) lines.push(`Враги, попавшие в облако: ${sentence(b.onEnter)}.`);
      if (b.onTick?.length) {
        lines.push(`Враги внутри облака каждые ${b.tickEvery ?? 0.5} сек.: ${sentence(b.onTick)}.`);
      }
      return lines;
    }
    case 'champion_target': {
      const lines = [`Действует на ближайшего к точке прицеливания героя — союзника или врага (дальность ${castRange}).`];
      if (spec.onAlly.length) lines.push(`На союзника: ${sentence(spec.onAlly)}.`);
      if (spec.onEnemy.length) lines.push(`На врага: ${sentence(spec.onEnemy)}.`);
      if (spec.selfEffects?.length) lines.push(`На самого героя: ${sentence(spec.selfEffects)}.`);
      return lines;
    }
    case 'enemy_target': {
      const lines = [`Поражает врага в радиусе ${castRange}: ${sentence(spec.effects)}.`];
      if (spec.selfEffects?.length) lines.push(`На самого героя: ${sentence(spec.selfEffects)}.`);
      return lines;
    }
    case 'self_or_ally':
      return [
        spec.searchRadius > 0
          ? `Применяет эффект на себя или ближайшего к точке прицеливания союзника (дальность ${castRange}): ` +
            `${sentence(spec.effects)}.`
          : `На себя: ${sentence(spec.effects)}.`,
      ];
    default:
      return [];
  }
}

export function describeAbility(key: AbilityKey, def: AbilityDef): string[] {
  const lines = [`${escapeAuthored(def.name)} (${key})`];
  // The flavor line first, the story; the mechanics follow in the game's
  // own words, derived, the same for every champion.
  // Flavor copy is authored in English in the champion data; omit it until localized.
  if (def.charges) {
    lines.push(
      `${def.manaCost} маны. ${span('tt-util', `${def.charges.max} заряда`)}, один восстанавливается каждые ` +
        `${def.charges.every} сек.; перезарядка между применениями — ${def.cooldown} сек.`,
    );
  } else lines.push(`${def.manaCost} маны. Перезарядка: ${def.cooldown} сек.`);
  if (def.windup && def.windup > 0) {
    lines.push(`Подготавливается ${def.windup} сек.; область удара заранее видна обеим командам.`);
  }
  lines.push(...describeCast(def.spec, def.castRange));
  if (def.recast) {
    lines.push(
      `${span('tt-util', 'Повторное применение')} в течение ${def.recast.window} сек.: вернуться в точку, откуда было применено умение.`,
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
    `${def.name} (знак)`,
    `Перезарядка: ${def.cooldown} сек.`,
    ...describeCast(def.spec, def.castRange),
  ];
}

// Full stat names, not initials: nobody should have to guess what AD means.
export function statLabel(s: ItemStats): string {
  const parts: string[] = [];
  if (s.ad) parts.push(`+${s.ad} физ. урона`);
  if (s.ap) parts.push(`+${s.ap} силы умений`);
  if (s.hp) parts.push(`+${s.hp} здоровья`);
  if (s.mana) parts.push(`+${s.mana} маны`);
  if (s.armor) parts.push(`+${s.armor} брони`);
  if (s.mr) parts.push(`+${s.mr} сопротивления магии`);
  if (s.attackSpeedPct) parts.push(`+${Math.round(s.attackSpeedPct * 100)}% скорости атаки`);
  if (s.moveSpeed) parts.push(`+${s.moveSpeed} скорости передвижения`);
  if (s.armorPen) parts.push(`+${s.armorPen} пробивания брони`);
  if (s.mrPen) parts.push(`+${s.mrPen} пробивания магической защиты`);
  if (s.armorPenPct) parts.push(`+${Math.round(s.armorPenPct * 100)}% пробивания брони`);
  if (s.mrPenPct) parts.push(`+${Math.round(s.mrPenPct * 100)}% пробивания магической защиты`);
  return parts.join(', ');
}

export function describeItem(def: ItemDef, statLine: string): string[] {
  const itemNames: Readonly<Record<string, string>> = {
    iron_blade: 'Железный клинок', spark_rod: 'Искровой жезл', guard_plate: 'Защитная пластина',
    null_cloak: 'Плащ пустоты', heart_gem: 'Камень жизни', mind_gem: 'Камень разума',
    swift_fang: 'Быстрый клык', traveler_soles: 'Сапоги путника', warbrand: 'Клеймо войны',
    storm_staff: 'Посох бури', sunder_axe: 'Секира раскола', void_crystal: 'Кристалл пустоты',
    stone_bulwark: 'Каменный бастион', spirit_ward: 'Духовный оберег', colossus_heart: 'Сердце колосса',
    archmind: 'Архимудрец', windrazor: 'Ветрорез', titan_cleaver: 'Секач титанов',
    runeblade: 'Рунный клинок', swiftplate: 'Быстрая броня', clarity_stone: 'Камень ясности',
    swift_treads: 'Стремительные сапоги', doombrand: 'Клеймо гибели', tempest_core: 'Ядро бури',
    rendfang: 'Клык рассечения', null_engine: 'Двигатель пустоты', skyshear: 'Небесный разрез',
    worldheart: 'Сердце мира', sapdraught: 'Живительный эликсир',
  };
  const itemName = (id: string): string => itemNames[id] ?? ITEMS[id]?.name ?? id;
  const lines = [`${itemName(def.id)} (${def.cost} зол.)`];
  if (statLine) lines.push(statLine);
  if (def.drink) {
    lines.push(`Зелье: восстанавливает ${def.drink.heal} здоровья за ${def.drink.seconds} сек. Можно использовать по одному.`);
  }
  const passive = ITEM_PASSIVES[def.id];
  const passiveNames: Readonly<Record<string, string>> = {
    Heartbeat: 'Сердцебиение', Deathmark: 'Метка смерти', Firstbolt: 'Первый выстрел', Gale: 'Шквал',
  };
  if (passive) lines.push(`Пассивный эффект «${passiveNames[passive.name] ?? passive.name}»: ${passive.description}`);
  if (def.buildsFrom) {
    const names = def.buildsFrom.map(itemName);
    lines.push(`Собирается из: ${names.join(' + ')}.`);
  }
  return lines;
}
