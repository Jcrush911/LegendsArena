import { build } from 'esbuild';
import { mkdir } from 'node:fs/promises';

await mkdir('dist-cloudflare-game-probe', { recursive: true });
const result = await build({
  entryPoints: ['cloudflare/game_server_probe.ts'],
  outfile: 'dist-cloudflare-game-probe/worker.js',
  bundle: true,
  external: ['cloudflare:workers'],
  platform: 'browser',
  format: 'esm',
  target: 'es2022',
  metafile: true,
  logLevel: 'info',
});
const bytes = result.metafile.outputs['dist-cloudflare-game-probe/worker.js'].bytes;
console.log(`Isolated Durable Object Worker bundle built: ${(bytes / 1024).toFixed(1)} KiB. No deployment performed.`);
