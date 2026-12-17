import { NextRequest } from 'next/server';
import { resolveCallerRole } from './route';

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
