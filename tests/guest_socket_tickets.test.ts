import { describe, expect, it } from 'vitest';
import { GUEST_SOCKET_TICKET_TTL_MS, GuestSocketTickets } from '../server/guest_socket_tickets';

describe('guest WebSocket tickets', () => {
  it('binds a short-lived ticket to one guest and consumes it once', () => {
    const tickets = new GuestSocketTickets();
    const token = tickets.issue(-42, 10_000);
    expect(tickets.resolve(token, 10_001)).toBe(-42);
    expect(tickets.consume(token, 10_002)).toBe(-42);
    expect(tickets.consume(token, 10_003)).toBeUndefined();
  });

  it('expires tickets and does not resolve them after their deadline', () => {
    const tickets = new GuestSocketTickets();
    const token = tickets.issue(-7, 100);
    expect(tickets.resolve(token, 100 + GUEST_SOCKET_TICKET_TTL_MS - 1)).toBe(-7);
    expect(tickets.resolve(token, 100 + GUEST_SOCKET_TICKET_TTL_MS)).toBeUndefined();
  });
});
