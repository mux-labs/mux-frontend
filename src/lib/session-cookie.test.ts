import { baseAttributes, buildClearSessionCookie, parseSessionCookie, readAttribute } from './session-cookie';

describe('baseAttributes', () => {
  it('has the expected signature', () => {
    expect(baseAttributes.length).toBe(1);
  });

  it('returns the expected value for an empty or unauthorized input', () => {
    expect(baseAttributes(undefined as unknown as boolean)).toEqual({});
  });
});

describe('buildClearSessionCookie', () => {
  it('has the expected signature', () => {
    expect(buildClearSessionCookie.length).toBe(0);
  });

  it('returns the expected value for an empty or unauthorized input', () => {
    expect(buildClearSessionCookie()).toEqual({
      name: 'session',
      value: '',
      options: {
        httpOnly: true,
        secure: true,
        sameSite: 'lax',
        path: '/',
        maxAge: 0,
      },
    });
  });
});

describe('parseSessionCookie', () => {
  it('has the expected signature', () => {
    expect(parseSessionCookie.length).toBe(1);
  });

  it('returns the expected value for an empty or unauthorized input', () => {
    expect(parseSessionCookie('')).toBeUndefined();
    expect(parseSessionCookie('other=value')).toBeUndefined();
  });
});

describe('readAttribute', () => {
  it('has the expected signature', () => {
    expect(readAttribute.length).toBe(2);
  });

  it('returns the expected value for an empty or unauthorized input', () => {
    expect(readAttribute('', 'session')).toBeUndefined();
    expect(readAttribute('other=value', 'session')).toBeUndefined();
  });
});
