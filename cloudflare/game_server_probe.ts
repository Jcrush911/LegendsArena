import { runCloudflareSimulationProbe } from './simulation_probe';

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

// Isolated preview Worker. It does not replace or route production traffic.
export default {
  async fetch(request: Request, env: ProbeEnv): Promise<Response> {
    const url = new URL(request.url);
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
    return json({ error: 'Use GET /health, /probe?room=demo, /ws-test, or WebSocket /ws?room=demo' }, 404);
  },
};

// Isolated Durable Object probe: persistent simulation report plus a WebSocket
// echo test. This does not yet run a live match or the game's 20 Hz loop.
export class MatchRoomProbe {
  private readonly state: any;
  private readonly env: ProbeEnv;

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
    socket.send(JSON.stringify({
      type: 'echo',
      message: typeof message === 'string' ? message : '[binary message]',
    }));
  }

  webSocketClose(socket: WebSocket, code: number, reason: string, wasClean: boolean): void {
    try { socket.close(code, reason); } catch { /* already closed */ }
  }

  webSocketError(socket: WebSocket): void {
    try { socket.close(1011, 'WebSocket probe error'); } catch { /* already closed */ }
  }
}
