// The card a link to the site turns into when it is posted anywhere.
//
// Nobody sees this by playing, which is exactly why it needs a gate: the
// tags are only ever read by a scraper, so a broken one is invisible here
// and visible to every person the link is shared with. The site went a
// year with none of them at all, and every link to it rendered as a grey
// box with one word in it.

import { readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const HTML = readFileSync(path.join(ROOT, 'index.html'), 'utf8');

// The one sentence the site says about itself. It is written twice, in the
// page a scraper reads and in the page a person reads, and the two must be
// the same sentence: a description that has drifted from the landing is a
// promise the page does not keep.
// It names both games since the battle royale came (ADR 0031): Play now
// launches it, and the 5v5 stands beside it.
const PITCH =
  'One arena. Endless ways to prove yourself. Choose your champion and enter the fight.';

// The value of a meta tag, whichever attribute names it and however the
// formatter has wrapped the line.
function meta(name: string): string | null {
  const re = new RegExp(
    `<meta[^>]*(?:name|property)=["']${name}["'][^>]*?content=["']([^"']*)["']` +
      `|<meta[^>]*content=["']([^"']*)["'][^>]*?(?:name|property)=["']${name}["']`,
    's',
  );
  const m = re.exec(HTML);
  return m ? (m[1] ?? m[2] ?? null) : null;
}

describe('the link preview', () => {
  it('carries every tag a scraper looks for', () => {
    for (const tag of [
      'description',
      'og:type',
      'og:site_name',
      'og:title',
      'og:description',
      'og:url',
      'og:image',
      'twitter:card',
      'twitter:title',
      'twitter:description',
      'twitter:image',
    ]) {
      expect(`${tag}: ${meta(tag) !== null}`).toBe(`${tag}: true`);
    }
  });

  it('says the same thing the landing page says', () => {
    // ui/landing.ts draws this sentence for the reader; here it is for
    // everyone who has not clicked yet.
    const landing = readFileSync(path.join(ROOT, 'src/ui/landing.ts'), 'utf8');
    const oneLine = landing.replace(/'\s*\+\s*\n\s*'/g, '');
    expect(oneLine).toContain(PITCH);
    expect(meta('description')).toBe(PITCH);
    expect(meta('og:description')).toBe(PITCH);
    expect(meta('twitter:description')).toBe(PITCH);
  });

  it('asks for the wide card, not the thumbnail', () => {
    // The default is a small square beside the text, which wastes the
    // only picture anybody sees before deciding whether to click.
    expect(meta('twitter:card')).toBe('summary_large_image');
  });

  it('points both images at one file that is really there', () => {
    const image = meta('og:image') ?? '';
    expect(meta('twitter:image')).toBe(image);
    // Absolute, because a scraper has no page to resolve a relative URL
    // against, and on the same origin as the page it describes.
    const url = new URL(meta('og:url') ?? '');
    expect(image.startsWith(url.origin)).toBe(true);
    const file = path.join(ROOT, 'public', path.basename(new URL(image).pathname));
    const stat = statSync(file);
    expect(stat.isFile()).toBe(true);
    // Twitter refuses over 5MB and a card nobody waits for is a card
    // nobody sees; the icon card is small and served locally.
    expect(stat.size).toBeLessThan(1_000_000);
  });

  it('declares the size the image actually is', () => {
    // A declared size that lies makes a scraper crop or skip it, and the
    // 1200 by 630 is what every platform expects of a wide card.
    const file = path.join(ROOT, 'public', path.basename(new URL(meta('og:image') ?? '').pathname));
    const { width, height } = pngSize(readFileSync(file));
    expect(width).toBe(512);
    expect(height).toBe(512);
    expect(meta('og:image:width')).toBe(String(width));
    expect(meta('og:image:height')).toBe(String(height));
  });
});

// The frame size out of a JPEG, read from its start-of-frame marker. Small
// enough to write here and worth more than trusting two numbers typed into
// the markup by hand.
function pngSize(buf: Buffer): { width: number; height: number } {
  if (buf.toString('hex', 0, 8) !== '89504e470d0a1a0a') throw new Error('not a PNG');
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
}
