import { describe, it, expect, beforeEach } from 'vitest';
import { POST } from './route';
import { issueToken, resetMockTeam, mockTeam } from './store';

function makeRequest(body: unknown, token?: string): Request {
  const headers: Record<string, string> = { 'content-type': 'application/json' };
  if (token) headers.authorization = `Bearer ${token}`;
  return new Request('http://localhost/api/team', {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  });
}

describe('POST /api/team', () => {
  beforeEach(() => {
    resetMockTeam();
  });

  it('rejects unauthenticated callers with 401', async () => {
    const res = await POST(makeRequest({ name: 'New User', email: 'new@muxprotocol.com', role: 'developer' }));
    expect(res.status).toBe(401);
  });

  it('rejects non-admin callers with 403', async () => {
    const token = issueToken('bob', 'developer');
    const res = await POST(
      makeRequest({ name: 'New User', email: 'new@muxprotocol.com', role: 'developer' }, token),
    );
    expect(res.status).toBe(403);
  });

  it('adds a member when called by an admin', async () => {
    const token = issueToken('alice', 'admin');
    const res = await POST(
      makeRequest({ name: 'New User', email: 'new@muxprotocol.com', role: 'developer' }, token),
    );
    expect(res.status).toBe(201);
    const body = await res.json();
    expect(body.member.email).toBe('new@muxprotocol.com');
    expect(mockTeam.some((m) => m.email === 'new@muxprotocol.com')).toBe(true);
  });

  it('is idempotent on email for the same role', async () => {
    const token = issueToken('alice', 'admin');
    const payload = { name: 'New User', email: 'new@muxprotocol.com', role: 'developer' };
    const first = await POST(makeRequest(payload, token));
    expect(first.status).toBe(201);
    const countAfterFirst = mockTeam.length;

    const second = await POST(makeRequest(payload, token));
    expect(second.status).toBe(200);
    expect(mockTeam.length).toBe(countAfterFirst);
  });
});
