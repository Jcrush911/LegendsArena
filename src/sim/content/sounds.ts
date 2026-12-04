// The sound palette a forged champion picks from (plan-forge phase 4):
// one cast sound per spell and one basic-attack sound. A pick is an id,
// never an asset: the recorded bank (src/game/sfx_bank.ts) plays it, and
// until the bank decodes the synthesis (src/game/sfx.ts) stands in
// through the pick's family, one of the nine school sounds for a cast and
// one of the six original attacks for an attack. Data-as-code, a leaf:
// the validator bounds the def's picks to these ids, the editor lists
// them by group, the renderer plays them. Without a pick, a spell sounds
// like its school (derived from what it does) and the attack like the
// model's weapon.
//
// Playtest, 2026-09-02: nine cast sounds were far too few for a MOBA's
// worth of spells; the palette grew to the groups below, each sound a
// recording in the bank.

export const CAST_FAMILIES = [
  'arcane',
  'steel',
  'fire',
  'life',
  'control',
  'wind',
  'frost',
  'shadow',
  'thunder',
] as const;
export type CastFamily = (typeof CAST_FAMILIES)[number];

export const CAST_SOUND_GROUPS = [
  {
    group: 'Стихии',
    sounds: [
      { id: 'fire', family: 'fire', label: 'Огонь: потрескивающее пламя' },
      { id: 'fireball', family: 'fire', label: 'Огненный шар: стремительный полёт пламени' },
      { id: 'explosion', family: 'fire', label: 'Взрыв: мощный грохот и разлетающиеся обломки' },
      { id: 'ember', family: 'fire', label: 'Уголёк: вспыхивающее пламя' },
      { id: 'frost', family: 'frost', label: 'Лёд: звонкий хрустальный перезвон' },
      { id: 'coldsnap', family: 'frost', label: 'Ледяной порыв: резкий морозный удар' },
      { id: 'shatter', family: 'frost', label: 'Раскол: разбивающийся лёд' },
      { id: 'thunder', family: 'thunder', label: 'Гром: раскатистый удар' },
      { id: 'spark', family: 'thunder', label: 'Искра: электрический разряд' },
      { id: 'storm', family: 'thunder', label: 'Буря: ветер нарастает до грома' },
      { id: 'wind', family: 'wind', label: 'Ветер: быстрый воздушный порыв' },
      { id: 'gust', family: 'wind', label: 'Шквал: мощный продолжительный поток воздуха' },
      { id: 'sand', family: 'wind', label: 'Песок: сухой шипящий порыв' },
      { id: 'earth', family: 'control', label: 'Земля: гулкое сотрясение' },
      { id: 'rockfall', family: 'control', label: 'Камнепад: грохот падающих камней' },
      { id: 'water', family: 'wind', label: 'Вода: всплеск' },
      { id: 'tide', family: 'wind', label: 'Прилив: мощная волна воды' },
      { id: 'venom', family: 'shadow', label: 'Яд: булькающий токсин' },
    ],
  },
  {
    group: 'Магия',
    sounds: [
      { id: 'arcane', family: 'arcane', label: 'Магия: лёгкий свист с мерцающим эхом' },
      { id: 'missile', family: 'arcane', label: 'Снаряд: выпущенный магический заряд' },
      { id: 'beam', family: 'arcane', label: 'Луч: непрерывный поток энергии' },
      { id: 'pulse', family: 'arcane', label: 'Импульс: низкий гул силы' },
      { id: 'blink', family: 'arcane', label: 'Скачок: короткий звук телепортации' },
      { id: 'ward', family: 'arcane', label: 'Защита: звук возникающего щита' },
      { id: 'rune', family: 'arcane', label: 'Руна: звон светящегося символа' },
      { id: 'gravity', family: 'arcane', label: 'Гравитация: пространство сжимается' },
      { id: 'soar', family: 'arcane', label: 'Взлёт: нарастающий магический поток' },
      { id: 'powerup', family: 'arcane', label: 'Заряд: нарастающая энергия' },
      { id: 'drain', family: 'shadow', label: 'Поглощение: отток энергии' },
    ],
  },
  {
    group: 'Свет и природа',
    sounds: [
      { id: 'life', family: 'life', label: 'Жизнь: тёплый двойной звон' },
      { id: 'bloom', family: 'life', label: 'Цветение: мягкая волна исцеления' },
      { id: 'holy', family: 'life', label: 'Святость: колокольный звон под гимн' },
      { id: 'chime', family: 'life', label: 'Перезвон: яркие колокольчики' },
      { id: 'blessing', family: 'life', label: 'Благословение: нарастающий аккорд силы' },
      { id: 'growth', family: 'life', label: 'Рост: распускающиеся ветви и листья' },
      { id: 'incantation', family: 'arcane', label: 'Заклинание: шёпот слов силы' },
    ],
  },
  {
    group: 'Тьма',
    sounds: [
      { id: 'shadow', family: 'shadow', label: 'Тень: тёмное втягивающее шипение' },
      { id: 'curse', family: 'shadow', label: 'Проклятие: шипение тени и отток энергии' },
      { id: 'void', family: 'shadow', label: 'Пустота: глухой звук схлопывания' },
      { id: 'wraith', family: 'shadow', label: 'Призрак: призрачное дыхание' },
      { id: 'lich', family: 'shadow', label: 'Лич: голос из мира мёртвых' },
    ],
  },
  {
    group: 'Сталь и физические удары',
    sounds: [
      { id: 'steel', family: 'steel', label: 'Сталь: звонкий металлический взмах' },
      { id: 'clash', family: 'steel', label: 'Столкновение: звон скрестившихся клинков' },
      { id: 'chains', family: 'steel', label: 'Цепи: свист железных звеньев' },
      { id: 'control', family: 'control', label: 'Контроль: тяжёлый низкий удар' },
      { id: 'crush', family: 'control', label: 'Сокрушение: падающий молот' },
      { id: 'stomp', family: 'control', label: 'Топот: тяжёлый удар ноги' },
      { id: 'roar', family: 'control', label: 'Рык: оглушительный рёв зверя' },
      { id: 'growl', family: 'shadow', label: 'Рычание: угрожающий низкий звук' },
      { id: 'bite', family: 'steel', label: 'Укус: щелчок челюстей' },
      { id: 'dash', family: 'wind', label: 'Рывок: резкий всплеск скорости' },
    ],
  },
  {
    group: 'Технологии',
    sounds: [
      { id: 'gunfire', family: 'thunder', label: 'Стрельба: очередь выстрелов' },
      { id: 'cannon', family: 'thunder', label: 'Пушка: грохот порохового выстрела' },
      { id: 'laser', family: 'arcane', label: 'Лазер: электронный луч' },
      { id: 'shock', family: 'thunder', label: 'Разряд: треск электрического импульса' },
    ],
  },
] as const;

export type CastSoundId = (typeof CAST_SOUND_GROUPS)[number]['sounds'][number]['id'];
export type CastSound = {
  readonly id: CastSoundId;
  readonly family: CastFamily;
  readonly label: string;
  readonly group: string;
};

export const CAST_SOUNDS: readonly CastSound[] = CAST_SOUND_GROUPS.flatMap((g) =>
  g.sounds.map((s) => ({ ...s, group: g.group })),
);

export const ATTACK_FAMILIES = ['swing', 'blade', 'heavy', 'bow', 'bolt', 'gunshot'] as const;
export type AttackFamily = (typeof ATTACK_FAMILIES)[number];

export const ATTACK_SOUND_GROUPS = [
  {
    group: 'Ближний бой',
    sounds: [
      { id: 'swing', family: 'swing', label: 'Автоатака: быстрый свист воздуха' },
      { id: 'blade', family: 'blade', label: 'Клинок: металлический свистящий удар' },
      { id: 'dagger', family: 'blade', label: 'Кинжал: короткий колющий удар' },
      { id: 'claw', family: 'blade', label: 'Когти: резкий скребущий звук' },
      { id: 'chain', family: 'blade', label: 'Цепь: хлёсткий звон железных звеньев' },
      { id: 'heavy', family: 'heavy', label: 'Тяжёлый удар: низкий свист и глухой грохот' },
      { id: 'blunt', family: 'heavy', label: 'Дробящее оружие: глухой удар дубины' },
      { id: 'staff', family: 'heavy', label: 'Посох: удар дерева' },
      { id: 'punch', family: 'heavy', label: 'Удар кулаком: глухой контакт' },
      { id: 'bite', family: 'heavy', label: 'Укус: щелчок челюстей' },
      { id: 'whip', family: 'swing', label: 'Кнут: резкий кожаный хлест' },
    ],
  },
  {
    group: 'Дальний бой',
    sounds: [
      { id: 'bow', family: 'bow', label: 'Лук: звон тетивы и свист стрелы' },
      { id: 'crossbow', family: 'bow', label: 'Арбалет: щелчок спуска и тяжёлый болт' },
      { id: 'throw', family: 'swing', label: 'Бросок: свист вращающегося клинка' },
      { id: 'bolt', family: 'bolt', label: 'Разряд: короткий магический импульс' },
      { id: 'spell', family: 'bolt', label: 'Заклинание: магический снаряд' },
      { id: 'laser', family: 'bolt', label: 'Лазер: электронный луч' },
      { id: 'gunshot', family: 'gunshot', label: 'Выстрел: резкий звук винтовки' },
      { id: 'pistol', family: 'gunshot', label: 'Пистолет: резкий сухой выстрел' },
      { id: 'cannon', family: 'gunshot', label: 'Пушка: грохот порохового выстрела' },
    ],
  },
] as const;

export type AttackSoundId = (typeof ATTACK_SOUND_GROUPS)[number]['sounds'][number]['id'];
export type AttackSound = {
  readonly id: AttackSoundId;
  readonly family: AttackFamily;
  readonly label: string;
  readonly group: string;
};

export const ATTACK_SOUNDS: readonly AttackSound[] = ATTACK_SOUND_GROUPS.flatMap((g) =>
  g.sounds.map((s) => ({ ...s, group: g.group })),
);

export function isCastSound(v: unknown): v is CastSoundId {
  return typeof v === 'string' && CAST_SOUNDS.some((s) => s.id === v);
}

export function isAttackSound(v: unknown): v is AttackSoundId {
  return typeof v === 'string' && ATTACK_SOUNDS.some((s) => s.id === v);
}

// The school sound the synthesis plays for a cast id while the bank has
// no recording of it; a school name is its own family, anything unknown
// sounds arcane.
export function castFamilyOf(id: string): CastFamily {
  return CAST_SOUNDS.find((s) => s.id === id)?.family ?? 'arcane';
}

// The original attack the synthesis plays for an attack id.
export function attackFamilyOf(id: string): AttackFamily | undefined {
  return ATTACK_SOUNDS.find((s) => s.id === id)?.family;
}
