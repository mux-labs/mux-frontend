import { NextRequest } from 'next/server';
import { DELETE, resolveCallerRole } from './route';
import { mockTeam } from '../store';

describe('resolveCallerRole', () => {
  it('has the expected call shape and returns null for empty input', () => {
    const req = new NextRequest('http://localhost/api/team/1');
    const result: 'admin' | 'developer' | null = resolveCallerRole(req);
    expect(result).toBeNull();
  });

  it('returns null for unauthorized input', () => {
    const req = new NextRequest('http://localhost/api/team/1', {
      headers: { authorization: 'Bearer token', 'x-role': 'guest' },
    });
    expect(resolveCallerRole(req)).toBeNull();
  });

  it('returns the role for authorized input', () => {
    const req = new NextRequest('http://localhost/api/team/1', {
      headers: { authorization: 'Bearer token', 'x-role': 'admin' },
    });
    expect(resolveCallerRole(req)).toBe('admin');
  });
});

describe('DELETE /api/team/[id]', () => {
  const originalTeam = [...mockTeam];

  beforeEach(() => {
    mockTeam.splice(0, mockTeam.length, ...originalTeam);
  });

  afterAll(() => {
    mockTeam.splice(0, mockTeam.length, ...originalTeam);
  });

  function makeRequest(role?: 'admin' | 'developer', auth = true) {
    const headers: Record<string, string> = {};
    if (auth) {
      headers.authorization = 'Bearer test-token';
    }
    if (role) {
      headers['x-role'] = role;
    }
    return new NextRequest('http://localhost/api/team/member-1', {
      method: 'DELETE',
      headers,
    });
  }

  it('removes a member when called by an admin', async () => {
    const target = mockTeam[0];
    expect(target).toBeDefined();

    const res = await DELETE(makeRequest('admin'), {
      params: Promise.resolve({ id: target.id }),
    });

    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.member.id).toBe(target.id);
    expect(mockTeam.find((m) => m.id === target.id)).toBeUndefined();
  });

  it('rejects non-admin callers with 403', async () => {
    const target = mockTeam[0];
    expect(target).toBeDefined();

    const res = await DELETE(makeRequest('developer'), {
      params: Promise.resolve({ id: target.id }),
    });

    expect(res.status).toBe(403);
    expect(mockTeam.find((m) => m.id === target.id)).toBeDefined();
  });

  it('rejects unauthenticated callers with 401', async () => {
    const target = mockTeam[0];
    expect(target).toBeDefined();

    const res = await DELETE(makeRequest(undefined, false), {
      params: Promise.resolve({ id: target.id }),
    });

    expect(res.status).toBe(401);
    expect(mockTeam.find((m) => m.id === target.id)).toBeDefined();
  });

  it('returns 404 when the member does not exist', async () => {
    const res = await DELETE(makeRequest('admin'), {
      params: Promise.resolve({ id: 'does-not-exist' }),
    });

    expect(res.status).toBe(404);
  });
});
