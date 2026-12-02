import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { runCloudflareSimulationProbe } from '../dist-cloudflare-probe/simulation_probe.js';

const root = resolve('public/map/star-orchard');
const allowed = new Set(['manifest.json', 'gameplay.json', 'navigation.bin']);

const assets = {
  async fetch(request) {
    const url = new URL(request.url);
    const filename = url.pathname.split('/').at(-1);
    if (!allowed.has(filename)) return new Response('Not found', { status: 404 });
    try {
      const bytes = await readFile(resolve(root, filename));
      return new Response(bytes, {
        headers: { 'content-type': filename.endsWith('.json') ? 'application/json' : 'application/octet-stream' },
      });
    } catch {
      return new Response('Map asset unavailable', { status: 404 });
    }
  },
};

const result = await runCloudflareSimulationProbe(assets);
if (!result.ok || result.ticks !== 1 || result.units !== 1) {
  throw new Error(`Unexpected one-player simulation result: ${JSON.stringify(result)}`);
}
console.log('ONE-PLAYER SIMULATION PASSED');
console.log(JSON.stringify(result));
