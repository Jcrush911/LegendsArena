// What the queue's card says (the Ranked queue, the Forge queue) (ui/menu.ts showQueue), pure. The
// queue starts with bots by itself a few seconds after the first person
// queues (server/matchmaker.ts QUEUE_START_MS), so the card counts that
// down and says who else is in, rather than a tally toward ten that
// reads as a wait for nine strangers. Start skips the count.

export interface QueueText {
  status: string;
  button: string;
}

export function queueText(count: number, startsIn: number | null, ready: boolean): QueueText {
  const who = count <= 1 ? 'Вы пока единственный игрок в очереди.' : `Игроков в очереди: ${count}.`;
  if (ready) return { status: `${who} Начинаем матч с ботами…`, button: 'Начинаем…' };
  if (startsIn === null) return { status: who, button: 'Начать с ботами' };
  const when = startsIn <= 0 ? 'сейчас' : `через ${startsIn} с`;
  return {
    status: `${who} Матч заполнится ботами и начнётся ${when}. Игроки, вставшие в очередь до начала, тоже присоединятся.`,
    button: 'Начать с ботами',
  };
}
