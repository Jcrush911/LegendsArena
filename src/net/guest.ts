// A Guest for the public queue (ADR 0024). The short-lived socket ticket
// is held only in memory and sent as a WebSocket subprotocol, never in a URL.
export const GUEST_ROUTE = '/api/guest';

let socketTicket: string | null = null;

export function guestSocketProtocols(): string[] {
  return socketTicket ? ['legendsarena', `guest.${socketTicket}`] : ['legendsarena'];
}

export async function openGuest(
  post: typeof fetch = (input, init) => fetch(input, init),
): Promise<string | null> {
  socketTicket = null;
  try {
    const res = await post(GUEST_ROUTE, { method: 'POST', credentials: 'same-origin' });
    if (!res.ok) return null;
    const body = (await res.json()) as { name?: unknown; socketToken?: unknown };
    if (typeof body.name !== 'string' || body.name.length === 0) return null;
    if (typeof body.socketToken === 'string' && /^[a-f0-9]{48}$/.test(body.socketToken)) {
      socketTicket = body.socketToken;
    }
    return body.name;
  } catch {
    return null;
  }
}
