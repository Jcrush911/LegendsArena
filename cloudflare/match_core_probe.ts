// Runs the production Match class (not the protocol-test simulator) in the
// Cloudflare Workers bundle against the same map assets served to the client.
import { Match } from '../server/match_core';
import {
  assembleStarOrchard,
  type StarOrchardLayout,
  type StarOrchardManifest,
} from '../src/sim/content/star_orchard';

interface Assets { fetch(request: Request): Promise<Response> }

async function readJson<T>(assets: Assets, name: string): Promise<T> {
  const response = await assets.fetch(new Request('https://assets.invalid/map/star-orchard/' + name));
  if (!response.ok) throw new Error('Map asset ' + name + ' unavailable (' + response.status + ')');
  return response.json() as Promise<T>;
}

export async function runProductionMatchCoreProbe(assets: Assets) {
  const [manifest, layout, navigation] = await Promise.all([
    readJson<StarOrchardManifest>(assets, 'manifest.json'),
    readJson<StarOrchardLayout>(assets, 'gameplay.json'),
    assets.fetch(new Request('https://assets.invalid/map/star-orchard/navigation.bin')),
  ]);
  if (!navigation.ok) throw new Error('Map navigation unavailable (' + navigation.status + ')');
  const map = assembleStarOrchard(layout, manifest, await navigation.arrayBuffer());
  const picks = Array.from({ length: 10 }, (_, i) => ({
    clientId: i + 1,
    name: 'Cloudflare Match ' + (i + 1),
    team: (i < 5 ? 0 : 1) as 0 | 1,
    championId: 'fenn',
    sigils: ['riftstep', 'mend'] as [string, string],
  }));
  const match = new Match(20261203, picks, map);
  const initialUnits = match.sim.units.size;
  const initialPlayers = match.players.size;
  for (let i = 0; i < 100; i++) {
    if (i === 1) {
      const seat = match.players.get(1)!;
      const unit = match.sim.units.get(seat.unitId)!;
      match.handleCommand(1, { t: 'move', x: unit.pos.x + 3, z: unit.pos.z, n: 1 });
    }
    if (i === 2) {
      const seat = match.players.get(6)!;
      const unit = match.sim.units.get(seat.unitId)!;
      match.handleCommand(6, { t: 'move', x: unit.pos.x - 3, z: unit.pos.z, n: 1 });
    }
    match.tick();
  }
  const snapshots = picks.map((pick) => match.buildSnapshotFor(pick.clientId));
  const score = match.buildScore();
  const snapshotsValid = snapshots.every((snapshot) => snapshot?.t === 'snap');
  const scoreValid = score.t === 'score' && score.rows.length >= 10;
  return {
    passed: initialPlayers === 10 && initialUnits >= 10 && match.sim.tickCount === 100 &&
      snapshotsValid && scoreValid,
    engine: 'server/Match',
    mapRevision: map.revision,
    players: initialPlayers,
    units: initialUnits,
    ticks: match.sim.tickCount,
    snapshots: snapshots.filter((snapshot) => snapshot?.t === 'snap').length,
    scoreRows: score.t === 'score' ? score.rows.length : 0,
    winner: match.sim.winner,
  };
}
