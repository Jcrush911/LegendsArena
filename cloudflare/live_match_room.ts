import { DurableObject } from 'cloudflare:workers';
import { Match, type MatchPick } from '../server/match_core';
import { fillWithBots, TEAM_SIZE } from '../server/bot_fill';
import { parseClientMsg, stepOnWire, type ClientMsg, type SelectClaim, type ServerMsg } from '../src/net/protocol';
import { CHAMPION_LIST, CHAMPIONS, DEFAULT_CHAMPION_ID } from '../src/sim/content/champions';
import { SIGILS } from '../src/sim/content/sigils';
import { clampSkin } from '../src/sim/content/skins';
import { isLanePreference } from '../src/sim/lane_picks';
import type { LanePreference } from '../src/sim/playbook/types';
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

interface DraftState {
  seed: number;
  picks: MatchPick[];
  humanSeats: Map<number, number>;
  locked: Set<number>;
  left: Set<number>;
  intentional: Set<number>;
  deadline: number;
  startAt: number;
  finishing: boolean;
  startTimer: ReturnType<typeof setTimeout>;
  deadlineTimer: ReturnType<typeof setTimeout>;
}

export class LiveMatchRoom extends DurableObject {
  private readonly environment: Env;
  private mapPromise: Promise<StarOrchard> | null = null;
  private match: Match | null = null;
  private draft: DraftState | null = null;
  private nextClientId = 1;
  private sockets = new Map<WebSocket, LiveSeat>();
  private reconnectSeats = new Map<number, { name: string; team: TeamId; unitId: number; coach?: true }>();
  private tickTimer: ReturnType<typeof setInterval> | null = null;
  private idleTimer: ReturnType<typeof setTimeout> | null = null;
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

    if (this.idleTimer) { clearTimeout(this.idleTimer); this.idleTimer = null; }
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
        if (this.match?.sim.winner !== null) this.match = null;
        if (!this.draft) {
          const seed = (Date.now() % 2_000_000_000) + seat.clientId;
          const first: MatchPick = {
            clientId: seat.clientId,
            accountId: seat.accountId,
            name: seat.name,
            team: 0,
            championId: DEFAULT_CHAMPION_ID,
            sigils: ['riftstep', 'mend'],
          };
          const picks = fillWithBots([first], seed, TEAM_SIZE);
          const now = Date.now();
          const draft: DraftState = {
            seed,
            picks,
            humanSeats: new Map([[seat.clientId, 0]]),
            locked: new Set(),
            left: new Set(),
            startAt: now + 8_000,
            deadline: now + 45_000,
            finishing: false,
            startTimer: setTimeout(() => {
              if (this.draft === draft && this.draftReady(draft)) void this.finishDraft(draft);
            }, 8_000),
            deadlineTimer: setTimeout(() => { if (this.draft === draft) void this.finishDraft(draft); }, 45_000),
          };
          this.draft = draft;
        } else if (!this.draft.humanSeats.has(seat.clientId)) {
          this.addDraftSeat(this.draft, seat);
        }
        if (this.draft) {
          this.broadcastSelectStart(this.draft, seat.clientId);
          this.broadcastSelectUpdate(this.draft);
        }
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

  private addDraftSeat(draft: DraftState, seat: LiveSeat): void {
    const humans = [...draft.humanSeats.values()];
    const teamCounts = ([0, 1] as const).map((team) => humans.filter((index) => draft.picks[index]?.team === team).length);
    const preferred: TeamId = teamCounts[0] <= teamCounts[1] ? 0 : 1;
    const botIndex = draft.picks.findIndex((pick) => pick.clientId < 0 && pick.team === preferred);
    const fallbackIndex = draft.picks.findIndex((pick) => pick.clientId < 0);
    const index = botIndex >= 0 ? botIndex : fallbackIndex;
    if (index < 0) {
      this.send(seat, { t: 'error', message: 'Все места матча заняты.' });
      return;
    }
    const bot = draft.picks[index]!;
    const { bot: _bot, botId: _botId, botVersion: _botVersion, playbook: _playbook, ownerId: _ownerId, ...base } = bot;
    draft.picks[index] = {
      ...base,
      clientId: seat.clientId,
      accountId: seat.accountId,
      name: seat.name,
      championId: DEFAULT_CHAMPION_ID,
      sigils: ['riftstep', 'mend'],
      skin: 0,
      lanes: [],
    };
    draft.humanSeats.set(seat.clientId, index);
  }

  private broadcastSelectStart(draft: DraftState, onlyClientId?: number): void {
    const players = draft.picks.map((pick) => ({ name: pick.name, team: pick.team }));
    for (const seat of this.sockets.values()) {
      if (onlyClientId !== undefined && seat.clientId !== onlyClientId) continue;
      const self = draft.humanSeats.get(seat.clientId);
      if (self === undefined) continue;
      const pick = draft.picks[self]!;
      this.send(seat, {
        t: 'select_start',
        team: pick.team,
        players,
        self,
        deadline: draft.deadline,
      });
    }
  }

  private broadcastSelectUpdate(draft: DraftState): void {
    const lockedPick = (pick: MatchPick): boolean => pick.clientId < 0 || draft.locked.has(pick.clientId) || draft.left.has(pick.clientId);
    const locked = draft.picks.filter(lockedPick).length;
    for (const seat of this.sockets.values()) {
      const self = draft.humanSeats.get(seat.clientId);
      if (self === undefined) continue;
      const team = draft.picks[self]!.team;
      const claims: SelectClaim[] = draft.picks.flatMap((pick, index) =>
        pick.team === team
          ? [{ seat: index, lane: pick.lanes?.[0] ?? null, locked: lockedPick(pick) }]
          : [],
      );
      const taken = draft.picks
        .filter((pick) => pick.team === team && lockedPick(pick))
        .map((pick) => pick.championId);
      this.send(seat, { t: 'select_update', locked, total: draft.picks.length, taken, claims });
    }
  }

  private draftReady(draft: DraftState): boolean {
    return [...draft.humanSeats.keys()].every((clientId) => draft.locked.has(clientId) || draft.left.has(clientId));
  }

  private lockDraftPick(seat: LiveSeat, msg: Extract<ClientMsg, { t: 'pick' }>): void {
    const draft = this.draft;
    const index = draft?.humanSeats.get(seat.clientId);
    if (!draft || index === undefined || draft.left.has(seat.clientId)) return;
    const current = draft.picks[index]!;
    const teamTaken = draft.picks.some((pick, i) =>
      i !== index && pick.team === current.team &&
      (pick.clientId < 0 || draft.locked.has(pick.clientId)) &&
      pick.championId === msg.championId,
    );
    const championId = CHAMPIONS[msg.championId] && !teamTaken
      ? msg.championId
      : CHAMPION_LIST.find((champion) => !draft.picks.some((pick, i) =>
          i !== index && pick.team === current.team &&
          (pick.clientId < 0 || draft.locked.has(pick.clientId)) &&
          pick.championId === champion.id,
        ))?.id ?? DEFAULT_CHAMPION_ID;
    const sigils: [string, string] =
      msg.sigils.length === 2 && msg.sigils[0] !== msg.sigils[1] && SIGILS[msg.sigils[0]] && SIGILS[msg.sigils[1]]
        ? [msg.sigils[0], msg.sigils[1]]
        : ['riftstep', 'mend'];
    const lane = isLanePreference(msg.lane) ? msg.lane : current.lanes?.[0];
    draft.picks[index] = {
      ...current,
      championId,
      sigils,
      skin: clampSkin(championId, msg.skin ?? 0),
      ...(lane ? { lanes: [lane] } : { lanes: [] }),
    };
    draft.locked.add(seat.clientId);
    this.broadcastSelectUpdate(draft);
    if (Date.now() >= draft.startAt && this.draftReady(draft)) void this.finishDraft(draft);
  }

  private setDraftLane(seat: LiveSeat, lane: unknown): void {
    const draft = this.draft;
    const index = draft?.humanSeats.get(seat.clientId);
    if (!draft || index === undefined || draft.locked.has(seat.clientId) || !isLanePreference(lane)) return;
    const current = draft.picks[index]!;
    draft.picks[index] = { ...current, lanes: [lane] };
    this.broadcastSelectUpdate(draft);
  }

  private async finishDraft(draft: DraftState): Promise<void> {
    if (this.draft !== draft || draft.finishing) return;
    draft.finishing = true;
    try {
      const map = await this.map();
      if (this.draft !== draft) return;
      this.draft = null;
      clearTimeout(draft.startTimer);
      clearTimeout(draft.deadlineTimer);
      const picks = draft.picks.map((pick) =>
        draft.humanSeats.has(pick.clientId) && draft.left.has(pick.clientId)
          ? { ...pick, absent: true as const }
          : pick,
      );
      const match = new Match(draft.seed, picks, map);
      this.match = match;
      this.matchEnded = false;
      for (const [clientId, index] of draft.humanSeats) {
        const pick = picks[index]!;
        const seat = [...this.sockets.values()].find((candidate) => candidate.clientId === clientId);
        if (!seat || draft.left.has(clientId)) {
          const reserved = match.handleDisconnect(clientId);
          if (reserved && !draft.intentional.has(clientId)) this.reconnectSeats.set(pick.accountId ?? clientId, reserved);
          continue;
        }
        const player = match.players.get(clientId);
        if (player) this.sendStart(seat, player.unitId, player.team);
      }
      this.startTicks();
    } catch (error) {
      if (this.draft === draft) this.draft = null;
      clearTimeout(draft.startTimer);
      clearTimeout(draft.deadlineTimer);
      for (const seat of this.sockets.values()) {
        if (draft.humanSeats.has(seat.clientId)) {
          this.send(seat, { t: 'error', message: error instanceof Error ? error.message : String(error) });
        }
      }
    }
  }

  private async onMessage(seat: LiveSeat, raw: unknown): Promise<void> {
    if (typeof raw !== 'string' || raw.length > 16_384) return;
    const msg = parseClientMsg(raw);
    if (!msg) return;

    if (msg.t === 'hello') {
      if (this.draft) {
        const prior = [...this.draft.humanSeats.entries()].find(([clientId, index]) =>
          clientId !== seat.clientId && this.draft!.picks[index]?.accountId === seat.accountId,
        );
        if (prior) {
          const [oldClientId, index] = prior;
          this.draft.humanSeats.delete(oldClientId);
          this.draft.humanSeats.set(seat.clientId, index);
          this.draft.left.delete(oldClientId);
          if (this.draft.locked.delete(oldClientId)) this.draft.locked.add(seat.clientId);
          this.draft.picks[index] = { ...this.draft.picks[index]!, clientId: seat.clientId, name: seat.name };
          this.broadcastSelectStart(this.draft, seat.clientId);
          this.broadcastSelectUpdate(this.draft);
          return;
        }
      }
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
    if (msg.t === 'queue') {
      await this.queue(seat);
      return;
    }
    if (msg.t === 'start_now') {
      if (this.draft) await this.finishDraft(this.draft);
      else await this.queue(seat);
      return;
    }
    if (msg.t === 'pick') {
      this.lockDraftPick(seat, msg);
      return;
    }
    if (msg.t === 'lane') {
      this.setDraftLane(seat, msg.lane);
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
    if (this.draft?.humanSeats.has(seat.clientId)) {
      this.draft.left.add(seat.clientId);
      if (seat.intentionalLeave) this.draft.intentional.add(seat.clientId);
    }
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
    if (this.sockets.size === 0) {
      if (this.tickTimer) {
        clearInterval(this.tickTimer);
        this.tickTimer = null;
      }
      if (this.idleTimer) clearTimeout(this.idleTimer);
      this.idleTimer = setTimeout(() => {
        this.idleTimer = null;
        if (this.sockets.size !== 0) return;
        if (this.draft) {
          clearTimeout(this.draft.startTimer);
          clearTimeout(this.draft.deadlineTimer);
          this.draft = null;
        }
        this.match = null;
        this.reconnectSeats.clear();
        this.matchEnded = false;
      }, 30_000);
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
