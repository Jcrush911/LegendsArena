// The landing's presence line (src/ui/landing_presence.ts, ADR 0025): what
// it says when people are on, and that it says nothing when nobody is.

import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  fetchPresence,
  PRESENCE_ROUTE,
  presenceAfter,
  presenceLine,
  thornfrayLine,
} from '../src/ui/landing_presence';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

describe('the presence line', () => {
  it('says so when a match someone can join has people in it', () => {
    expect(presenceLine({ playing: 1, queued: 0, joinable: true })).toMatch(/Сейчас кто-то играет/);
    expect(presenceLine({ playing: 3, queued: 0, joinable: true })).toMatch(/^Сейчас в матчах: 3/);
  });

  it('falls back to the queue, and says nothing when nobody is on', () => {
    expect(presenceLine({ playing: 2, queued: 1, joinable: false })).toMatch(/В очереди ожидают/);
    expect(presenceLine({ playing: 0, queued: 2, joinable: false })).toMatch(
      /^В очереди ожидают игроков: 2/,
    );
    expect(presenceLine({ playing: 2, queued: 0, joinable: false })).toBeNull();
    expect(presenceLine({ playing: 0, queued: 0, joinable: false })).toBeNull();
  });

  it('says a battle royale is on and the time it has left, counting people only', () => {
    // Respawn always has a match running to drop into: the line says so
    // and how long it runs, and never counts the house bots as people.
    const none = { playing: 0, queued: 0, joinable: false };
    const on = { ...none, royale: { playing: 0, joinable: true, endsInS: 372 } };
    expect(presenceLine(on)).toBe('Королевская битва уже идёт. До конца: 6:12. Присоединяйтесь.');
    const someone = { ...none, royale: { playing: 1, joinable: true, endsInS: 372 } };
    expect(presenceLine(someone)).toBe('Сейчас кто-то играет на Вандерсиде. Присоединяйтесь.');
    const two = { ...none, royale: { playing: 2, joinable: true, endsInS: 372 } };
    expect(presenceLine(two)).toMatch(/^Сейчас на Вандерсиде играют: 2/);
    // Nothing to drop into: the 5v5's line, or nothing.
    const shut = { ...none, royale: { playing: 0, joinable: false, endsInS: null } };
    expect(presenceLine(shut)).toBeNull();
    // The clock runs down between two reads, and stops at the end.
    expect(presenceLine(presenceAfter(on, 12_400))).toMatch(/До конца: 6:00/);
    expect(presenceLine(presenceAfter(on, 400_000))).toBeNull();
  });

  it('reads the route, and answers null for anything it cannot trust', async () => {
    let asked = '';
    const ok = (async (input: RequestInfo | URL) => {
      asked = String(input);
      return new Response(JSON.stringify({ playing: 2, queued: 0, joinable: true }));
    }) as typeof fetch;
    expect(await fetchPresence(ok)).toEqual({ playing: 2, queued: 0, joinable: true });
    const royale = (async () =>
      new Response(
        JSON.stringify({
          playing: 0,
          queued: 0,
          joinable: false,
          royale: { playing: 0, joinable: true, endsInS: 300 },
        }),
      )) as typeof fetch;
    expect((await fetchPresence(royale))?.royale).toEqual({
      playing: 0,
      joinable: true,
      endsInS: 300,
    });
    expect(asked).toBe(PRESENCE_ROUTE);
    const bad = (async () => new Response(JSON.stringify({ playing: 'x' }))) as typeof fetch;
    expect(await fetchPresence(bad)).toBeNull();
    const gone = (async () => {
      throw new Error('down');
    }) as typeof fetch;
    expect(await fetchPresence(gone)).toBeNull();
  });

  it("says the Thornfray's gathering, then the people in one, on its own way in", () => {
    const none = { playing: 0, queued: 0, joinable: false };
    // No block from an older server, or nobody in either: nothing said.
    expect(thornfrayLine(none)).toBeNull();
    expect(thornfrayLine({ ...none, thornfray: { playing: 0, gathering: 0 } })).toBeNull();
    // A gathering to join comes first: the way in joins it.
    expect(thornfrayLine({ ...none, thornfray: { playing: 5, gathering: 2 } })).toBe(
      'Сбор игроков: 2 из 8. Присоединяйтесь.',
    );
    expect(thornfrayLine({ ...none, thornfray: { playing: 0, gathering: 1 } })).toBe(
      'Сбор игроков: 1 из 8. Присоединяйтесь.',
    );
    expect(thornfrayLine({ ...none, thornfray: { playing: 1, gathering: 0 } })).toBe(
      'Сейчас идёт схватка в Терновнике.',
    );
    expect(thornfrayLine({ ...none, thornfray: { playing: 3, gathering: 0 } })).toBe(
      'Сейчас в схватке участвуют: 3.',
    );
    // One line in a phone's column held upright, as scripts/e2e_landing.mjs
    // measures it: 32 characters at most.
    for (const t of [
      { playing: 0, gathering: 8 },
      { playing: 48, gathering: 0 },
    ]) {
      expect((thornfrayLine({ ...none, thornfray: t }) ?? '').length).toBeLessThanOrEqual(32);
    }
    // The line over the gold button never counts it: that button plays
    // Respawn, never a Thornfray.
    expect(presenceLine({ ...none, thornfray: { playing: 3, gathering: 2 } })).toBeNull();
  });

  it("reads the Thornfray's block, and leaves out one it cannot trust", async () => {
    const answer = (thornfray: unknown) =>
      (async () =>
        new Response(
          JSON.stringify({ playing: 0, queued: 0, joinable: false, thornfray }),
        )) as typeof fetch;
    expect((await fetchPresence(answer({ playing: 4, gathering: 1 })))?.thornfray).toEqual({
      playing: 4,
      gathering: 1,
    });
    for (const bad of [null, 'x', { playing: 2 }, { playing: -1, gathering: 0 }]) {
      const read = await fetchPresence(answer(bad));
      expect(read).not.toBeNull();
      expect(read?.thornfray).toBeUndefined();
    }
  });

  it('is really gone when nobody is on, not an empty box', () => {
    // The landing styles the line with display: flex, which beats the
    // browser's own [hidden]; the page must hide it again explicitly.
    const landing = readFileSync(path.join(ROOT, 'src/ui/landing.ts'), 'utf8');
    expect(landing).toContain('.pg.land .pg-presence[hidden] { display: none; }');
  });
});
