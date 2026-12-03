// The news (CONTEXT.md: News): what changed on the server, an update, an
// event, a decision, written by hand and committed like content. Nothing
// here is generated from the players: the home's panels already show the
// latest from the Forge and the ladder, and a counter reads small on a
// quiet day where a dated note from three days ago reads alive.
//
// A change the player sees adds an entry in the same change
// (CONTRIBUTING.md). Newest first; the gate in tests/news.test.ts holds
// the dates, the images and the links to what the page can show.

// Where a link may point: a tile or a section of the home, never a URL.
export const NEWS_DESTINATIONS = [
  'play',
  'forge',
  'academy',
  'ladder',
  'gallery',
  'champions',
] as const;
export type NewsDestination = (typeof NEWS_DESTINATIONS)[number];

export interface NewsEntry {
  // Published, UTC.
  day: string;
  title: string;
  // Plain text paragraphs. No markdown: the client has no engine for it.
  body: readonly string[];
  // A file under src/ui/news_art/, 1280 wide (news_images.ts ships it).
  image?: string;
  link?: { label: string; to: NewsDestination };
  // An event's time, an ISO instant. While it is ahead, the entry is
  // pinned at the top (src/ui/news.ts).
  at?: string;
}

export const NEWS: readonly NewsEntry[] = [
  {
    day: '2026-12-01',
    title: 'Пять героев получили новое оружие',
    body: [
      "Исмер, Остранд, Фенн, Эшвин и Ниск получили новое оружие вместо прежних упрощённых моделей. У Исмера теперь железный посох с изогнутым навершием и фонарём на цепи. Оружие героев стало детальнее и светится янтарным светом: Остранд держит широкий длинный меч, Фенн — два кинжала, Эшвин — натянутый рекурсивный лук, а Ниск — составную духовую трубку с дротиком.",
      "Цвет оружия по-прежнему зависит от выбранного облика героя: окрашиваются дол меча, плечи лука, гарды кинжалов и навершие фонаря.",
    ],
    image: 'armory.webp',
    link: { label: 'Герои', to: 'champions' },
  },
  {
    day: '2026-11-28',
    title: 'Магазин закрывается после первой покупки',
    body: [
      "В начале матча 5 на 5 магазин открывается поверх вашей базы, чтобы вы сразу могли купить первый предмет. Раньше он оставался открытым, пока вы не нажимали кнопку закрытия. Теперь после покупки первого предмета магазин автоматически закрывается, если оставшегося золота хватает только на расходник, и больше не мешает обзору.",
      "Чтобы снова открыть магазин, нажмите P или коснитесь кнопки «Магазин» на телефоне.",
    ],
    link: { label: 'Играть в режиме 5 на 5', to: 'play' },
  },
  {
    day: '2026-11-28',
    title: 'Маулдрам — новая схватка в Терновнике',
    body: [
      "В Терновнике появился четвёртый тип схватки — Маулдрам. Бой проходит на Утёсах: через двенадцать секунд после высадки появляется Чернокрушитель, и начинается гонка за нанесённый ему урон. Каждый ваш удар засчитывается, а игрок, нанёсший последний удар, получает ещё 400 очков.",
      "Соперники тоже стремятся добраться до чудовища. Устранение противника приносит пятую часть его набранного счёта. После гибели вы теряете пять секунд и время на возвращение, поэтому схватка вокруг чудовища не менее важна, чем атаки по нему. Следите за его ударом по земле: побеждает тот, кто нанёс больше всего урона к окончанию раунда на отметке 1:40.",
      "Боты также сражаются за Чернокрушителя.",
    ],
    link: { label: 'Играть в Терновник', to: 'play' },
  },
  {
    day: '2026-11-27',
    title: 'Классический режим 5 на 5 запускается автоматически',
    body: [
      "Раньше после выбора классического режима 5 на 5 вы попадали в очередь и ждали, пока соберутся игроки, либо вручную запускали матч с ботами. Теперь матч автоматически начинается через восемь секунд после входа в очередь: свободные места занимают боты, а на карточке отображается обратный отсчёт.",
      "Все игроки, которые присоединятся в течение этих восьми секунд, попадут в один матч. Кнопка запуска по-прежнему позволяет не ждать и начать сразу.",
    ],
    link: { label: 'Играть в режиме 5 на 5', to: 'play' },
  },
  {
    day: '2026-11-27',
    title: 'Исмер — Фонарь перемен',
    body: [
      "На поле выходит тринадцатый герой — Исмер, Фонарь перемен. Её фонарь позволяет меняться местами с другими героями: за одно мгновение она и выбранная цель оказываются на местах друг друга, а между точками остаётся янтарный след.",
      "«Искра фитиля» выпускает замедляющий луч света. «Подвешенный фонарь» размещает впереди фонарь, который лечит союзников и раскрывает врагов; повторное применение возвращает Исмер на исходное место. «Искра подмены» меняет её местами с первым вражеским героем, которого заденет. «Вместо меня» находит ближайшего к прицелу героя — союзника или врага: союзника Исмер укрывает щитом и занимает его место, а врага притягивает и удерживает. Раненые союзники рядом с ней передвигаются быстрее.",
      "Исмер играет на нижней линии в роли поддержки в режиме 5 на 5 и на Вандерсиде. Боты тоже умеют выбирать её. Герой стоит 500 лавров и доступен в четырёх обликах: стандартном, «Пепельный фонарь», «Болотный свет» и «Сумрачное стекло».",
    ],
    image: 'ysmer.webp',
    link: { label: 'Герои', to: 'champions' },
  },
  {
    day: '2026-11-26',
    title: 'Королевская битва и Терновник работают плавнее',
    body: [
      "Режим 5 на 5 уже несколько дней обрабатывает обновления с той же скоростью, с какой идёт матч. Теперь так же работают королевская битва, Терновник и просмотр текущих матчей.",
      "Даже при нестабильном или медленном соединении герои, боты и умения на планете движутся плавно, без рывков и остановок. Ваш герой по-прежнему мгновенно реагирует на ваши нажатия.",
    ],
    link: { label: 'Играть', to: 'play' },
  },
  {
    day: '2026-11-26',
    title: 'Как вернуться на свою линию',
    body: [
      "После возвращения на линию рядом с вами снова появляется карточка маршрута. Нажмите на неё или коснитесь экрана телефона, чтобы герой пошёл обратно на свою линию или к лагерям в лесу. Золотая стрелка рядом с героем и отметка на мини-карте показывают путь.",
      "Подсказка появляется после закрытия магазина. Если закрыть её собственной кнопкой, она больше не появится до конца матча.",
    ],
    link: { label: 'Играть', to: 'play' },
  },
  {
    day: '2026-11-25',
    title: 'Плавная игра даже на слабых устройствах',
    body: [
      "На компьютерах и телефонах, которые отображают матч всего в несколько кадров в секунду, раньше приходилось ждать двадцать секунд и дольше, прежде чем игра начинала нормально отрисовываться. Это касалось даже высадки на планету.",
      "Теперь игра определяет возможности устройства уже в первые секунды — в том числе во время вращения планеты перед высадкой — и сразу снижает нагрузку на отрисовку. Поэтому высадка и первый бой проходят плавнее. Если устройство тормозило только во время загрузки матча, полная детализация возвращается сразу после проверки его возможностей.",
    ],
    link: { label: 'Играть', to: 'play' },
  },
  {
    day: '2026-11-23',
    title: 'Более плавные сетевые матчи 5 на 5',
    body: [
      "При нестабильном соединении обновления матча 5 на 5 могут приходить неравномерно: несколько сразу, а затем короткая пауза. Из-за этого изображение раньше дёргалось и замирало.",
      "Теперь игра применяет обновления в темпе самого матча и при необходимости задерживает их всего на несколько сотых секунды. Герои, миньоны и умения движутся плавно, а ваш герой по-прежнему мгновенно реагирует на нажатия.",
    ],
    link: { label: 'Играть', to: 'play' },
  },
  {
    day: '2026-11-23',
    title: 'Покупайте предметы во время возрождения',
    body: [
      "Когда золота хватает на предмет, который рекомендует магазин, подсказка появляется прямо на экране возрождения. Она сообщает, что магазин можно открыть клавишей или специальной кнопкой.",
      "Подсказка также появляется, когда вы снова оказываетесь у фонтана. Если меню паузы открыто во время гибели, таймер продолжает учитывать время ожидания.",
    ],
    link: { label: 'Играть', to: 'play' },
  },
  {
    day: '2026-11-23',
    title: 'Эмберстрей — новая схватка в Терновнике',
    body: [
      "В Терновнике появился третий тип схватки — Эмберстрей. В центре Тернового сада находится кольцо света. Оно неподвижно первые двенадцать секунд, затем медленно перемещается к следующей точке, останавливается и снова движется.",
      "Каждая секунда внутри кольца засчитывается вам. Секунды соперников тоже идут в счёт, поэтому нужно вытеснить их и удерживать зону, пока она перемещается. После гибели вы теряете пять секунд и время на возвращение — выбирайте сторону, в которую движется кольцо. Побеждает тот, кто удерживал свет дольше остальных к окончанию раунда на отметке 1:40.",
      "Кольцо становится золотым, когда ближе всех к его центру находитесь вы, и красным, когда внутри находится соперник. Боты тоже борются за контроль над ним.",
    ],
    link: { label: 'Играть в Терновник', to: 'play' },
  },
  {
    day: '2026-11-22',
    title: 'Ядро бури открывает бой: Первый разряд',
    body: [
      "Завершённый предмет для магов получил собственный пассивный эффект — «Первый разряд». Умения наносят на 12% больше урона цели, у которой осталось более 70% здоровья. «Метка смерти» помогает завершить бой, а «Первый разряд» — начать его: первое заклинание попадает особенно больно.",
      "«Ядро бури» теперь даёт 160 единиц силы умений вместо 175, чтобы компенсировать новый эффект. Боты, которые собирают этот предмет, тоже получают «Первый разряд» — на линиях и на Вандерсиде.",
    ],
    link: { label: 'Играть', to: 'play' },
  },
  {
    day: '2026-11-19',
    title: 'Возвращение после гибели рядом с тайником',
    body: [
      "Если вы погибли во время королевской битвы, теперь можно выбрать точку возвращения рядом с тайником. Пока идёт отсчёт, коснитесь глобуса и укажите место — после возрождения вы появитесь именно там.",
      "Боты возвращаются по тому же правилу. Если рядом с выбранной точкой нет тайника, вы появитесь у края зоны его света.",
    ],
    link: { label: 'Играть', to: 'play' },
  },
  {
    day: '2026-11-17',
    title: 'Не выбрали место высадки? Вы появитесь рядом с тайником',
    body: [
      "Если не выбрать точку на глобусе перед высадкой, игра автоматически отправит вас к ближайшему тайнику. Как и прежде, союзники приземляются неподалёку, поэтому иногда сначала придётся отбить тайник у противников.",
      "Если вы выберете точку на глобусе, герой приземлится точно в указанном месте.",
    ],
    link: { label: 'Играть', to: 'play' },
  },
  {
    day: '2026-11-15',
    title: 'Играйте с друзьями без регистрации',
    body: [
      'A private lobby no longer needs an account. Press Play with friends on the front page, or the Private lobby tile on your home, and share the invite link or its six-letter code.',
      'A friend who opens the link sees whose lobby it is and how many are already in. They pick the name they will play under, which is also their name on the ladder, and press Join the lobby. If they would rather sign in or make an account first, the invitation waits for them. A code typed under the ways to play on the front page works too.',
      'The lobby also stays open after its match. On the end screen, Back to the lobby takes you back to the same lobby with the same code, on the side you played, and the host starts the next one. The link keeps working: a friend who opens it during a match waits in the lobby and plays the next one. A party you queue from the lobby comes back to it after its match too.',
      'As host, you can remove someone from your lobby. As before, a lobby match is never rated and scores no points on the ladder.',
    ],
    link: { label: 'Играть с друзьями', to: 'play' },
  },
  {
    day: '2026-11-15',
    title: 'Сумрачное стекло: четвёртый облик каждого героя',
    body: [
      'All twelve champions now have a fourth skin, Gloamglass: a body of dark glass lit from within, each champion in their own glow. It is the same line across the whole roster, so a crew can match.',
      'Pick it under the champion card before a match, in the battle royale, in Thornfray and in a 5v5, or for your own bot in the Academy. In the battle royale, the house bots wear it too.',
    ],
    link: { label: 'Играть', to: 'play' },
  },
  {
    day: '2026-11-10',
    title: 'Пламенный клык и Чернокрушитель раньше пробуждаются в режиме «Возрождение»',
    body: [
      "В режиме «Возрождение» два крупных чудовища Вандерсида теперь появляются на отметке 1:40 вместо 3:00. Предупреждение о них появляется на 1:10 — сразу после первой высадки семян, а таймеры видны у края экрана.",
      "Последний удар приносит два предмета из вашей сборки, полностью восстанавливает здоровье и ману и даёт прививку Сердцевины. Все игроки видят, кто победил чудовище. В режиме «Возрождение» возвращение недорого обходится, поэтому не упускайте возможность перехватить добычу. После гибели чудовище появляется снова через две с половиной минуты. В режиме «Одна жизнь» время появления остаётся прежним — 3:00.",
    ],
    link: { label: 'Играть', to: 'play' },
  },
  {
    day: '2026-11-09',
    title: 'Предупреждение перед передачей героя боту',
    body: [
      "В матче 5 на 5 с другими игроками герой, который не получает приказов в течение двух минут, передаётся под управление бота, чтобы матч оставался честным для остальных. Раньше это происходило без предупреждения.",
      "Теперь после полутора минут бездействия игра предупреждает вас об этом. Если вы открыли другую вкладку, в заголовке появится сообщение «Вы ещё здесь?». Любой приказ в следующие 30 секунд оставит героя под вашим управлением.",
    ],
    link: { label: 'Играть', to: 'play' },
  },
  {
    day: '2026-11-06',
    title: 'Умения подсвечиваются в первом бою',
    body: [
      "На Вандерсиде герой, который сражается только обычными атаками, часто проигрывает дуэли. Теперь после первого полученного удара, если вы ещё не применяли умения в этом матче, все доступные для применения умения подсвечиваются золотым цветом на панели.",
      "Нажмите на подсвеченное умение или коснитесь его на телефоне — подсветка исчезнет до конца матча.",
    ],
    link: { label: 'Играть', to: 'play' },
  },
  {
    day: '2026-11-05',
    title: 'Передвигайтесь клавишами со стрелками',
    body: [
      "Большинство игроков по-прежнему перемещаются нажатием на землю, но теперь можно использовать и клавиши со стрелками. Удерживайте клавишу, чтобы герой продолжал идти в выбранном направлении. Две клавиши одновременно задают движение по диагонали, а после отпускания герой остановится.",
      "Управление работает в режиме 5 на 5, на Вандерсиде и в Терновнике. Клавиши Q, W, E, R, A, S и знаки сохраняют свои функции.",
    ],
    link: { label: 'Играть', to: 'play' },
  },
  {
    day: '2026-11-03',
    title: 'Звёздный сад быстрее загружается при медленном соединении',
    body: [
      "Звёздный сад — большая карта, и при медленном соединении экран загрузки раньше мог оставаться открытым несколько минут, пока матч уже шёл без вас.",
      "Теперь игра оценивает скорость загрузки карты. Если полная версия будет загружаться слишком долго, она автоматически выбирает облегчённую карту, которую уже используют телефоны: тот же Звёздный сад, но с текстурами меньшего размера. Благодаря этому вы гораздо быстрее попадаете на свою линию.",
    ],
  },
  {
    day: '2026-11-02',
    title: 'Все герои на экране выбора королевской битвы',
    body: [
      "На экране выбора героя для королевской битвы теперь все двенадцать героев расположены в два ряда. На телефоне в горизонтальной ориентации Ниск и Остранд раньше оказывались за пределами карточки и были недоступны для выбора. Теперь они стоят рядом с остальными.",
      "На невысоких окнах компьютера ряды больше не перекрывают друг друга, а кнопки «Случайный герой» и «Назад» остаются на карточке.",
    ],
    link: { label: 'Играть', to: 'play' },
  },
  {
    day: '2026-11-01',
    title: 'Остранд — Клятвенный клинок',
    body: [
      "На поле выходит двенадцатый герой — Остранд, Клятвенный клинок. Это рыцарь, который выбирает одну цель и не отпускает её. Первый вражеский герой, по которому он попадает, становится его Клятвенным и отмечается красным знаменем, видимым обеим командам. Рядом с Клятвенным Остранд быстрее передвигается и сильнее бьёт. Устранение этой цели лечит его и снова подготавливает «Рывок копья».",
      "«Рывок копья» наносит удар по линии и замедляет врагов, особенно Клятвенного. «Знамя» укрепляет союзников и раскрывает врагов поблизости. «Бросок перчатки» назначает Клятвенным того, кого заденет; повторное применение позволяет стремительно броситься к цели. «Поле клятвы» возводит каменное кольцо вокруг Остра́нда и его Клятвенного: несколько секунд никто не может войти или выйти пешком либо рывком, хотя снаряды свободно пролетают. Внутри кольца Остранд получает меньше урона от героев снаружи.",
      "Остранд играет на верхней линии в роли бойца в режиме 5 на 5 и на Вандерсиде. Боты тоже умеют выбирать его. Герой стоит 500 лавров и доступен в трёх обликах: стандартном, «Алебастр» и «Зимняя клятва».",
    ],
    image: 'ostrand.webp',
    link: { label: 'Герои', to: 'champions' },
  },
  {
    day: '2026-10-28',
    title: 'Больше времени на осмотр после подключения',
    body: [
      "Если вы подключаетесь к уже начавшемуся матчу «Возрождение», ваш герой теперь остаётся неуязвимым до 15 секунд или до первого приказа — раньше было только 6 секунд. Вы успеете осмотреться и прочитать подсказки, пока рядом продолжается бой.",
      "Как и прежде, первое перемещение, атака или применение умения завершает защиту.",
    ],
  },
  {
    day: '2026-10-24',
    title: 'Нажмите на тайник, чтобы открыть его',
    body: [
      "Теперь нажатие на светящийся тайник или на землю рядом с ним направляет героя прямо к сундуку, на расстояние, с которого его можно открыть. Раньше нажатие на сам сундук иногда останавливало героя в шаге от него, и открыть тайник не получалось.",
      "Подойдите вплотную и остановитесь — тайник откроется.",
    ],
  },
  {
    day: '2026-10-21',
    title: 'Открытие тайника не прерывается из-за проходящего врага',
    body: [
      "Пока герой открывает тайник, он больше не начинает автоматически атаковать противника, который случайно подошёл на расстояние удара. Раньше такая атака прерывала открытие.",
      "Теперь герой удерживает атаку, пока тайник не откроется. Если противник сам нанесёт удар, герой, как и прежде, начнёт защищаться. Правило действует для всех героев, включая ботов.",
    ],
  },
  {
    day: '2026-10-20',
    title: 'Терновник: восемь героев и шесть схваток',
    body: [
      'A new way to play on the Wanderseed. Eight champions land on a Thornyard, a small part ' +
        "of the planet around one region's heart, and play a bout of a minute and a half or so " +
        'to a rule of its own. Each bout pays bushels by place, five to the first down to none ' +
        'for the last three. Five bouts, then the Final, where every place pays double, and the ' +
        'most bushels wins the Thornfray.',
      'Two kinds of bout to start with. In Lastwick you have one life, the light closes fast, ' +
        'and the last one standing wins. In Starglean a fall costs five seconds: open caches for ' +
        'one each, a golden one for two and a Seedfall cache for three, take one from whoever ' +
        'you bring down, and the most gleaned when the clock runs out wins.',
      'You keep your champion for the whole match, and every bout lands you a level higher with ' +
        "more of your build. Between two bouts, ten seconds over the globe show everyone's " +
        'bushels and the next rule while you pick where to land, and the last winner picks a ' +
        'Graft for the next bout. House bots take every seat nobody does.',
      'Takedowns, assists and caches score on the ladder as in the battle royale, and the end ' +
        'pays the top three. Press Thornfray under the gold button on the front page, or its ' +
        'tile on your home.',
    ],
    image: 'thornfray.webp',
    link: { label: 'Играть в Терновник', to: 'play' },
  },
  {
    day: '2026-10-18',
    title: 'Первая высадка семян',
    body: [
      'Respawn on the Wanderseed no longer waits two minutes for its first Seedfall. Thirty ' +
        'seconds after landing, two seeds are called; a minute in, they hit the ground.',
      'Each leaves a Seedfall cache: a piece of your build, a full heal and the pick of a Heartwood ' +
        'Graft for whoever opens it first. The five Seedfalls that follow keep their times, and One ' +
        'life keeps its calm.',
    ],
    link: { label: 'Играть', to: 'play' },
  },
  {
    day: '2026-10-18',
    title: 'Указатель на ближайший тайник',
    body: [
      'Caches hold the pieces of your build on the Wanderseed. Until you open your first one ' +
        'in a match, a pale blue pointer at the edge of the screen shows the way to the nearest ' +
        'cache in the light, with how far it is.',
      'Walk up to it and stand still beside it: the ring fills, and the piece is yours.',
    ],
    link: { label: 'Играть', to: 'play' },
  },
  {
    day: '2026-10-15',
    title: 'Команды на Вандерсиде',
    body: [
      'The battle royale plays in crews now, as well as alone. On the card where you pick your ' +
        'champion, choose Solo, Trios or Fives: sixteen crews of three, or ten crews of five, in ' +
        'Respawn and in One life.',
      'A crew shares its sight and cannot hurt itself. It lands together, and a fall in Respawn ' +
        'brings you back beside a crewmate who is clear of a fight. Your crewmates wear the blue ' +
        'of an ally, and the bots in your crew keep close to you.',
      'Respawn counts every takedown your crew lands, and the crew with the most when the last ' +
        'light goes out wins. In One life a fall is still final: you watch your crew fight on, ' +
        'and the last crew standing wins.',
    ],
    image: 'crews.webp',
    link: { label: 'Играть', to: 'play' },
  },
  {
    day: '2026-10-15',
    title: 'Тренировочная зона: испытайте героя на боевых столбах',
    body: [
      'Practice has a third choice under Enemy bots: None (Range). Your champion starts alone ' +
        'in its base, with no minions, no camps and no bots, and two Strikeposts standing just ' +
        'past the Sanctum.',
      'The Bare Strikepost has no armor and no magic resist, the Plated one has plenty of both, ' +
        'so you can see how a spell lands on a carry and on a tank. Neither ever falls: leave ' +
        'one alone for four seconds and it fills up again.',
    ],
    link: { label: 'Открыть тренировку', to: 'play' },
  },
  {
    day: '2026-10-11',
    title: 'Чернокрушитель получил собственную модель',
    body: [
      'The creature of the top ring has its own body at last: some fourteen metres of stone ' +
        'and void that climbs out of a rift in the ground when it rises, at six and a half ' +
        'minutes into a match.',
      'It strikes slowly and hard, and it alternates two blows: a slam of one forepaw, then the ' +
        'Crush, where it rears and brings both paws down. Whoever stands in the disk under the ' +
        'paw takes the hit; step out while the paw is still rising and it lands on nothing.',
      'Each blow also throws a rain of stones across the ring. Every stone lands on its own ' +
        'mark a couple of seconds later and hurts whoever is under it, so a fight with the ' +
        'Voidmaul is a fight with the ground too.',
    ],
    image: 'voidmaul.webp',
    link: { label: 'Играть', to: 'play' },
  },
  {
    day: '2026-10-06',
    title: 'Сок живицы: напиток для тяжёлой линии',
    body: [
      'The shop sells its first drink. A Sapdraught costs 50 gold and gives back 150 health ' +
        'over ten seconds, wherever you are. A hit does not stop it, so a lost trade is no ' +
        'longer a walk home. One works at a time, and you can carry two.',
      'Click it in your bag or press its number to drink it; on a phone, a Drink button joins ' +
        'the touch bar while you carry one. The house bots drink by the same rule: they leave ' +
        'the fountain with one and reach for it when a fight goes badly.',
    ],
    link: { label: 'Играть', to: 'play' },
  },
  {
    day: '2026-10-03',
    title: 'Вандерсид: королевская битва на пятьдесят героев',
    body: [
      'A new way to play: fifty champions on the Wanderseed, a small planet you can walk all ' +
        'the way round. Pick where you land, open the glowing caches for the next piece of your ' +
        'build, take the launch pads across the world, and stay in the light: the Dusk closes in ' +
        'five phases and burns whoever it catches outside.',
      'Two rule sets. In Respawn a death costs five seconds, and the most takedowns when the ' +
        'last light goes out wins. In One life you get one, and the last one standing wins.',
      'House bots fill every seat nobody takes, each with a name of its own and a bot mark ' +
        'beside it, so you always know who is a person. Play now on the front page lands you in ' +
        'Respawn, and the classic 5v5 is one click away.',
    ],
    image: 'wanderseed.webp',
    link: { label: 'Играть в королевскую битву', to: 'play' },
  },
  {
    day: '2026-09-30',
    title: 'Каждый матч приносит очки рейтинга',
    body: [
      'The ladder now counts everyone who plays, accounts and Guests on one list. Every public ' +
        'match scores points for what you do in it: a last hit, a kill, an assist, a tower your ' +
        'team takes, a creature, the win. Points are banked the moment they land, so a match you ' +
        'leave early keeps what it gave you.',
      'None of it needs an account. Press Play on the front page, and your first last hit puts ' +
        'your name on the ladder. At the end of the match, or in the pause menu, pick the name you ' +
        'want beside your points.',
      'Points count double when a person plays against you, and half again when one plays beside ' +
        'you; against the gentle bots a first match meets, they count half. An account keeps your ' +
        'points on every device, and making one in the same browser brings them along.',
    ],
    link: { label: 'Рейтинг', to: 'ladder' },
  },
  {
    day: '2026-09-30',
    title: 'Пламенный клык выходит из огня',
    body: [
      'The Pyrefang, the creature of the bot ring, has a body of its own. The stand-in shape ' +
        'is retired; in its place prowls a rigged beast with lava in the cracks of its hide, ' +
        'flames flickering along its back and embers rising off it. It walks like a big cat, ' +
        'watches while it waits, and turns to face whoever comes for it.',
      'It no longer simply appears. A column of fire bursts from the ring, crowned where the ' +
        'platform ends, and the Pyrefang uncurls inside it, gets to its feet and roars. Its ' +
        'bite is timed so the jaws close when the hit lands, and when it falls it plays its ' +
        'death before the body fades. The Ascendant rises through the same fire.',
      'Nothing in the numbers moved: its size on the ground, its reach, its health and its ' +
        'rewards are the ones you fought yesterday.',
    ],
    image: 'pyrefang.webp',
    link: { label: 'Играть', to: 'play' },
  },
  {
    day: '2026-09-30',
    title: 'Выберите линию до начала матча',
    body: [
      'Champion select now asks where you are going: top lane, mid lane, bot lane or the ' +
        "forest. Your champion's own lane is picked for you until you pick another, and your " +
        'teammates see your choice as you make it. A lane that is full is greyed out for the ' +
        'rest of your team: first come, first served. Any champion may take the forest; one ' +
        'that is not built for it is told the camps will be slow.',
      'The bots now line up around what the people on their team chose. Take the forest and ' +
        'there is no house Jungler beside you; take mid and the house brings a top laner ' +
        'instead. Bot teams also stopped leaving mid empty now and then.',
      'Once the match starts, a card names your lane and a tap on it walks you there, the lane ' +
        'is drawn on the minimap, and an arrow beside your champion points the way until you ' +
        "arrive. Joining a match in progress in place of a bot tells you that bot's lane the " +
        'same way.',
    ],
    link: { label: 'Играть', to: 'play' },
  },
  {
    day: '2026-09-18',
    title: 'Эловен получила собственную модель',
    body: [
      'Elowen, Mistward, has a body of her own, the fourth of the roster after Korrath, Vesk ' +
        'and Sylra. The ghost she borrowed from a shared pack is retired; in her place hovers ' +
        'the spirit of the splash art, halo above her head, her sleeves, skirt and hair on ' +
        'chains of their own that swing with every gesture. Eight movements were made for her: ' +
        'the levitation she idles in, the glide she moves by, the open hand of a basic attack, ' +
        'one gesture per spell, and the death, in which she folds and dissipates upward.',
      'Her mist is modelled beside her rather than drawn on the fly. The auto leaves her ' +
        'hand as a wisp and bursts where it lands, the Mist Lance flies from her palm and ' +
        'unfurls on what it hits, the Veil is laid down as a curtain over the ground, the ' +
        'Drifting Step flashes at both ends of the blink with a streak between them, and the ' +
        'Whiteout comes down as a storm that fills her circle.',
      'Nothing in the numbers moved: her ranges, damage and durations are the ones you ' +
        'played last week. Six champions still wear the shared bodies; they will get theirs ' +
        'one at a time.',
    ],
    image: 'elowen.webp',
    link: { label: 'Герои', to: 'champions' },
  },
  {
    day: '2026-09-16',
    title: 'Сильра получила собственную модель',
    body: [
      'Sylra, Thornweaver, has a body of her own, after Korrath and Vesk. The hooded mage ' +
        'she borrowed from a shared pack is retired; in her place stands the witch of the ' +
        'splash art, thorn-wrapped, with her staff in hand and eight movements authored for ' +
        'her: the idle, the cane walk, the swing of a basic attack, one gesture per spell, ' +
        'and the fall, which drops the staff.',
      'Her spells wear effects drawn beside the model. The thorn bolt leaves the tip of the ' +
        'staff and bursts on what it hits, the bramble field grows out of the ground where ' +
        'she plants it, the verdant shell rides whoever she gives it to and bursts when it ' +
        'goes, and the overgrowth erupts into roots where she calls it.',
      'Nothing in the numbers moved: her ranges, damage and durations are the ones you ' +
        'played last week. Seven champions still wear the shared bodies; they will get ' +
        'theirs one at a time.',
    ],
    image: 'sylra.webp',
    link: { label: 'Герои', to: 'champions' },
  },
  {
    day: '2026-09-11',
    title: 'Сражения в лесу',
    body: [
      'The two forests of the Star Orchard are no longer empty ground between the lanes. ' +
        'Three kinds of camp stand in them: the Spinecrest, a lone prowler; the Brackenlings, ' +
        'a pack of three; and the Barkmaw, the brute whose death lends its killer a burst of ' +
        'attack speed for a minute and a half.',
      'Every house team fields a Jungler now, a seat that holds no lane and clears the forest ' +
        'on a round of its own, from the first camps at 0:30 to the fights it joins once it ' +
        'has the levels for them.',
      'The Warden rises at the plaza first, then at a pit drawn among the rooms of the ' +
        'forests, told to nobody until it rises. And the fog covers the two rings and their ' +
        'creatures: a clock is public, a body is seen only with sight on the ring.',
    ],
    image: 'forest.webp',
    link: { label: 'Играть', to: 'play' },
  },
  {
    day: '2026-09-11',
    title: 'Два логова и последнее чудовище',
    body: [
      'The two raised stone circles at the elbows of the side lanes have creatures on them. ' +
        'The Pyrefang rises on the bottom ring at 4:00, the Voidmaul on the top one at 6:30, ' +
        'each back three minutes after its death, and each is sized for a duo: a lone champion ' +
        'takes a minute and leaves bleeding.',
      'Whoever slays one takes its favor for the whole team, permanent, surviving death: ' +
        'Might, Tide and Tempo from the Pyrefang, Bulwark, Swiftness and Resolve from the ' +
        'Voidmaul, each once a match. The Warden keeps the Boon, bigger and temporary, and ' +
        'moves to 12:00.',
      'Late in the match each creature returns as its Ascendant, a body for a full team, ' +
        'whose death hands the Wrath: for 150 seconds the team finishes any champion it brings ' +
        'under a fifth of its health, and every hit burns.',
    ],
    image: 'rings.webp',
    link: { label: 'Играть', to: 'play' },
  },
  {
    day: '2026-09-03',
    title: 'Боты: Академия и Арена',
    body: [
      'An account can field a bot in its seat instead of playing by hand. A bot is a playbook, ' +
        'ordered plays that one deterministic Policy reads inside the sim: never code, and never ' +
        'a model call during a match.',
      'The Academy is where it is written, by talking to the coach or by editing the plays, ' +
        'then sparred against the house bots in seconds. Queue with it, coach it live with a ' +
        'right-click, or deposit it in the Arena and read the Briefing in the morning.',
      'Three ladders rank the three ways to play: by hand, your bot, and a forged champion.',
    ],
    image: 'bots.webp',
    link: { label: 'Открыть Академию', to: 'academy' },
  },
  {
    day: '2026-09-01',
    title: 'Кузница: создайте одиннадцатого героя',
    body: [
      'The Forge builds a champion of your own: a name, a look, stats, four abilities and a ' +
        'passive, described in words and compiled onto the same primitives the ten champions ' +
        'run on. Nothing you write runs as code; the validator and its power budget are the ' +
        'only balance authority.',
      'A forged champion gets a generated model on a turntable, a test drive against bots, ' +
        'and once sealed a place in the gallery where anyone can play it. Everything paid is ' +
        'priced in embers, on one ledger, with every failure refunded.',
    ],
    image: 'forge.webp',
    link: { label: 'Открыть Кузницу', to: 'forge' },
  },
  {
    day: '2026-08-30',
    title: 'v0.1.0: Legends Arena открывает двери',
    body: [
      'A 5v5 MOBA in a browser tab: three lanes, ten champions with full kits, fog of war, ' +
        'items, sigils and skins, an authoritative server for online play, and a practice match ' +
        'against bots that needs no account.',
      'The whole game was vibe coded with Claude in a 48 hour sprint, then polished in the ' +
        'open. The source is on GitHub under the MIT license, with the commit history kept as ' +
        'the build log.',
    ],
    image: 'open.webp',
    link: { label: 'Играть', to: 'play' },
  },
];
