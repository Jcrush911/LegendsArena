// Предупреждение игроку, который давно не подавал команду: после таймера его героя возьмёт под управление бот.

export const AFK_TITLE_MARK = 'Вы здесь? ';

export function afkWarnLine(seconds: number): string {
  return `Вы здесь? Отдайте любую команду в течение ${seconds} с, иначе бот возьмёт управление вашим героем.`;
}

// Показывается после первой команды игрока.
export const AFK_KEPT_LINE = 'Вы сохранили управление героем.';

// Заголовок вкладки на время предупреждения.
export function afkTitle(title: string, on: boolean): string {
  const bare = title.startsWith(AFK_TITLE_MARK) ? title.slice(AFK_TITLE_MARK.length) : title;
  return on ? AFK_TITLE_MARK + bare : bare;
}
