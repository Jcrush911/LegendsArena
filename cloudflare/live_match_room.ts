import { DurableObject } from 'cloudflare:workers';
import { Match, type MatchPick } from '../server/match_core';
import { fillWithBots, TEAM_SIZE } from '../server/bot_fill';
import { parseClientMsg, stepOnWire, type ClientMsg, type ServerMsg } from '../src/net/protocol';
import { assembleStarOrchard, type StarOrchard, type StarOrchardLayout, type StarOrchardManifest } from '../src/sim/content/star_orchard';
import type { TeamId } from '../src/sim/types';

interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> };
  GAME_DB: {
    idFromName(name: string): unknown;
    get(id: unknown): { fetch(request: Request): Promise<Response> };
  };
}
interface LiveSeat {
  socket: WebSocket;
  clientId: number;
  accountId: number;
  name: string;
  intentionalLeave: boolean;
}

export class LiveMatchRoom extends DurableObject {
  private readonly environment: Env;
  private mapPromise: Promise<StarOrchard> | null = null;
  private match: Match | null = null;
  private nextClientId = 1;
  private sockets = new Map<WebSocket, LiveSeat>();
  private reconnectSeats = new Map<number, { name: string; team: TeamId; unitId: number; coach?: true }>();
  private tickTimer: ReturnType<typeof setInterval> | null = null;
  private matchEnded = false;
  private queueTail: Promise<void> = Promise.resolve();

  constructor(ctx: any, env: Env) {
    super(ctx, env);
    this.environment = env;
  }

  async fetch(request: Request): Promise<Response> {
    if (request.headers.get('Upgrade')?.toLowerCase() !== 'websocket') {
      return new Response('WebSocket upgrade required', { status: 426 });
    }
    const cookie = request.headers.get('cookie') ?? '';
    const dbId = this.environment.GAME_DB.idFromName('legends-arena-main');
    const auth = await this.environment.GAME_DB.get(dbId).fetch(new Request('https://accounts.internal/api/me', {
      headers: { cookie },
    }));
    if (!auth.ok) {
      return new Response(JSON.stringify({ error: 'Сначала войдите в аккаунт превью.' }), {
        status: 401,
        headers: { 'content-type': 'application/json; charset=utf-8' },
      });
    }
    const account = await auth.json() as { id?: number; name?: string };
    if (!Number.isSafeInteger(account.id) || typeof account.name !== 'string') {
      return new Response('Invalid account session', { status: 401 });
    }

    for (const existing of this.sockets.values()) {
      if (existing.accountId === account.id) {
        this.removeSeat(existing);
        try { existing.socket.close(4001, 'session moved to another connection'); } catch { /* already closed */ }
      }
    }

    const pair = new WebSocketPair();
    const client = pair[0];
    const server = pair[1];
    server.accept();
    const seat: LiveSeat = {
      socket: server,
      clientId: this.nextClientId++,
      accountId: account.id!,
      name: account.name,
      intentionalLeave: false,
    };
    this.sockets.set(server, seat);
    server.addEventListener('message', (event) => this.onMessage(seat, event.data));
    server.addEventListener('close', () => this.removeSeat(seat));
    server.addEventListener('error', () => this.removeSeat(seat));
    this.send(seat, { t: 'welcome', clientId: seat.clientId, name: seat.name });
    return new Response(null, { status: 101, webSocket: client });
  }

  private async map(): Promise<StarOrchard> {
    this.mapPromise ??= (async () => {
      const read = async <T>(name: string): Promise<T> => {
        const response = await this.environment.ASSETS.fetch(new Request('https://assets.invalid/map/star-orchard/' + name));
        if (!response.ok) throw new Error('Map asset ' + name + ' unavailable (' + response.status + ')');
        return response.json() as Promise<T>;
      };
      const [manifest, layout, navigation] = await Promise.all([
        read<StarOrchardManifest>('manifest.json'),
        read<StarOrchardLayout>('gameplay.json'),
        this.environment.ASSETS.fetch(new Request('https://assets.invalid/map/star-orchard/navigation.bin')),
      ]);
      if (!navigation.ok) throw new Error('Map navigation unavailable (' + navigation.status + ')');
      return assembleStarOrchard(layout, manifest, await navigation.arrayBuffer());
    })();
    return this.mapPromise;
  }

  private send(seat: LiveSeat, message: ServerMsg): void {
    try {
      if (seat.socket.readyState === WebSocket.OPEN) seat.socket.send(JSON.stringify(message));
    } catch { /* disconnected while a snapshot was being sent */ }
  }

  private sendStart(seat: LiveSeat, unitId: number, team: TeamId, dropIn = false): void {
    this.send(seat, { t: 'match_start', selfUnitId: unitId, team, ...(dropIn ? { dropIn: true } : {}), scores: true });
    const snapshot = this.match?.buildSnapshotFor(seat.clientId);
    if (snapshot) this.send(seat, snapshot);
  }

  private queue(seat: LiveSeat): Promise<void> {
    const operation = this.queueTail.then(() => this.queueUnlocked(seat));
    this.queueTail = operation.catch(() => undefined);
    return operation;
  }

  private async queueUnlocked(seat: LiveSeat): Promise<void> {
    try {
      if (!this.match || this.match.sim.winner !== null) {
        const seed = (Date.now() % 2_000_000_000) + seat.clientId;
        const first: MatchPick = {
          clientId: seat.clientId,
          name: seat.name,
          team: 0,
          championId: 'fenn',
          sigils: ['riftstep', 'mend'],
        };
        const picks = fillWithBots([first], seed, TEAM_SIZE);
        this.match = new Match(seed, picks, await this.map());
        this.matchEnded = false;
        const player = this.match.players.get(seat.clientId);
        if (!player) throw new Error('The first player seat was not created');
        this.sendStart(seat, player.unitId, player.team);
        this.startTicks();
        return;
      }

      if (this.match.players.has(seat.clientId)) {
        const player = this.match.players.get(seat.clientId)!;
        this.sendStart(seat, player.unitId, player.team);
        this.startTicks();
        return;
      }

      const joined = this.match.takeBotSeat(seat.clientId, seat.name);
      if (!joined) {
        this.send(seat, { t: 'error', message: 'Матч уже заполнен. Попробуйте ещё раз немного позже.' });
        return;
      }
      this.sendStart(seat, joined.unitId, joined.team, true);
      for (const other of this.sockets.values()) {
        if (other !== seat) this.send(other, { t: 'player_joined', name: seat.name, team: joined.team });
      }
      this.startTicks();
    } catch (error) {
      this.send(seat, { t: 'error', message: error instanceof Error ? error.message : String(error) });
    }
  }

  private async onMessage(seat: LiveSeat, raw: unknown): Promise<void> {
    if (typeof raw !== 'string' || raw.length > 16_384) return;
    const msg = parseClientMsg(raw);
    if (!msg) return;

    if (msg.t === 'hello') {
      const reserved = this.reconnectSeats.get(seat.accountId);
      if (reserved && this.match && this.match.sim.winner === null) {
        this.reconnectSeats.delete(seat.accountId);
        this.match.restorePlayer(seat.clientId, reserved);
        this.sendStart(seat, reserved.unitId, reserved.team);
        for (const other of this.sockets.values()) {
          if (other !== seat) this.send(other, { t: 'player_back', name: seat.name, team: reserved.team });
        }
        this.startTicks();
      }
      return;
    }
    if (msg.t === 'queue' || msg.t === 'start_now') {
      await this.queue(seat);
      return;
    }
    if (msg.t === 'leave') {
      seat.intentionalLeave = true;
      this.removeSeat(seat);
      try { seat.socket.close(1000, 'left match'); } catch { /* already closed */ }
      return;
    }
    if (msg.t === 'probe') {
      this.send(seat, { t: 'probe', n: msg.n });
      return;
    }
    const match = this.match;
    if (!match || !match.players.has(seat.clientId)) return;
    if (msg.t === 'loaded') {
      match.markLoaded(seat.clientId);
    } else if (msg.t === 'step') {
      const step = stepOnWire(msg.id);
      if (step) match.noteStep(seat.clientId, step);
    } else if (msg.t === 'chat') {
      const player = match.players.get(seat.clientId)!;
      const text = msg.text.trim().slice(0, 200);
      if (!text) return;
      for (const clientId of match.teamRecipients(seat.clientId)) {
        const recipient = [...this.sockets.values()].find((s) => s.clientId === clientId);
        if (recipient) this.send(recipient, { t: 'chat', from: player.name, team: player.team, text });
      }
    } else if (msg.t === 'ping') {
      const player = match.players.get(seat.clientId)!;
      if (!Number.isFinite(msg.x) || !Number.isFinite(msg.z)) return;
      for (const clientId of match.teamRecipients(seat.clientId)) {
        const recipient = [...this.sockets.values()].find((s) => s.clientId === clientId);
        if (recipient) this.send(recipient, { t: 'ping', from: player.name, team: player.team, x: msg.x, z: msg.z });
      }
    } else {
      match.handleCommand(seat.clientId, msg as ClientMsg);
    }
  }

  private removeSeat(seat: LiveSeat): void {
    if (!this.sockets.delete(seat.socket)) return;
    const match = this.match;
    if (match?.players.has(seat.clientId)) {
      const reserved = match.handleDisconnect(seat.clientId);
      if (reserved && !seat.intentionalLeave) this.reconnectSeats.set(seat.accountId, reserved);
      if (reserved) {
        for (const other of this.sockets.values()) {
          this.send(other, { t: 'player_left', name: seat.name, team: reserved.team });
        }
      }
    }
    if (this.sockets.size === 0 && this.tickTimer) {
      clearInterval(this.tickTimer);
      this.tickTimer = null;
    }
  }

  private startTicks(): void {
    if (this.tickTimer || !this.match) return;
    this.tickTimer = setInterval(() => {
      const match = this.match;
      if (!match || this.sockets.size === 0) return;
      try {
        match.tick();
        const score = match.sim.tickCount % 40 === 0 ? match.buildScore() : null;
        for (const seat of this.sockets.values()) {
          const snapshot = match.buildSnapshotFor(seat.clientId);
          if (snapshot) this.send(seat, snapshot);
          if (score) this.send(seat, score);
        }
        if (match.sim.winner !== null && !this.matchEnded) {
          this.matchEnded = true;
          for (const seat of this.sockets.values()) this.send(seat, { t: 'match_end' });
          if (this.tickTimer) clearInterval(this.tickTimer);
          this.tickTimer = null;
        }
      } catch (error) {
        for (const seat of this.sockets.values()) {
          this.send(seat, { t: 'error', message: error instanceof Error ? error.message : String(error) });
        }
        if (this.tickTimer) clearInterval(this.tickTimer);
        this.tickTimer = null;
      }
    }, 50);
  }
}
