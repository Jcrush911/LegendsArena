// Small shared text layer for the HTML UI. The Yandex Games SDK language
// is selected at boot; browser language is the fallback outside the platform.
export type GameLanguage = 'en' | 'ru';

let language: GameLanguage = 'ru';

const RU: Record<string, string> = {
  Play: 'Играть',
  'About the game': 'Об игре',
  'Enter the arena': 'Войти на арену',
  News: 'Новости',
  'The ladder': 'Таблица рейтинга',
  'Five ways to play': 'Режимы игры',
  'Play the 5v5': 'Играть 5 на 5',
  'Play with friends': 'Играть с друзьями',
  'Private lobby': 'Своя комната',
  'Respawn': 'Возрождение',
  'One life': 'Одна жизнь',
  'Battle royale': 'Королевская битва',
  'Classic 5v5': 'Классика 5 на 5',
  'Star Orchard': 'Звёздный сад',
  'Wanderseed': 'Странник',
  'Thornfray': 'Торнфрей',
  'Solo': 'Одиночка',
  'Trios': 'Тройки',
  'Fives': 'Пятёрки',
  'Play Respawn': 'Играть: Возрождение',
  'Play One life': 'Играть: Одна жизнь',
  'Play Thornfray': 'Играть: Торнфрей',
  'Open the repository': 'Открыть репозиторий',
  'Create a free account': 'Создать аккаунт',
  'Keep it on every device': 'Сохранить прогресс',
  'Play online': 'Играть онлайн',
  'Play now': 'Играть сейчас',
  'Play with friends': 'Играть с друзьями',
  'Open a lobby': 'Создать лобби',
  'Private lobby': 'Приватное лобби',
  Ranked: 'Рейтинг',
  Practice: 'Тренировка',
  Champions: 'Герои',
  'Champion select': 'Выбор героя',
  'Pick your champion (hover for the kit)': 'Выберите героя (наведите, чтобы увидеть способности)',
  'Your lane': 'Ваша линия',
  'Skin (cosmetic only)': 'Облик (только внешний вид)',
  'Pick two sigils (first goes on D, second on F)': 'Выберите две печати (первая — D, вторая — F)',
  'Lock in': 'Подтвердить выбор',
  Back: 'Назад',
  Cancel: 'Отмена',
  Leave: 'Выйти',
  'Leave match': 'Покинуть матч',
  'Return to menu': 'Вернуться в меню',
  'Back to menu': 'В меню',
  Continue: 'Продолжить',
  Settings: 'Настройки',
  Shop: 'Магазин',
  'Close (P)': 'Закрыть (P)',
  'Scoreboard (Tab)': 'Таблица счёта (Tab)',
  'In queue': 'Поиск матча',
  'Joining the queue...': 'Подключаемся к очереди...',
  'Start now with bots': 'Начать сейчас с ботами',
  'Queue as a party': 'Встать в очередь группой',
  'Start match': 'Начать матч',
  'Copy invite link': 'Скопировать ссылку-приглашение',
  'Share this code': 'Поделиться кодом',
  'Play on this side': 'Играть за эту сторону',
  'Empty (bots fill in)': 'Свободно (боты займут места)',
  'Your bots (the bot plays, you coach)': 'Ваши боты (они играют, вы тренируете)',
  'Your forged champions': 'Ваши созданные герои',
  'Community champions (popular first, your liked ones pinned)':
    'Герои сообщества (сначала популярные, избранные закреплены)',
  'Random champion': 'Случайный герой',
  'Your bots': 'Ваши боты',
  Contribute: 'Помочь проекту',
  'Sign in': 'Войти',
  'Create account': 'Создать аккаунт',
  Email: 'Электронная почта',
  Password: 'Пароль',
  Name: 'Имя',
  Save: 'Сохранить',
  Saved: 'Сохранено',
  'Loading...': 'Загрузка...',
  Loading: 'Загрузка',
  Points: 'Очки',
  points: 'очки',
  Wins: 'Победы',
  Losses: 'Поражения',
  Kills: 'Убийства',
  Deaths: 'Смерти',
  Assists: 'Помощь',
  SLAIN: 'ПОВЕРЖЕН',
  BOT: 'БОТ',
  'Auto-lock in': 'Автоблокировка через',
  'The server did not answer.': 'Сервер не отвечает.',
  'No online match yet. Play online to start your career.':
    'Онлайн-матчей пока нет. Сыграйте онлайн, чтобы начать карьеру.',
  Bots: 'Боты',
  'Forge queue': 'Очередь Кузни',
  'Open the Academy': 'Открыть Академию',
  'Play the Forge queue': 'Играть в очереди Кузни',
  'Play offline': 'Играть офлайн',
  'The public queue. House bots fill any seat nobody takes; only a human on each side moves your rating.':
    'Открытая очередь. Боты займут свободные места; рейтинг меняется, только если в обеих командах есть люди.',
  'Field a bot instead of playing by hand. Write its playbook by talking to the coach, spar it in seconds, then seat it and coach it live.':
    'Выставьте бота вместо себя. Создайте ему тактику с тренером, испытайте и помогайте ему прямо во время матча.',
  'The queue for champions built in the Forge, kit and all, on a ladder of its own. Bring yours, or come and meet other people’s.':
    'Очередь для героев из Кузни со своими способностями и отдельным рейтингом. Создайте своего героя или выберите чужого.',
  'Friends, one shared code, never rated.':
    'Играйте с друзьями по общему коду. Матчи не влияют на рейтинг.',
  'A full 5v5 against house bots, offline in this tab.':
    'Полный матч 5 на 5 против ботов без подключения к сети.',
  ATK: 'АТК',
  'Team 1': 'Команда 1',
  'Right-click to sell (70 percent back, at fountain).':
    'Щёлкните правой кнопкой, чтобы продать (возврат 70% у фонтана).',
  'Not rated: rating needs a public queue match with humans on both sides.':
    'Без рейтинга: для изменения рейтинга нужен матч в открытой очереди с людьми в обеих командах.',
  'Build path': 'Сборка предметов',
  'Your email address, please.': 'Введите адрес электронной почты.',
  'If that address is on a confirmed account, a reset link is on its way.':
    'Если адрес привязан к подтверждённому аккаунту, ссылка для сброса уже отправлена.',
  'Both fields, please.': 'Заполните оба поля.',
};

export function setGameLanguage(value: string | null | undefined): void {
  void value;
  language = 'ru';
  if (typeof document !== 'undefined') document.documentElement.lang = 'ru';
}

export function getGameLanguage(): GameLanguage {
  return language;
}

export function t(value: string): string {
  return language === 'ru' ? (RU[value] ?? value) : value;
}
