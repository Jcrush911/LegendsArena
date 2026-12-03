import { createProtocolMatch } from './protocol_match';
import accountWorker, { GameDatabase } from './worker';
import { LiveMatchRoom } from './live_match_room';
export { GameDatabase, LiveMatchRoom };
import { runProductionMatchCoreProbe } from './match_core_probe';
import { parseClientMsg } from '../src/net/protocol';
import {
  createCloudflareSimulation,
  runCloudflareSimulationProbe,
} from './simulation_probe';

interface ProbeEnv {
  ASSETS: { fetch(request: Request): Promise<Response> };
  GAME_DB: { idFromName(name: string): unknown; get(id: unknown): { fetch(request: Request): Promise<Response> } };
  LIVE_MATCH: { idFromName(name: string): unknown; get(id: unknown): { fetch(request: Request): Promise<Response> } };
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
const ws=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/ws');
let started=false,snapshots=0;
function add(v){log.textContent+=JSON.stringify(v)+'\\n'}
ws.onopen=()=>{status.textContent='Connected; joining a 5v5 match';ws.send(JSON.stringify({t:'hello'}));ws.send(JSON.stringify({t:'queue'}))};
ws.onmessage=e=>{let data;try{data=JSON.parse(e.data)}catch{data=e.data}add(data);if(data&&data.t==='match_start'){started=true;status.textContent='MATCH STARTED: production Match engine';}if(data&&data.t==='snap'){snapshots++;status.textContent='LIVE MATCH: '+snapshots+' authoritative snapshots';}if(data&&data.t==='error')status.textContent='ERROR: '+data.message};
ws.onerror=()=>{status.textContent='WebSocket error — sign in first'};
ws.onclose=()=>{if(!started)status.textContent='Disconnected — sign in to the preview account first'};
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
const ws=new WebSocket('wss://'+location.host+'/tick-ws');
function add(v){log.textContent+=JSON.stringify(v)+'\\n'}
ws.onopen=()=>{status.textContent='Connected; starting 5-second simulation test';ws.send(JSON.stringify({type:'start-tick-test',durationMs:5000}))};
ws.onmessage=e=>{let d;try{d=JSON.parse(e.data)}catch{d=e.data}add(d);if(d&&d.type==='tick-test-result'){status.textContent=(d.passed?'PASS':'CHECK')+': '+d.achievedHz.toFixed(2)+' ticks/sec; '+d.ticks+' ticks in '+Math.round(d.elapsedMs)+' ms'}};
ws.onerror=()=>{status.textContent='FAIL: WebSocket error'};
ws.onclose=()=>{if(!log.textContent.includes('tick-test-result'))status.textContent='FAIL: connection closed before test completed'};
</script></body></html>`;
  return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } });
}

function protocolTestPage(): Response {
  const html = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Legends Arena live protocol test</title><body style="font:16px system-ui;max-width:760px;margin:32px auto;padding:0 16px"><h2>Legends Arena — live game protocol test</h2><p id="status">Opening 10 real WebSocket clients…</p><pre id="log" style="white-space:pre-wrap;background:#eee;padding:12px;border-radius:8px"></pre><script>
const status=document.querySelector('#status'),log=document.querySelector('#log');
const room='protocol-'+Date.now(),sockets=[],state=Array.from({length:10},()=>({opened:false,started:false,ack:false,moved:false,damage:false,ticks:0,selfId:null,lastPos:null,attackTarget:null}));let finished=false;
function report(){const connected=state.filter(x=>x.opened).length,started=state.filter(x=>x.started).length,acks=state.filter(x=>x.ack).length,moved=state.filter(x=>x.moved).length,damage=state.filter(x=>x.damage).length,ticks=Math.min(...state.map(x=>x.ticks));status.textContent='Connected '+connected+'/10 · commands '+acks+'/10 · duel damage '+damage+'/2';log.textContent=JSON.stringify({connected,matchStart:started,commandsAcknowledged:acks,movementPathsObserved:moved,attackDamageObserved:damage,minSnapshotsPerClient:ticks,room},null,2);if(!finished&&connected===10&&started===10&&acks===10&&moved===8&&damage===2&&ticks>=5){finished=true;status.textContent='PASS: 10 clients joined; movement and opposing auto-attack damage confirmed';for(const ws of sockets)ws.close();}}
for(let i=0;i<10;i++){const ws=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/protocol-ws?room='+room);sockets.push(ws);ws.onopen=()=>{state[i].opened=true;report()};ws.onmessage=e=>{let m;try{m=JSON.parse(e.data)}catch{return}if(m.t==='match_start'){state[i].started=true;state[i].selfId=m.selfUnitId;if((i===0||i===5)&&Number.isInteger(m.combatTargetId)){state[i].attackTarget=m.combatTargetId;ws.send(JSON.stringify({t:'attack',targetId:m.combatTargetId,n:1}));}else ws.send(JSON.stringify({t:'move',x:m.moveTarget.x,z:m.moveTarget.z,n:1}));}if(m.t==='snap'){state[i].ticks++;if(m.self&&m.self.ack>=1)state[i].ack=true;const own=Array.isArray(m.units)?m.units.find(u=>u.i===state[i].selfId):null;if(own){const p={x:own.x,z:own.z};if(state[i].lastPos&&Math.hypot(p.x-state[i].lastPos.x,p.z-state[i].lastPos.z)>0.12)state[i].moved=true;state[i].lastPos=p;}if((i===0||i===5)&&Array.isArray(m.events)&&m.events.some(v=>v.e==='dmg'))state[i].damage=true;if((i===0||i===5)&&!state[i].damage&&state[i].ticks%20===0&&state[i].attackTarget!==null)ws.send(JSON.stringify({t:'attack',targetId:state[i].attackTarget,n:1}));}report();};ws.onerror=()=>{status.textContent='FAIL: WebSocket '+(i+1)+' failed'};ws.onclose=()=>{if(!finished&&state.filter(x=>x.opened).length<10)status.textContent='FAIL: connection closed early';}}
setTimeout(()=>{if(!finished){finished=true;status.textContent='FAIL: timeout waiting for all 10 clients and command acknowledgements';for(const ws of sockets)ws.close();}},15000);
</script></body></html>`;
  return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } });
}


function abilityTestPage(): Response {
  const html = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Legends Arena all abilities test</title><body style="font:16px system-ui;max-width:760px;margin:32px auto;padding:0 16px"><h2>Legends Arena — all abilities protocol test</h2><p id="status">Opening 10 clients; learning and casting Q/W/E/R…</p><pre id="log" style="white-space:pre-wrap;background:#eee;padding:12px;border-radius:8px"></pre><script>
const status=document.querySelector('#status'),log=document.querySelector('#log');
const keys=['Q','W','E','R'],room='abilities-'+Date.now(),sockets=[];
const state=Array.from({length:10},()=>({opened:false,started:false,ticks:0,selfId:null,foeId:null,isTester:false,ack:0}));
let finished=false;
const tester=state[0],ranked={},castSeen={},learnSent={},castSentAt={},castAttempts={};let castCursor=0;
function report(){
 const connected=state.filter(x=>x.opened).length,started=state.filter(x=>x.started).length;
 const ticks=Math.min(...state.map(x=>x.ticks));
 const ranks=Object.fromEntries(keys.map(k=>[k,!!ranked[k]]));
 const casts=Object.fromEntries(keys.map(k=>[k,!!castSeen[k]]));
 status.textContent='Clients '+connected+'/10 · learned '+keys.filter(k=>ranked[k]).length+'/4 · cast '+keys.filter(k=>castSeen[k]).length+'/4';
 log.textContent=JSON.stringify({connected,matchStart:started,abilityRanks:ranks,castEvents:casts,castAttempts,allFourLearned:keys.every(k=>ranked[k]),allFourCast:keys.every(k=>castSeen[k]),minSnapshotsPerClient:ticks,room},null,2);
 if(!finished&&connected===10&&started===10&&keys.every(k=>ranked[k]&&castSeen[k])&&ticks>=8){
  finished=true;status.textContent='PASS: Q/W/E/R all learned and cast events confirmed';for(const ws of sockets)ws.close();
 }
}
for(let i=0;i<10;i++){
 const ws=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/protocol-ws?room='+room);sockets.push(ws);
 ws.onopen=()=>{state[i].opened=true;report()};
 ws.onmessage=e=>{
  let m;try{m=JSON.parse(e.data)}catch{return}
  if(m.t==='match_start'){state[i].started=true;state[i].selfId=m.selfUnitId;state[i].foeId=m.combatTargetId??null;state[i].isTester=m.combatTargetId!==undefined;}
  if(m.t==='snap'){
   state[i].ticks++;
   if(state[i].isTester&&m.self){
    for(const k of keys) if((m.self.abilityRanks||{})[k]>=1) ranked[k]=true;
    const nextLearn=keys.find(k=>!ranked[k]&&!learnSent[k]);
    if(nextLearn){learnSent[nextLearn]=true;ws.send(JSON.stringify({t:'skill',key:nextLearn}));}
    // Rotate across all four spells. A failed cast never blocks the other keys.
    if(keys.every(k=>ranked[k])){
     for(let step=0;step<keys.length;step++){
      const k=keys[(castCursor+step)%keys.length];
      if(!castSeen[k]&&(castSentAt[k]===undefined||state[i].ticks-castSentAt[k]>=24)){
       const foe=Array.isArray(m.units)?m.units.find(u=>u.i===state[i].foeId):null;
       const own=Array.isArray(m.units)?m.units.find(u=>u.i===state[i].selfId):null;
       const aim=k==='E'?(own||{x:50,z:50}):(foe||own||{x:50,z:50});
       castSentAt[k]=state[i].ticks;castAttempts[k]=(castAttempts[k]||0)+1;
       castCursor=(keys.indexOf(k)+1)%keys.length;
       ws.send(JSON.stringify({t:'cast',key:k,x:aim.x,z:aim.z,n:100+keys.indexOf(k)}));
       break;
      }
     }
    }
   }
   if(state[i].isTester&&Array.isArray(m.events)) for(const k of keys)
    if(m.events.some(v=>v.e==='cast'&&v.unitId===state[i].selfId&&v.k===k)) castSeen[k]=true;
  }
  report();
 };
 ws.onerror=()=>{if(!finished){finished=true;status.textContent='FAIL: WebSocket '+(i+1)+' failed'}};
 ws.onclose=()=>{if(!finished&&state.filter(x=>x.opened).length<10){finished=true;status.textContent='FAIL: connection closed early'}};
}
setTimeout(()=>{if(!finished){finished=true;report();status.textContent='FAIL: timeout — inspect per-ability rank/cast results above';for(const ws of sockets)ws.close()}},30000);
</script></body></html>`;
  return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } });
}

// Isolated preview Worker. It does not replace or route production traffic.
export default {
  async fetch(request: Request, env: ProbeEnv): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === '/') return env.ASSETS.fetch(request);
    if (url.pathname.startsWith('/api/')) return accountWorker.fetch(request, env);
    if (url.pathname === '/protocol-test') return protocolTestPage();
    if (url.pathname === '/ability-test') return abilityTestPage();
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
    if (url.pathname === '/match-core-test' && request.method === 'GET') {
      try {
        const report = await runProductionMatchCoreProbe({ fetch: (assetRequest) => env.ASSETS.fetch(assetRequest) });
        return json(report, report.passed ? 200 : 500);
      } catch (error) {
        return json({ passed: false, engine: 'server/Match', error: error instanceof Error ? error.message : String(error) }, 500);
      }
    }
    if (url.pathname === '/health') {
      return json({ ok: true, service: 'legends-arena-game-probe', isolated: true });
    }
    if (url.pathname === '/ws-test') return websocketTestPage();
    if (url.pathname === '/protocol-ws' && request.headers.get('Upgrade')?.toLowerCase() === 'websocket') {
      const room = (url.searchParams.get('room') ?? 'protocol-test').slice(0, 64);
      const id = env.MATCH_ROOM.idFromName(room);
      return env.MATCH_ROOM.get(id).fetch(new Request('https://match-room.internal/protocol-ws', request));
    }
    if (url.pathname === '/ws' && request.headers.get('Upgrade')?.toLowerCase() === 'websocket') {
      const room = (url.searchParams.get('room') ?? 'public-5v5-v2').slice(0, 64);
      const id = env.LIVE_MATCH.idFromName(room);
      return env.LIVE_MATCH.get(id).fetch(new Request('https://live-match.internal/ws', request));
    }
    if (url.pathname === '/tick-ws' && request.headers.get('Upgrade')?.toLowerCase() === 'websocket') {
      const id = env.MATCH_ROOM.idFromName('simulation-20hz-probe');
      return env.MATCH_ROOM.get(id).fetch(new Request('https://match-room.internal/ws', request));
    }
    if (url.pathname === '/probe' && request.method === 'GET') {
      const room = (url.searchParams.get('room') ?? 'single-player-probe').slice(0, 64);
      const id = env.MATCH_ROOM.idFromName(room);
      return env.MATCH_ROOM.get(id).fetch(new Request('https://match-room.internal/run', { method: 'POST' }));
    }
    return env.ASSETS.fetch(request);
  },
};

// Isolated Durable Object probe: persisted one-tick report, WS echo, and a
// short-lived in-memory 20 Hz simulation loop. This is not production match code.
export class MatchRoomProbe {
  private readonly state: any;
  private readonly env: ProbeEnv;
  private tickInterval: ReturnType<typeof setInterval> | null = null;
  private activeSimulation: Awaited<ReturnType<typeof createCloudflareSimulation>> | null = null;
  private protocolMatch: Awaited<ReturnType<typeof createProtocolMatch>> | null = null;
  private protocolMatchPromise: Promise<Awaited<ReturnType<typeof createProtocolMatch>>> | null = null;
  private protocolNextClientId = 0;
  private protocolSockets = new Map<WebSocket, { clientId: number; known: Set<number>; ack: number }>();
  private protocolInterval: ReturnType<typeof setInterval> | null = null;

  constructor(state: any, env: ProbeEnv) {
    this.state = state;
    this.env = env;
  }

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === '/protocol-ws' && request.headers.get('Upgrade')?.toLowerCase() === 'websocket') {
      this.protocolMatchPromise ??= createProtocolMatch({ fetch: (r) => this.env.ASSETS.fetch(r) });
      this.protocolMatch = await this.protocolMatchPromise;
      const clientId = this.protocolNextClientId++;
      if (clientId >= 10) return json({ error: 'This protocol room already has 10 seats' }, 409);
      const pair = new WebSocketPair();
      const client = pair[0];
      const server = pair[1];
      server.accept();
      this.protocolSockets.set(server, { clientId, known: new Set(), ack: 0 });
      server.addEventListener('message', (event) => this.protocolMessage(server, event.data));
      server.addEventListener('close', () => this.protocolRemove(server));
      server.addEventListener('error', () => this.protocolRemove(server));
      const selfUnitId = this.protocolMatch.unitIds[clientId]!;
      const selfUnit = this.protocolMatch.sim.units.get(selfUnitId);
      const moveTarget = { x: Math.max(5, Math.min(95, (selfUnit?.pos.x ?? 50) + (clientId < 5 ? 4 : -4))), z: selfUnit?.pos.z ?? 50 };
      const combatTargetId = clientId === 0 ? this.protocolMatch.unitIds[5] : clientId === 5 ? this.protocolMatch.unitIds[0] : undefined;
      server.send(JSON.stringify({ t: 'match_start', selfUnitId, team: clientId < 5 ? 0 : 1, moveTarget, ...(combatTargetId !== undefined ? { combatTargetId } : {}), ...(clientId === 0 ? { abilityTestSeat: true } : {}) }));
      if (this.protocolSockets.size === 10 && !this.protocolInterval) this.startProtocolTicks();
      return new Response(null, { status: 101, webSocket: client });
    }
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

  private protocolMessage(socket: WebSocket, raw: unknown): void {
    const seat = this.protocolSockets.get(socket);
    if (!seat || typeof raw !== 'string' || !this.protocolMatch) return;
    const msg = parseClientMsg(raw);
    if (!msg) return;
    this.protocolMatch.match.handleCommand(seat.clientId, msg);
  }

  private protocolRemove(socket: WebSocket): void {
    this.protocolSockets.delete(socket);
    if (this.protocolSockets.size === 0 && this.protocolInterval) {
      clearInterval(this.protocolInterval);
      this.protocolInterval = null;
    }
  }

  private startProtocolTicks(): void {
    if (!this.protocolMatch || this.protocolInterval) return;
    this.protocolInterval = setInterval(() => {
      if (!this.protocolMatch || this.protocolSockets.size === 0) return;
      this.protocolMatch.match.tick();
      for (const [socket, seat] of this.protocolSockets) {
        try {
          const snapshot = this.protocolMatch.match.buildSnapshotFor(seat.clientId);
          if (snapshot) socket.send(JSON.stringify(snapshot));
        } catch {
          this.protocolRemove(socket);
        }
      }
    }, 50);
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
