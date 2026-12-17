import { NextRequest } from 'next/server';
import { resolveCallerRole } from './route';

describe('resolveCallerRole', () => {
  it('resolves the caller role from the session/JWT', () => {
    const adminReq = new NextRequest('http://localhost/api/team/1', {
      headers: { authorization: 'Bearer token', 'x-role': 'admin' },
    });
    expect(resolveCallerRole(adminReq)).toBe('admin');

    const devReq = new NextRequest('http://localhost/api/team/1', {
      headers: { authorization: 'ApiKey token', 'x-role': 'developer' },
    });
    expect(resolveCallerRole(devReq)).toBe('developer');
  });

  it('denies by default: returns null when unauthorized', () => {
    const noAuthReq = new NextRequest('http://localhost/api/team/1', {
      headers: { 'x-role': 'admin' },
    });
    expect(resolveCallerRole(noAuthReq)).toBeNull();

    const badSchemeReq = new NextRequest('http://localhost/api/team/1', {
      headers: { authorization: 'Basic token', 'x-role': 'admin' },
    });
    expect(resolveCallerRole(badSchemeReq)).toBeNull();

    const missingTokenReq = new NextRequest('http://localhost/api/team/1', {
      headers: { authorization: 'Bearer', 'x-role': 'admin' },
    });
    expect(resolveCallerRole(missingTokenReq)).toBeNull();

    const unknownRoleReq = new NextRequest('http://localhost/api/team/1', {
      headers: { authorization: 'Bearer token', 'x-role': 'guest' },
    });
    expect(resolveCallerRole(unknownRoleReq)).toBeNull();
  });
});
