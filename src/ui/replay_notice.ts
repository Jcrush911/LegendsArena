// Сообщения, объясняющие, почему повтор матча нельзя открыть.

import { REPLAY_VERSION } from '../net/replay';

export interface ReplayRefusal {
  title: string;
  text: string;
}

export function replayRefusal(
  record: { version?: unknown; content?: unknown } | null,
  server: { version: number; content: string } | null,
  clientContent: string,
): ReplayRefusal {
  if (!record || typeof record.version !== 'number') {
    return {
      title: 'Повтор недоступен',
      text: 'Этот повтор больше недоступен: сервер хранит только последние матчи.',
    };
  }
  const serverHasIt =
    server !== null && server.version === record.version && server.content === record.content;
  const pageBehind =
    server !== null && (server.version !== REPLAY_VERSION || server.content !== clientContent);
  if (serverHasIt || pageBehind) {
    return {
      title: 'Игра обновилась',
      text:
        'После открытия этой страницы вышло обновление, а повтор записан уже в новой версии. ' +
        'Обновите страницу и откройте повтор заново.',
    };
  }
  return {
    title: 'Повтор недоступен',
    text:
      'Повтор записан в старой версии игры: герой, предмет или карта с тех пор изменились. ' +
      'Поэтому просмотр показал бы другой матч. Результат в истории матчей остаётся верным.',
  };
}
