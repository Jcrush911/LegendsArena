// Real 5v5 protocol-test match, built from the same shared simulation and map as live matches.
import { buildMatchSim } from '../src/net/replay';
import { assembleStarOrchard, type StarOrchardLayout, type StarOrchardManifest } from '../src/sim/content/star_orchard';

interface Assets { fetch(request: Request): Promise<Response> }
async function readJson<T>(assets: Assets, name: string): Promise<T> {
  const response = await assets.fetch(new Request('https://assets.invalid/map/star-orchard/' + name));
  if (!response.ok) throw new Error('Map asset ' + name + ' unavailable (' + response.status + ')');
  return response.json() as Promise<T>;
}
export async function createProtocolMatch(assets: Assets) {
  const [manifest, layout, navResponse] = await Promise.all([
    readJson<StarOrchardManifest>(assets, 'manifest.json'),
    readJson<StarOrchardLayout>(assets, 'gameplay.json'),
    assets.fetch(new Request('https://assets.invalid/map/star-orchard/navigation.bin')),
  ]);
  if (!navResponse.ok) throw new Error('Map navigation unavailable (' + navResponse.status + ')');
  const orchard = assembleStarOrchard(layout, manifest, await navResponse.arrayBuffer());
  const picks = Array.from({ length: 10 }, (_, i) => ({
    name: 'Protocol Player ' + (i + 1),
    team: (i < 5 ? 0 : 1) as 0 | 1,
    championId: 'fenn',
    sigils: ['riftstep', 'mend'] as [string, string],
  }));
  const built = buildMatchSim(orchard, 20261203, picks);
  // Give the first seat a level-6 test build: Q/W/E can be learned and R is
  // naturally unlocked at level 6. This is isolated protocol-test state only.
  const abilityTester = built.sim.units.get(built.unitIds[0]!);
  if (abilityTester) {
    abilityTester.level = 6;
    abilityTester.skillPoints = 3;
    // Keep the test seat out of mana starvation while all four casts are verified.
    abilityTester.mana = 1000;
  }
  // Bring one opposing pair into a controlled duel so the wire test can
  // verify real auto-attack damage without depending on lane travel time.
  const first = built.sim.units.get(built.unitIds[0]!);
  const foe = built.sim.units.get(built.unitIds[5]!);
  if (first && foe) {
    foe.pos = { x: first.pos.x + 2, z: first.pos.z };
    built.sim.tick();
  }
  return { sim: built.sim, unitIds: built.unitIds, mapRevision: orchard.revision };
}
