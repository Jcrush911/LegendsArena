import {
  createCloudflareSimulation,
  runCloudflareSimulationProbe,
} from './simulation_probe';

interface ProbeEnv {
  ASSETS: { fetch(request: Request): Promise<Response> };
  MATCH_ROOM: {
    idFromName(name: string): unknown;
    get(id: unknown): { fetch(request: Request): Promise<Response> };
  };
}

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });
}

function websocketTestPage(): Response {
  const html = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Legends Arena WS probe</title><body style="font:16px system-ui;max-width:680px;margin:40px auto;padding:0 16px"><h2>Legends Arena WebSocket probe</h2><p id="status">Connecting…</p><pre id="log" style="white-space:pre-wrap;background:#eee;padding:12px;border-radius:8px"></pre><script>
const status=document.querySelector('#status'),log=document.querySelector('#log');
const ws=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/ws?room=browser-ws-test');
let echoed=false;
function add(v){log.textContent+=JSON.stringify(v)+'\\n'}
ws.onopen=()=>{status.textContent='Connected; sending ping';ws.send(JSON.stringify({type:'ping',sentAt:Date.now()}))};
ws.onmessage=e=>{let data;try{data=JSON.parse(e.data)}catch{data=e.data}add(data);if(data&&data.type==='echo'){echoed=true;status.textContent='PASS: WebSocket connected and echoed a message';ws.close()}};
ws.onerror=()=>{status.textContent='FAIL: WebSocket error'};
ws.onclose=()=>{if(!echoed&&status.textContent!=='FAIL: WebSocket error')status.textContent='FAIL: socket closed before echo'};
</script></body></html>`;
  return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } });
}

function multiRoomTestPage(): Response {
  const html = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Legends Arena multi-room load test</title><body style="font:16px system-ui;max-width:760px;margin:32px auto;padding:0 16px"><h2>Legends Arena — concurrent room load test</h2><p id="status">Running 5 rooms × 10 units × 20 Hz for 5 seconds…</p><pre id="log" style="white-space:pre-wrap;background:#eee;padding:12px;border-radius:8px"></pre><script>
fetch('/multi-room-test?rooms=5&players=10&durationMs=5000',{cache:'no-store'}).then(async r=>{const d=await r.json();document.querySelector('#status').textContent=(d.passed?'PASS':'CHECK')+': '+d.roomsCompleted+'/'+d.roomsRequested+' rooms; '+d.totalTicks+' ticks';document.querySelector('#log').textContent=JSON.stringify(d,null,2)}).catch(e=>{document.querySelector('#status').textContent='FAIL: '+e});
</script></body></html>`;
  return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } });
}

function tickTestPage(): Response {
  const html = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Legends Arena 20 Hz probe</title><body style="font:16px system-ui;max-width:720px;margin:32px auto;padding:0 16px"><h2>Legends Arena — real simulation tick test</h2><p id="status">Connecting…</p><pre id="log" style="white-space:pre-wrap;background:#eee;padding:12px;border-radius:8px"></pre><script>
const status=document.querySelector('#status'),log=document.querySelector('#log');
const ws=new WebSocket('wss://'+location.host+'/ws?room=simulation-20hz-probe');
function add(v){log.textContent+=JSON.stringify(v)+'\\n'}
ws.onopen=()=>{status.textContent='Connected; starting 5-second simulation test';ws.send(JSON.stringify({type:'start-tick-test',durationMs:5000}))};
ws.onmessage=e=>{let d;try{d=JSON.parse(e.data)}catch{d=e.data}add(d);if(d&&d.type==='tick-test-result'){status.textContent=(d.passed?'PASS':'CHECK')+': '+d.achievedHz.toFixed(2)+' ticks/sec; '+d.ticks+' ticks in '+Math.round(d.elapsedMs)+' ms'}};
ws.onerror=()=>{status.textContent='FAIL: WebSocket error'};
ws.onclose=()=>{if(!log.textContent.includes('tick-test-result'))status.textContent='FAIL: connection closed before test completed'};
</script></body></html>`;
  return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } });
}

// Isolated preview Worker. It does not replace or route production traffic.
export default {
  async fetch(request: Request, env: ProbeEnv): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === '/') return multiRoomTestPage();
    if (url.pathname === '/tick-test') return tickTestPage();
    if (url.pathname === '/multi-room-test') {
      if (request.method !== 'GET') return json({ error: 'GET required' }, 405);
      const rooms = Math.max(1, Math.min(5, Number(url.searchParams.get('rooms')) || 5));
      const players = Math.max(2, Math.min(10, Number(url.searchParams.get('players')) || 10));
      const durationMs = Math.max(1000, Math.min(5000, Number(url.searchParams.get('durationMs')) || 5000));
      const startedAt = Date.now();
      const reports = await Promise.all(Array.from({ length: rooms }, async (_, i) => {
        const room = `load-${Date.now()}-${i}`;
        const id = env.MATCH_ROOM.idFromName(room);
        const response = await env.MATCH_ROOM.get(id).fetch(new Request('https://match-room.internal/load-test', {
          method: 'POST', headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ players, durationMs }),
        }));
        return response.json() as Promise<any>;
      }));
      const totalTicks = reports.reduce((sum, report) => sum + (report.ticks ?? 0), 0);
      const roomsCompleted = reports.filter(report => report.passed).length;
      return json({ passed: roomsCompleted === rooms, roomsRequested: rooms, roomsCompleted,
        playersPerRoom: players, totalPlayers: rooms * players, durationMs,
        wallElapsedMs: Date.now() - startedAt, totalTicks, rooms: reports });
    }
    if (url.pathname === '/health') {
      return json({ ok: true, service: 'legends-arena-game-probe', isolated: true });
    }
    if (url.pathname === '/ws-test') return websocketTestPage();
    if (url.pathname === '/ws' && request.headers.get('Upgrade')?.toLowerCase() === 'websocket') {
      const room = (url.searchParams.get('room') ?? 'ws-probe').slice(0, 64);
      const id = env.MATCH_ROOM.idFromName(room);
      return env.MATCH_ROOM.get(id).fetch(new Request('https://match-room.internal/ws', request));
    }
    if (url.pathname === '/probe' && request.method === 'GET') {
      const room = (url.searchParams.get('room') ?? 'single-player-probe').slice(0, 64);
      const id = env.MATCH_ROOM.idFromName(room);
      return env.MATCH_ROOM.get(id).fetch(new Request('https://match-room.internal/run', { method: 'POST' }));
    }
    return json({ error: 'Use GET /health, /probe?room=demo, /ws-test, /tick-test, or WebSocket /ws?room=demo' }, 404);
  },
};

// Isolated Durable Object probe: persisted one-tick report, WS echo, and a
// short-lived in-memory 20 Hz simulation loop. This is not production match code.
export class MatchRoomProbe {
  private readonly state: any;
  private readonly env: ProbeEnv;
  private tickInterval: ReturnType<typeof setInterval> | null = null;
  private activeSimulation: Awaited<ReturnType<typeof createCloudflareSimulation>> | null = null;

  constructor(state: any, env: ProbeEnv) {
    this.state = state;
    this.env = env;
  }

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === '/ws' && request.headers.get('Upgrade')?.toLowerCase() === 'websocket') {
      const pair = new WebSocketPair();
      const client = pair[0];
      const server = pair[1];
      this.state.acceptWebSocket(server);
      server.send(JSON.stringify({ type: 'ready', roomId: this.state.id?.toString?.() ?? 'durable-object-room' }));
      return new Response(null, { status: 101, webSocket: client });
    }
    if (url.pathname === '/load-test' && request.method === 'POST') {
      const input = await request.json() as { players?: number; durationMs?: number };
      const players = Math.max(2, Math.min(10, Math.floor(input.players ?? 10)));
      const durationMs = Math.max(1000, Math.min(5000, Math.floor(input.durationMs ?? 5000)));
      const [manifest, layout, navigationResponse] = await Promise.all([
        (async () => { const r = await this.env.ASSETS.fetch(new Request('https://assets.invalid/map/star-orchard/manifest.json')); if (!r.ok) throw new Error('manifest unavailable'); return r.json(); })(),
        (async () => { const r = await this.env.ASSETS.fetch(new Request('https://assets.invalid/map/star-orchard/gameplay.json')); if (!r.ok) throw new Error('gameplay unavailable'); return r.json(); })(),
        this.env.ASSETS.fetch(new Request('https://assets.invalid/map/star-orchard/navigation.bin')),
      ]);
      if (!navigationResponse.ok) throw new Error('navigation.bin unavailable');
      const { assembleStarOrchard } = await import('../src/sim/content/star_orchard');
      const { buildMatchSim } = await import('../src/net/replay');
      const orchard = assembleStarOrchard(layout as any, manifest as any, await navigationResponse.arrayBuffer());
      const picks = Array.from({ length: players }, (_, i) => ({
        name: 'Load unit ' + (i + 1), team: (i < Math.ceil(players / 2) ? 0 : 1) as 0 | 1,
        championId: 'fenn', sigils: ['riftstep', 'mend'] as [string, string],
      }));
      const { sim } = buildMatchSim(orchard, 20261202, picks);
      const startedAt = Date.now();
      const targetTicks = Math.round(durationMs / 50);
      let ticks = 0;
      let lastTickAt = performance.now();
      let intervalTotal = 0;
      await new Promise<void>((resolve, reject) => {
        const timer = setInterval(() => {
          try {
            sim.tick(); ticks++;
            const now = performance.now();
            if (ticks > 1) intervalTotal += now - lastTickAt;
            lastTickAt = now;
            if (ticks >= targetTicks) { clearInterval(timer); resolve(); }
          } catch (error) { clearInterval(timer); reject(error); }
        }, 50);
      });
      const elapsedMs = Date.now() - startedAt;
      const achievedHz = ticks / (elapsedMs / 1000);
      return json({ passed: ticks >= targetTicks && achievedHz >= 18 && achievedHz <= 22,
        roomId: this.state.id?.toString?.() ?? 'room', players, ticks, elapsedMs, achievedHz,
        averageIntervalMs: ticks > 1 ? intervalTotal / (ticks - 1) : 0,
        units: sim.units.size, mapRevision: orchard.revision });
    }
    if (url.pathname !== '/run' || request.method !== 'POST') {
      return json({ error: 'Not found' }, 404);
    }
    const sql = this.state.storage.sql;
    sql.exec('CREATE TABLE IF NOT EXISTS probe_runs (id INTEGER PRIMARY KEY CHECK (id = 1), report TEXT NOT NULL)');
    const row = sql.exec('SELECT report FROM probe_runs WHERE id = 1').toArray()[0];
    if (row) return json({ ok: true, reused: true, ...JSON.parse(row.report) });

    const result = await runCloudflareSimulationProbe({
      fetch: (assetRequest) => this.env.ASSETS.fetch(assetRequest),
    });
    const report = {
      ticks: result.ticks,
      units: result.units,
      mapRevision: result.mapRevision,
      roomId: this.state.id?.toString?.() ?? 'durable-object-room',
    };
    sql.exec('INSERT OR REPLACE INTO probe_runs (id, report) VALUES (1, ?)', JSON.stringify(report));
    return json({ ok: true, reused: false, ...report });
  }

  webSocketMessage(socket: WebSocket, message: string | ArrayBuffer): void {
    if (typeof message !== 'string') {
      socket.send(JSON.stringify({ type: 'error', message: 'Only JSON text messages are supported by this probe' }));
      return;
    }
    let data: any;
    try { data = JSON.parse(message); } catch {
      socket.send(JSON.stringify({ type: 'error', message: 'Invalid JSON' }));
      return;
    }
    if (data?.type !== 'start-tick-test') {
      socket.send(JSON.stringify({ type: 'echo', message }));
      return;
    }
    void this.startTickTest(socket, data.durationMs);
  }

  private async startTickTest(socket: WebSocket, requestedDuration: unknown): Promise<void> {
    if (this.tickInterval) clearInterval(this.tickInterval);
    this.tickInterval = null;
    try {
      const durationMs = typeof requestedDuration === 'number'
        ? Math.max(1000, Math.min(5000, requestedDuration))
        : 5000;
      this.activeSimulation = await createCloudflareSimulation({
        fetch: (assetRequest) => this.env.ASSETS.fetch(assetRequest),
      });
      const startedAt = performance.now();
      let ticks = 0;
      let lastTickAt = startedAt;
      let intervalTotal = 0;
      let intervalSamples = 0;
      this.tickInterval = setInterval(() => {
        try {
          this.activeSimulation?.sim.tick();
          const now = performance.now();
          ticks += 1;
          if (ticks > 1) {
            intervalTotal += now - lastTickAt;
            intervalSamples += 1;
          }
          lastTickAt = now;
          socket.send(JSON.stringify({
            type: 'tick',
            tick: ticks,
            elapsedMs: now - startedAt,
          }));
          if (now - startedAt >= durationMs) {
            if (this.tickInterval) clearInterval(this.tickInterval);
            this.tickInterval = null;
            const elapsedMs = now - startedAt;
            const achievedHz = ticks / (elapsedMs / 1000);
            const averageIntervalMs = intervalSamples ? intervalTotal / intervalSamples : 0;
            socket.send(JSON.stringify({
              type: 'tick-test-result',
              passed: achievedHz >= 18 && achievedHz <= 22,
              ticks,
              elapsedMs,
              achievedHz,
              averageIntervalMs,
              units: this.activeSimulation?.units ?? 0,
              mapRevision: this.activeSimulation?.mapRevision ?? 0,
              targetHz: 20,
            }));
            this.activeSimulation = null;
          }
        } catch (error) {
          if (this.tickInterval) clearInterval(this.tickInterval);
          this.tickInterval = null;
          this.activeSimulation = null;
          try {
            socket.send(JSON.stringify({
              type: 'tick-test-error',
              message: error instanceof Error ? error.message : String(error),
            }));
          } catch { /* socket already closed */ }
        }
      }, 50);
    } catch (error) {
      this.activeSimulation = null;
      socket.send(JSON.stringify({
        type: 'tick-test-error',
        message: error instanceof Error ? error.message : String(error),
      }));
    }
  }

  webSocketClose(socket: WebSocket, code: number, reason: string, wasClean: boolean): void {
    try { socket.close(code, reason); } catch { /* already closed */ }
  }

  webSocketError(socket: WebSocket): void {
    try { socket.close(1011, 'WebSocket probe error'); } catch { /* already closed */ }
  }
}
