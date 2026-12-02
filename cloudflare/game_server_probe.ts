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

// Isolated preview Worker. It does not replace or route production traffic.
export default {
  async fetch(request: Request, env: ProbeEnv): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === '/health') {
      return json({ ok: true, service: 'legends-arena-game-probe', isolated: true });
    }
    if (url.pathname !== '/probe' || request.method !== 'GET') {
      return json({ error: 'Use GET /probe?room=demo' }, 404);
    }
    const room = (url.searchParams.get('room') ?? 'single-player-probe').slice(0, 64);
    const id = env.MATCH_ROOM.idFromName(room);
    return env.MATCH_ROOM.get(id).fetch(new Request('https://match-room.internal/run', { method: 'POST' }));
  },
};

// One isolated Durable Object owns one probe room. This first deployment
// proves that Cloudflare can instantiate the DO and execute the real shared
// map + simulation code. It intentionally does not claim WebSocket or 20 Hz
// support; those are separate follow-up tests.
export class MatchRoomProbe {
  private readonly state: any;
  private readonly env: ProbeEnv;

  constructor(state: any, env: ProbeEnv) {
    this.state = state;
    this.env = env;
  }

  async fetch(request: Request): Promise<Response> {
    if (new URL(request.url).pathname !== '/run' || request.method !== 'POST') {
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
}
