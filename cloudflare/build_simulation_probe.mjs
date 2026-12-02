import { build } from 'esbuild';

await build({
  entryPoints: ['cloudflare/simulation_probe.ts'],
  bundle: true,
  platform: 'browser',
  format: 'esm',
  target: 'es2022',
  outfile: 'dist-cloudflare-probe/simulation_probe.js',
  metafile: true,
  logLevel: 'info',
});
console.log('Cloudflare simulation probe bundle built. No deployment was performed.');
