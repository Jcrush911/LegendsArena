import WebSocket from 'ws';

const base = (process.env.GAME_PREVIEW_URL || 'https://legends-arena-game-probe.itolki58.workers.dev').replace(/\/$/, '');
const keys = ['Q', 'W', 'E', 'R'];
const room = 'ci-abilities-' + Date.now();
const sockets = [];
const players = Array.from({ length: 10 }, () => ({
  opened: false, started: false, ticks: 0, selfId: null, foeId: null, isTester: false, ack: 0, lastSelf: null,
}));
const ranked = {}, castSeen = {}, learnSent = {}, castSentAt = {}, castAttempts = {};
let castCursor = 0;
let settled = false;

function summary() {
  return {
    connected: players.filter((p) => p.opened).length,
    matchStart: players.filter((p) => p.started).length,
    abilityRanks: Object.fromEntries(keys.map((key) => [key, !!ranked[key]])),
    castEvents: Object.fromEntries(keys.map((key) => [key, !!castSeen[key]])),
    castAttempts,
    allFourLearned: keys.every((key) => ranked[key]),
    allFourCast: keys.every((key) => castSeen[key]),
    minSnapshotsPerClient: Math.min(...players.map((p) => p.ticks)),
    firstSelf: players.find((player) => player.isTester)?.lastSelf,
    room,
  };
}

function finish(error) {
  if (settled) return;
  settled = true;
  if (error) {
    for (const socket of sockets) socket.terminate();
    throw error;
  }
  console.log(JSON.stringify({ passed: true, engine: 'server/Match', ...summary() }));
  for (const socket of sockets) socket.close();
}

const completed = new Promise((resolve, reject) => {
  const timer = setTimeout(() => {
    clearTimeout(timer);
    const report = summary();
    console.error('Ability test timeout: ' + JSON.stringify(report));
    for (const socket of sockets) socket.terminate();
    reject(new Error('Ability test timeout'));
  }, 30000);

  for (let i = 0; i < 10; i++) {
    const socket = new WebSocket(base.replace(/^http/, 'ws') + '/protocol-ws?room=' + room);
    sockets.push(socket);
    socket.on('open', () => { players[i].opened = true; });
    socket.on('error', (error) => {
      clearTimeout(timer);
      for (const active of sockets) active.terminate();
      reject(error);
    });
    socket.on('message', (raw) => {
      let message;
      try { message = JSON.parse(String(raw)); } catch { return; }
      const player = players[i];
      if (message.t === 'match_start') {
        player.started = true;
        player.selfId = message.selfUnitId;
      player.foeId = message.combatTargetId ?? null;
      player.isTester = message.combatTargetId !== undefined;
      }
      if (message.t !== 'snap') return;
      player.ticks++;
      if (player.isTester && message.self) player.lastSelf = { level: message.self.level, skillPoints: message.self.skillPoints, abilityRanks: message.self.abilityRanks };
      if (player.isTester && message.self) {
        for (const key of keys) {
          if ((message.self.abilityRanks || {})[key] >= 1) ranked[key] = true;
        }
        const nextLearn = keys.find((key) => !ranked[key] && !learnSent[key]);
        if (nextLearn) {
          learnSent[nextLearn] = true;
          socket.send(JSON.stringify({ t: 'skill', key: nextLearn }));
        }
        if (keys.every((key) => ranked[key])) {
          for (let step = 0; step < keys.length; step++) {
            const key = keys[(castCursor + step) % keys.length];
            if (!castSeen[key] && (castSentAt[key] === undefined || player.ticks - castSentAt[key] >= 24)) {
              const own = message.units?.find((unit) => unit.i === player.selfId);
              const foe = message.units?.find((unit) => unit.i === player.foeId);
              const aim = key === 'E' ? (own || { x: 50, z: 50 }) : (foe || own || { x: 50, z: 50 });
              castSentAt[key] = player.ticks;
              castAttempts[key] = (castAttempts[key] || 0) + 1;
              castCursor = (keys.indexOf(key) + 1) % keys.length;
              socket.send(JSON.stringify({ t: 'cast', key, x: aim.x, z: aim.z, n: 100 + keys.indexOf(key) }));
              break;
            }
          }
        }
      }
      if (player.isTester && Array.isArray(message.events)) {
        for (const key of keys) {
          if (message.events.some((event) => event.e === 'cast' && event.unitId === player.selfId && event.k === key)) {
            castSeen[key] = true;
          }
        }
      }
      const report = summary();
      if (!settled && report.connected === 10 && report.matchStart === 10 &&
          report.allFourLearned && report.allFourCast && report.minSnapshotsPerClient >= 8) {
        clearTimeout(timer);
        finish();
        resolve();
      }
    });
  }
});
await completed;
