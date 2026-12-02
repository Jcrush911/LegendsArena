// Experimental Cloudflare compatibility probe. This module deliberately
// imports only the shared simulation and data-only map assembler: it does not
// import the Node server, filesystem loaders, WebSocket package, or account API.
import { buildMatchSim } from '../src/net/replay';
import {
  assembleStarOrchard,
  type StarOrchardLayout,
  type StarOrchardManifest,
} from '../src/sim/content/star_orchard';

export interface ProbeAssets {
  fetch(request: Request): Promise<Response>;
}

async function assetJson<T>(assets: ProbeAssets, path: string): Promise<T> {
  const response = await assets.fetch(new Request(`https://assets.invalid/map/star-orchard/${path}`));
  if (!response.ok) throw new Error(`Map asset ${path} unavailable (${response.status})`);
  return response.json() as Promise<T>;
}

export async function createCloudflareSimulation(assets: ProbeAssets) {
  const [manifest, layout, navigationResponse] = await Promise.all([
    assetJson<StarOrchardManifest>(assets, 'manifest.json'),
    assetJson<StarOrchardLayout>(assets, 'gameplay.json'),
    assets.fetch(new Request('https://assets.invalid/map/star-orchard/navigation.bin')),
  ]);
  if (!navigationResponse.ok) {
    throw new Error(`Map asset navigation.bin unavailable (${navigationResponse.status})`);
  }
  const orchard = assembleStarOrchard(layout, manifest, await navigationResponse.arrayBuffer());
  const { sim } = buildMatchSim(orchard, 20261202, [{
    name: 'Cloudflare probe',
    team: 0,
    championId: 'fenn',
    sigils: ['riftstep', 'mend'],
  }]);
  return { sim, units: sim.units.size, mapRevision: orchard.revision };
}

export async function runCloudflareSimulationProbe(assets: ProbeAssets): Promise<{
  ok: true;
  ticks: number;
  units: number;
  mapRevision: number;
}> {
  const { sim, units, mapRevision } = await createCloudflareSimulation(assets);
  // One real authoritative simulation tick; this is a bundle/runtime check,
  // not evidence that a 20 Hz 5v5 server is viable.
  sim.tick();
  return { ok: true, ticks: sim.tickCount, units, mapRevision };
}
