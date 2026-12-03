import WebSocket from 'ws';

const base = (process.env.GAME_PREVIEW_URL || 'https://legends-arena-game-probe.itolki58.workers.dev').replace(/\/$/, '');
const suffix = Date.now().toString(36).slice(-10);
const password = ['Arena', 'Smoke', suffix, 'Pass!'].join('-');
const room = 'smoke-' + suffix;
const home = await fetch(base + '/');
if (!home.ok) throw new Error('Browser game page failed: ' + home.status);
const homeHtml = await home.text();
if (!homeHtml.toLowerCase().includes('<html')) throw new Error('Browser game page did not return HTML');

async function session(name) {
  const response = await fetch(base + '/api/register', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ name, password }),
  });
  if (!response.ok) throw new Error('Account ' + name + ' failed: ' + response.status + ' ' + await response.text());
  const cookie = response.headers.get('set-cookie')?.split(';', 1)[0];
  if (!cookie) throw new Error('Account ' + name + ' did not receive a session cookie');
  const me = await fetch(base + '/api/me', { headers: { cookie } });
  if (!me.ok) throw new Error('Account ' + name + ' session validation failed: ' + me.status + ' ' + await me.text());
  return cookie;
}

function connect(cookie, label) {
  const socket = new WebSocket(base.replace(/^http/, 'ws') + '/ws?room=' + room, { headers: { Cookie: cookie } });
  const state = { socket, label, selectStarted: false, pickSent: false, selectLocked: false, selfSeat: null, started: false, snapshot: false, ack: false, selfUnitId: null, messages: [] };
  socket.on('error', (error) => { state.error = error.message; });
  socket.on('unexpected-response', (_request, response) => { state.error = 'WebSocket HTTP ' + response.statusCode; response.resume(); });
  socket.on('open', () => {
    socket.send(JSON.stringify({ t: 'hello' }));
    socket.send(JSON.stringify({ t: 'queue' }));
  });
  socket.on('message', (raw) => {
    let message;
    try { message = JSON.parse(String(raw)); } catch { return; }
    state.messages.push(message);
    if (message.t === 'error') state.error = message.message;
    if (message.t === 'select_start') {
      state.selectStarted = true;
      state.selfSeat = message.self;
      if (!state.pickSent) {
        state.pickSent = true;
        socket.send(JSON.stringify({ t: 'pick', championId: 'fenn', sigils: ['riftstep', 'mend'], skin: 0, lane: 'mid' }));
      }
    }
    if (message.t === 'select_update') {
      const ownClaim = message.claims?.find((claim) => claim.seat === state.selfSeat);
      if (ownClaim) state.selectLocked = ownClaim.locked;
    }
    if (message.t === 'match_start') {
      state.started = true;
      state.selfUnitId = message.selfUnitId;
      state.team = message.team;
    }
    if (message.t === 'snap') {
      state.snapshot = true;
      if (state.selfUnitId !== null && message.self?.ack >= 77) state.ack = true;
      const own = message.units?.find((unit) => unit.i === state.selfUnitId);
      if (state.started && own && !state.moveSent) {
        state.moveSent = true;
        socket.send(JSON.stringify({ t: 'move', x: own.x + 2, z: own.z + 2, n: 77 }));
      }
    }
  });
  return state;
}

async function waitFor(predicate, players, description, timeoutMs = 20000) {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    const failed = players.find((p) => p.error);
    if (failed) throw new Error(failed.label + ': ' + failed.error);
    if (predicate()) return;
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error('Timed out waiting for ' + description + ': ' + JSON.stringify(players.map((p) => ({
    label: p.label, selectStarted: p.selectStarted, started: p.started, snapshot: p.snapshot, ack: p.ack, error: p.error,
  }))));
}

const first = connect(await session('la' + suffix + 'a'), 'player A');
await waitFor(() => first.selectStarted, [first], 'first player champion select');

const second = connect(await session('la' + suffix + 'b'), 'player B');
await waitFor(() => second.selectStarted, [first, second], 'second player champion select');
await waitFor(() => first.started && first.snapshot && second.started && second.snapshot, [first, second], 'both players locked into the same match');
await waitFor(() => first.ack && second.snapshot, [first, second], 'authoritative movement acknowledgement');
if (first.team === second.team) throw new Error('Players were assigned to the same team: ' + first.team);
if (!first.selectLocked || !second.selectLocked) throw new Error('The server did not confirm both champion lock-ins');

console.log(JSON.stringify({
  passed: true,
  frontend: true,
  players: 2,
  engine: 'server/Match',
  firstTeam: first.team,
  secondTeam: second.team,
  firstSelfUnitId: first.selfUnitId,
  secondSelfUnitId: second.selfUnitId,
  movementAck: first.ack,
  championSelect: [first.pickSent, second.pickSent],
  room,
  selectLockIn: [first.selectLocked, second.selectLocked],
  authoritativeSnapshots: [first.snapshot, second.snapshot],
}));
first.socket.close();
second.socket.close();
