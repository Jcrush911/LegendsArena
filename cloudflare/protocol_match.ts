// Ten-seat WebSocket harness built on the production authoritative Match class.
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

export async function createProtocolMatch(assets: Assets) {
  const [manifest, layout, navigation] = await Promise.all([
    readJson<StarOrchardManifest>(assets, 'manifest.json'),
    readJson<StarOrchardLayout>(assets, 'gameplay.json'),
    assets.fetch(new Request('https://assets.invalid/map/star-orchard/navigation.bin')),
  ]);
  if (!navigation.ok) throw new Error('Map navigation unavailable (' + navigation.status + ')');
  const orchard = assembleStarOrchard(layout, manifest, await navigation.arrayBuffer());
  const picks = Array.from({ length: 10 }, (_, i) => ({
    clientId: i,
    name: 'Protocol Player ' + (i + 1),
    team: (i < 5 ? 0 : 1) as 0 | 1,
    championId: 'fenn',
    sigils: ['riftstep', 'mend'] as [string, string],
  }));
  const match = new Match(20261203, picks, orchard);
  // Bring one opposing pair into a controlled duel for deterministic damage.
  const first = match.sim.units.get(match.unitIdOfPick(0)!);
  const foe = match.sim.units.get(match.unitIdOfPick(5)!);
  if (first && foe) {
    foe.pos = { x: first.pos.x + 2, z: first.pos.z };
    match.tick();
  }
  // Set this AFTER the setup tick: normal level progression can otherwise
  // recalculate the temporary test seat's points before the wire test starts.
  const abilityTesterId = match.unitIdOfPick(0)!;
  const abilityTester = match.sim.units.get(abilityTesterId);
  if (abilityTester) {
    match.sim.setLevel(abilityTesterId, 6);
    abilityTester.skillPoints = 4;
    abilityTester.mana = 1000;
  }
  return {
    match,
    sim: match.sim,
    unitIds: picks.map((_, i) => match.unitIdOfPick(i)!),
    mapRevision: orchard.revision,
  };
}
