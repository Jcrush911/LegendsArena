import { describe, expect, it } from 'vitest';
import { queueText } from '../src/ui/queue_text';

describe('the queue card', () => {
  it('counts down to the bot fill and keeps Start for skipping it', () => {
    const t = queueText(1, 8, false);
    expect(t.status).toBe(
      'Вы пока единственный игрок в очереди. Матч заполнится ботами и начнётся через 8 с. Игроки, вставшие в очередь до начала, тоже присоединятся.',
    );
    expect(t.button).toBe('Начать с ботами');
  });

  it('never reads as a wait for ten people', () => {
    for (const n of [1, 2, 4]) expect(queueText(n, 5, false).status).not.toMatch(/\/ ?10/);
    expect(queueText(3, 2, false).status).toMatch(/^Игроков в очереди: 3\./);
  });

  it('says starting once Start was pressed or the count ran out', () => {
    expect(queueText(1, 0, false).status).toMatch(/начнётся сейчас/);
    expect(queueText(1, 3, true)).toEqual({
      status: 'Вы пока единственный игрок в очереди. Начинаем матч с ботами…',
      button: 'Начинаем…',
    });
  });

  it('with no count told, just who is queued', () => {
    expect(queueText(1, null, false)).toEqual({
      status: 'Вы пока единственный игрок в очереди.',
      button: 'Начать с ботами',
    });
  });
});
