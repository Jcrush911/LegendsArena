// Small shared text layer for the HTML UI. The Yandex Games SDK language
// is selected at boot; browser language is the fallback outside the platform.
export type GameLanguage = 'en' | 'ru';

let language: GameLanguage = 'en';

const RU: Record<string, string> = {
  'Play': 'Играть',
  'Play online': 'Играть онлайн',
  'Play now': 'Играть сейчас',
  'Play with friends': 'Играть с друзьями',
  'Open a lobby': 'Создать лобби',
  'Private lobby': 'Приватное лобби',
  'Ranked': 'Рейтинг',
  'Practice': 'Тренировка',
  'Champions': 'Герои',
  'Champion select': 'Выбор героя',
  'Pick your champion (hover for the kit)': 'Выберите героя (наведите, чтобы увидеть способности)',
  'Your lane': 'Ваша линия',
  'Skin (cosmetic only)': 'Облик (только внешний вид)',
  'Pick two sigils (first goes on D, second on F)': 'Выберите две печати (первая — D, вторая — F)',
  'Lock in': 'Подтвердить выбор',
  'Back': 'Назад',
  'Cancel': 'Отмена',
  'Leave': 'Выйти',
  'Leave match': 'Покинуть матч',
  'Return to menu': 'Вернуться в меню',
  'Back to menu': 'В меню',
  'Continue': 'Продолжить',
  'Settings': 'Настройки',
  'Shop': 'Магазин',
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
  'Contribute': 'Помочь проекту',
  'Sign in': 'Войти',
  'Create account': 'Создать аккаунт',
  'Email': 'Электронная почта',
  'Password': 'Пароль',
  'Name': 'Имя',
  'Save': 'Сохранить',
  'Saved': 'Сохранено',
  'Loading...': 'Загрузка...',
  'Loading': 'Загрузка',
  'Points': 'Очки',
  'points': 'очки',
  'Wins': 'Победы',
  'Losses': 'Поражения',
  'Kills': 'Убийства',
  'Deaths': 'Смерти',
  'Assists': 'Помощь',
  'SLAIN': 'ПОВЕРЖЕН',
  'BOT': 'БОТ',
  'Auto-lock in': 'Автоблокировка через',
  'The server did not answer.': 'Сервер не отвечает.',
  'No online match yet. Play online to start your career.':
    'Онлайн-матчей пока нет. Сыграйте онлайн, чтобы начать карьеру.',
};

export function setGameLanguage(value: string | null | undefined): void {
  language = value?.toLowerCase().startsWith('ru') ? 'ru' : 'en';
  if (typeof document !== 'undefined') document.documentElement.lang = language;
}

export function getGameLanguage(): GameLanguage {
  return language;
}

export function t(value: string): string {
  return language === 'ru' ? (RU[value] ?? value) : value;
}
