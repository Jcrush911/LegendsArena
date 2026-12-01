import { randomBytes } from 'node:crypto';

// Short-lived, single-use bearer tickets for browser WebSocket upgrades.
// They replace third-party cookies when the game is embedded by a host
// such as Yandex Games. Tickets are never persisted.
export const GUEST_SOCKET_TICKET_TTL_MS = 90_000;

export class GuestSocketTickets {
  private readonly tickets = new Map<string, { guestId: number; expiresAt: number }>();

  issue(guestId: number, now: number): string {
    this.sweep(now);
    const token = randomBytes(24).toString('hex');
    this.tickets.set(token, { guestId, expiresAt: now + GUEST_SOCKET_TICKET_TTL_MS });
    return token;
  }

  resolve(token: string, now: number): number | undefined {
    const ticket = this.tickets.get(token);
    if (!ticket) return undefined;
    if (ticket.expiresAt <= now) {
      this.tickets.delete(token);
      return undefined;
    }
    return ticket.guestId;
  }

  consume(token: string, now: number): number | undefined {
    const guestId = this.resolve(token, now);
    if (guestId !== undefined) this.tickets.delete(token);
    return guestId;
  }

  private sweep(now: number): void {
    for (const [token, ticket] of this.tickets) {
      if (ticket.expiresAt <= now) this.tickets.delete(token);
    }
  }
}
