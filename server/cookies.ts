// The Cookie and Set-Cookie headers, by hand. Pure string work, no
// dependency: the session cookie is the only one this server sets
// (ADR 0006), so a full cookie library would be a package to audit for
// two functions.
//
// The parser is deliberately forgiving in one direction only. It reads
// whatever a browser or a proxy sends without throwing, and returns
// nothing for anything it does not understand: an unreadable Cookie
// header means "not logged in", never a crash and never a guess.

export interface CookieOptions {
  maxAgeS: number;
  // Off only for a plain-http origin that is not localhost, which
  // production never is: Caddy terminates TLS in front of this process.
  secure: boolean;
  // Cross-site game embeds need a partitioned cookie (CHIPS). It is only
  // emitted alongside Secure; browsers without CHIPS may still block it.
  sameSite?: 'Lax' | 'None';
  partitioned?: boolean;
}

// name -> value. A repeated name keeps the first, which is what browsers
// send first for the most specific path; later duplicates are the ones a
// stale wider-scoped cookie would contribute.
export function parseCookies(header: string | undefined): Map<string, string> {
  const out = new Map<string, string>();
  if (!header) return out;
  for (const part of header.split(';')) {
    const eq = part.indexOf('=');
    if (eq <= 0) continue;
    const name = part.slice(0, eq).trim();
    if (name.length === 0 || out.has(name)) continue;
    let value = part.slice(eq + 1).trim();
    // Values with separators in them arrive quoted (RFC 6265).
    if (value.length >= 2 && value.startsWith('"') && value.endsWith('"')) {
      value = value.slice(1, -1);
    }
    out.set(name, decodeCookieValue(value));
  }
  return out;
}

// A malformed percent escape is a client's problem, not ours: keep the
// raw text rather than throwing, and let the session lookup miss.
function decodeCookieValue(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

// Lax remains the default for the Guest cookie and ordinary same-site
// use. The account session opts into None + Partitioned for Yandex Games:
// CHIPS scopes it to the embedding top-level site, avoiding an unpartitioned
// third-party cookie while preserving the default's narrower behavior.
export function serializeCookie(name: string, value: string, opts: CookieOptions): string {
  const parts = [
    `${name}=${encodeURIComponent(value)}`,
    'Path=/',
    'HttpOnly',
    `SameSite=${opts.sameSite ?? 'Lax'}`,
    `Max-Age=${Math.max(0, Math.floor(opts.maxAgeS))}`,
  ];
  if (opts.secure) parts.push('Secure');
  if (opts.partitioned && opts.secure) parts.push('Partitioned');
  return parts.join('; ');
}

// Clearing is setting the same cookie empty and already expired; the
// attributes have to match or the browser keeps the old one alongside.
export function clearCookie(name: string, opts: Pick<CookieOptions, 'secure'>): string {
  return serializeCookie(name, '', { maxAgeS: 0, secure: opts.secure });
}

// A request a browser says another site made (Sec-Fetch-Site: cross-site),
// such as a form on someone else's page posted here. Lax keeps the cookies
// off it, yet the answer to a top-level POST may still set one, so a route
// that hands out a cookie refuses it rather than replace the one the
// browser holds (ADR 0033). No header, from an older browser or a script,
// is not one.
export function crossSiteRequest(header: string | string[] | undefined): boolean {
  const value = Array.isArray(header) ? header[0] : header;
  return value === 'cross-site';
}
