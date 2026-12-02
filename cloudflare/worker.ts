// @ts-nocheck
import { DurableObject } from "cloudflare:workers";

// Cloudflare edge API for Legends Arena accounts and the cosmetic shop.
// The existing Node.js match server is not part of this Worker migration yet.
const COOKIE = "loc_session";
const SESSION_TTL = 30 * 24 * 60 * 60;
const PASSWORD_MIN = 8;
const PASSWORD_MAX = 200;

const FRAMES = [
  { id: "frame_bronze", name: "Бронзовая", description: "Тёплая бронзовая окантовка профиля.", price: 100, color: "#bd8755", glow: "rgba(189,135,85,.35)" },
  { id: "frame_azure", name: "Лазурная", description: "Холодное синее сияние арены.", price: 250, color: "#55b8ef", glow: "rgba(85,184,239,.4)" },
  { id: "frame_emerald", name: "Изумрудная", description: "Зелёный свет победителя.", price: 400, color: "#57d6a0", glow: "rgba(87,214,160,.4)" },
  { id: "frame_crimson", name: "Багровая", description: "Яркая красная рамка для профиля.", price: 600, color: "#e36b83", glow: "rgba(227,107,131,.45)" },
  { id: "frame_royal", name: "Королевская", description: "Золотое сияние легендарной арены.", price: 900, color: "#f0cf70", glow: "rgba(240,207,112,.5)" },
];

function json(data: unknown, status = 200, extra?: HeadersInit): Response {
  const headers = new Headers(extra);
  headers.set("content-type", "application/json; charset=utf-8");
  headers.set("cache-control", "no-store");
  return new Response(JSON.stringify(data), { status, headers });
}
function foldName(value: string): string { return value.toLowerCase().replace(/[_-]/g, ""); }
function validName(value: string): boolean {
  return value.length >= 3 && value.length <= 16 && /^[A-Za-z0-9_-]+$/.test(value) && foldName(value).length >= 3;
}
function randomHex(bytes: number): string {
  const data = new Uint8Array(bytes);
  crypto.getRandomValues(data);
  return [...data].map((v) => v.toString(16).padStart(2, "0")).join("");
}
async function passwordHash(password: string, saltHex: string): Promise<string> {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: Uint8Array.from(saltHex.match(/.{2}/g) ?? [], (x) => parseInt(x, 16)), iterations: 210000 }, key, 256);
  return [...new Uint8Array(bits)].map((v) => v.toString(16).padStart(2, "0")).join("");
}
function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}
function cookie(req: Request): string | null {
  const header = req.headers.get("cookie") ?? "";
  for (const part of header.split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (key === COOKIE) return rest.join("=") || null;
  }
  return null;
}
function sessionCookie(value: string, maxAge = SESSION_TTL): string {
  return `${COOKIE}=${value}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;
}
function clearCookie(): string { return sessionCookie("", 0); }
async function body(req: Request): Promise<Record<string, unknown>> {
  try {
    const value = await req.json();
    return value && typeof value === "object" ? value as Record<string, unknown> : {};
  } catch { return {}; }
}

export class GameDatabase extends DurableObject {
  private sql: any;
  constructor(ctx: any, env: any) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec(`CREATE TABLE IF NOT EXISTS accounts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      folded_name TEXT NOT NULL UNIQUE,
      password_salt TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      rating INTEGER NOT NULL DEFAULT 1000,
      rated_games INTEGER NOT NULL DEFAULT 0,
      laurels INTEGER NOT NULL DEFAULT 0,
      cosmetics TEXT NOT NULL DEFAULT '[]',
      equipped_frame TEXT
    )`);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS sessions (
      token TEXT PRIMARY KEY,
      account_id INTEGER NOT NULL,
      created_at INTEGER NOT NULL,
      expires_at INTEGER NOT NULL,
      FOREIGN KEY(account_id) REFERENCES accounts(id) ON DELETE CASCADE
    )`);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS login_attempts (
      rate_key TEXT PRIMARY KEY,
      window_started INTEGER NOT NULL,
      failures INTEGER NOT NULL
    )`);
  }

  private account(id: number): any | null {
    return this.sql.exec("SELECT id, name, created_at, rating, rated_games, laurels, cosmetics, equipped_frame FROM accounts WHERE id = ?", id).toArray()[0] ?? null;
  }
  private publicSelf(a: any): Record<string, unknown> {
    let cosmetics: string[] = [];
    try { cosmetics = JSON.parse(a.cosmetics || "[]"); } catch { cosmetics = []; }
    return {
      id: a.id, name: a.name, createdAt: a.created_at, rating: a.rating, ratedGames: a.rated_games,
      email: null, emailConfirmed: false, discord: null, laurels: a.laurels,
      collection: [], cosmetics, equippedFrame: a.equipped_frame ?? null,
    };
  }
  private async signedIn(req: Request): Promise<any | null> {
    const token = cookie(req);
    if (!token) return null;
    const now = Date.now();
    const session = this.sql.exec("SELECT account_id FROM sessions WHERE token = ? AND expires_at > ?", token, now).toArray()[0];
    if (!session) return null;
    this.sql.exec("UPDATE sessions SET expires_at = ? WHERE token = ?", now + SESSION_TTL * 1000, token);
    return this.account(session.account_id);
  }
  private async issueSession(accountId: number): Promise<string> {
    const token = randomHex(32);
    const now = Date.now();
    this.sql.exec("INSERT INTO sessions (token, account_id, created_at, expires_at) VALUES (?, ?, ?, ?)", token, accountId, now, now + SESSION_TTL * 1000);
    return token;
  }
  private async rateKey(name: string, req: Request): Promise<string> {
    const ip = req.headers.get("CF-Connecting-IP") ?? "unknown";
    const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(foldName(name) + "|" + ip));
    return [...new Uint8Array(bytes)].map((v) => v.toString(16).padStart(2, "0")).join("");
  }

  async fetch(req: Request): Promise<Response> {
    const url = new URL(req.url);
    const path = url.pathname;
    if (path === "/api/healthz") return json({ ok: true, service: "legends-arena-accounts" });

    if (path === "/api/register" || path === "/api/login") {
      if (req.method !== "POST") return json({ error: "Нужен POST-запрос." }, 405);
      const data = await body(req);
      const name = typeof data.name === "string" ? data.name.trim() : "";
      const password = typeof data.password === "string" ? data.password : "";
      if (!validName(name)) return json({ error: "Имя: 3–16 символов, только латинские буквы, цифры, _ и -." }, 400);
      if (password.length < PASSWORD_MIN || password.length > PASSWORD_MAX) return json({ error: "Пароль должен содержать от 8 до 200 символов." }, 400);
      const rateKey = await this.rateKey(name, req);
      const now = Date.now();
      const attempt = this.sql.exec("SELECT window_started, failures FROM login_attempts WHERE rate_key = ?", rateKey).toArray()[0];
      if (attempt && now - attempt.window_started < 15 * 60_000 && attempt.failures >= 8) {
        return json({ error: "Слишком много попыток. Подождите 15 минут." }, 429, { "retry-after": "900" });
      }

      if (path === "/api/register") {
        const salt = randomHex(16);
        const hash = await passwordHash(password, salt);
        try {
          this.sql.exec("INSERT INTO accounts (name, folded_name, password_salt, password_hash, created_at) VALUES (?, ?, ?, ?, ?)", name, foldName(name), salt, hash, now);
        } catch {
          return json({ error: "Это имя уже занято." }, 409);
        }
        const created = this.sql.exec("SELECT id FROM accounts WHERE folded_name = ?", foldName(name)).toArray()[0];
        const token = await this.issueSession(created.id);
        this.sql.exec("DELETE FROM login_attempts WHERE rate_key = ?", rateKey);
        return json(this.publicSelf(this.account(created.id)), 200, { "set-cookie": sessionCookie(token) });
      }

      const found = this.sql.exec("SELECT id, password_salt, password_hash FROM accounts WHERE folded_name = ?", foldName(name)).toArray()[0];
      const candidate = found ? await passwordHash(password, found.password_salt) : await passwordHash(password, randomHex(16));
      if (!found || !safeEqual(candidate, found.password_hash)) {
        if (attempt && now - attempt.window_started < 15 * 60_000) {
          this.sql.exec("UPDATE login_attempts SET failures = failures + 1 WHERE rate_key = ?", rateKey);
        } else {
          this.sql.exec("INSERT OR REPLACE INTO login_attempts (rate_key, window_started, failures) VALUES (?, ?, 1)", rateKey, now);
        }
        return json({ error: "Неверное имя или пароль." }, 401);
      }
      this.sql.exec("DELETE FROM login_attempts WHERE rate_key = ?", rateKey);
      const token = await this.issueSession(found.id);
      return json(this.publicSelf(this.account(found.id)), 200, { "set-cookie": sessionCookie(token) });
    }

    if (path === "/api/logout" && req.method === "POST") {
      const token = cookie(req);
      if (token) {
        if (url.searchParams.get("all") === "1") {
          const session = this.sql.exec("SELECT account_id FROM sessions WHERE token = ?", token).toArray()[0];
          if (session) this.sql.exec("DELETE FROM sessions WHERE account_id = ?", session.account_id);
        } else this.sql.exec("DELETE FROM sessions WHERE token = ?", token);
      }
      return json({ ok: true }, 200, { "set-cookie": clearCookie() });
    }

    const me = await this.signedIn(req);
    if (!me) return json({ error: "Сначала войдите в аккаунт." }, 401);
    if (path === "/api/me" && req.method === "GET") return json(this.publicSelf(me));

    if (path === "/api/cosmetics" && req.method === "GET") {
      return json({ laurels: me.laurels, owned: JSON.parse(me.cosmetics || "[]"), equippedFrame: me.equipped_frame ?? null, items: FRAMES });
    }
    if (path === "/api/cosmetics/buy" && req.method === "POST") {
      const data = await body(req);
      const frameId = typeof data.frameId === "string" ? data.frameId : "";
      const item = FRAMES.find((frame) => frame.id === frameId);
      if (!item) return json({ error: "Этот предмет недоступен." }, 400);
      const result = this.ctx.storage.transactionSync(() => {
        const current = this.account(me.id);
        const owned: string[] = JSON.parse(current.cosmetics || "[]");
        if (owned.includes(frameId)) return { error: "Этот предмет уже куплен." };
        if (current.laurels < item.price) return { error: "Недостаточно кристаллов Арены." };
        owned.push(frameId);
        const balance = current.laurels - item.price;
        this.sql.exec("UPDATE accounts SET laurels = ?, cosmetics = ? WHERE id = ?", balance, JSON.stringify(owned), me.id);
        return { laurels: balance, owned };
      });
      return json(result, "error" in result ? 400 : 200);
    }
    if (path === "/api/cosmetics/equip" && req.method === "POST") {
      const data = await body(req);
      const frameId = typeof data.frameId === "string" ? data.frameId : null;
      const owned: string[] = JSON.parse(me.cosmetics || "[]");
      if (frameId !== null && !owned.includes(frameId)) return json({ error: "Сначала купите эту рамку." }, 400);
      this.sql.exec("UPDATE accounts SET equipped_frame = ? WHERE id = ?", frameId, me.id);
      return json({ ok: true });
    }
    return json({ error: "Неизвестный адрес API." }, 404);
  }
}

export default {
  async fetch(request: Request, env: any): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname.startsWith("/api/")) {
      const id = env.GAME_DB.idFromName("legends-arena-main");
      try {
        return await env.GAME_DB.get(id).fetch(request);
      } catch (error) {
        const detail = error instanceof Error ? error.message : String(error);
        console.error("Legends Arena API failure:", error);
        // Temporary diagnostic response so registration failures are readable
        // by the client instead of becoming an opaque Cloudflare error page.
        return json({ error: `Ошибка API: ${detail}` }, 500);
      }
    }
    return env.ASSETS.fetch(request);
  },
};
