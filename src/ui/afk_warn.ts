// The warning a silent 5v5 seat gets before the AFK sweep hands its
// champion to a bot (server/afk.ts): a toast held until the sweep would
// come, and a tab title that says it to a page in the background.

export const AFK_TITLE_MARK = 'Вы ещё здесь? ';

export function afkWarnLine(seconds: number): string {
  return `Отдайте любой приказ в течение ${seconds} с, иначе героя возьмёт под управление бот.`;
}

// Said by the first order after the warning.
export const AFK_KEPT_LINE = 'Герой остаётся под вашим управлением.';

// The tab's title while the warning stands, and back once it is over;
// never marked twice.
export function afkTitle(title: string, on: boolean): string {
  const bare = title.startsWith(AFK_TITLE_MARK) ? title.slice(AFK_TITLE_MARK.length) : title;
  return on ? AFK_TITLE_MARK + bare : bare;
}
