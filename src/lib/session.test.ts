import {
  clearSession,
  createDemoSession,
  createExpiredDemoSession,
  createSession,
  getItem,
  getStorage,
  isSessionValid,
  loadSession,
  parseSession,
  removeItem,
  saveSession,
  setItem,
} from './session';

describe('createSession', () => {
  const tokenBlock = {
    accessToken: 'access-token-123',
    refreshToken: 'refresh-token-456',
  };

  beforeEach(() => {
    sessionStorage.clear();
    localStorage.clear();
    jest.restoreAllMocks();
  });

  it('is declared with a single tokens parameter', () => {
    expect(createSession.length).toBe(1);
  });

  it('builds a persisted session record from the token block', () => {
    const session = createSession(tokenBlock);

    expect(session).toEqual(
      expect.objectContaining({
        accessToken: tokenBlock.accessToken,
        refreshToken: tokenBlock.refreshToken,
      }),
    );
  });

  it('stores tokens in sessionStorage only and never in localStorage', () => {
    const sessionSetItem = jest.spyOn(Storage.prototype, 'setItem');

    createSession(tokenBlock);

    const sessionStorageWrites = sessionSetItem.mock.contexts.filter(
      (ctx) => ctx === sessionStorage,
    );
    const localStorageWrites = sessionSetItem.mock.contexts.filter(
      (ctx) => ctx === localStorage,
    );

    expect(sessionStorageWrites.length).toBeGreaterThan(0);
    expect(localStorageWrites).toHaveLength(0);
    expect(localStorage.length).toBe(0);
  });

  it('does not read tokens from NEXT_PUBLIC_* environment variables', () => {
    const originalAccess = process.env.NEXT_PUBLIC_ACCESS_TOKEN;
    const originalRefresh = process.env.NEXT_PUBLIC_REFRESH_TOKEN;
    process.env.NEXT_PUBLIC_ACCESS_TOKEN = 'env-access-token';
    process.env.NEXT_PUBLIC_REFRESH_TOKEN = 'env-refresh-token';

    try {
      const session = createSession(tokenBlock);

      expect(session.accessToken).toBe(tokenBlock.accessToken);
      expect(session.refreshToken).toBe(tokenBlock.refreshToken);
      expect(session.accessToken).not.toBe('env-access-token');
      expect(session.refreshToken).not.toBe('env-refresh-token');
    } finally {
      if (originalAccess === undefined) {
        delete process.env.NEXT_PUBLIC_ACCESS_TOKEN;
      } else {
        process.env.NEXT_PUBLIC_ACCESS_TOKEN = originalAccess;
      }
      if (originalRefresh === undefined) {
        delete process.env.NEXT_PUBLIC_REFRESH_TOKEN;
      } else {
        process.env.NEXT_PUBLIC_REFRESH_TOKEN = originalRefresh;
      }
    }
  });
});

describe('createDemoSession', () => {
  it('is declared with no parameters', () => {
    expect(createDemoSession.length).toBe(0);
  });

  it('returns the current guard error for empty or unauthorized input', () => {
    expect(() => createDemoSession()).toThrow();
  });
});

describe('createExpiredDemoSession', () => {
  it('is declared with no parameters', () => {
    expect(createExpiredDemoSession.length).toBe(0);
  });

  it('returns the current guard error for empty or unauthorized input', () => {
    expect(() => createExpiredDemoSession()).toThrow();
  });
});

describe('isSessionValid', () => {
  it('is declared with a single session parameter', () => {
    expect(isSessionValid.length).toBe(1);
  });

  it('returns false for an empty session', () => {
    expect(isSessionValid(undefined)).toBe(false);
    expect(isSessionValid(null)).toBe(false);
  });

  it('returns false for an unauthorized session', () => {
    expect(isSessionValid({})).toBe(false);
    expect(isSessionValid({ accessToken: '' })).toBe(false);
  });
});

describe('getStorage', () => {
  beforeEach(() => {
    sessionStorage.clear();
    localStorage.clear();
    jest.restoreAllMocks();
  });

  it('is declared with a zero-argument signature', () => {
    expect(getStorage.length).toBe(0);
  });

  it('returns the session storage for an empty or unauthorized input', () => {
    expect(getStorage()).toBe(sessionStorage);
  });
});

describe('getItem', () => {
  beforeEach(() => {
    sessionStorage.clear();
    localStorage.clear();
    jest.restoreAllMocks();
  });

  it('is declared with a single-argument signature', () => {
    expect(getItem.length).toBe(1);
  });

  it('returns null for an empty or unauthorized input', () => {
    expect(getItem('')).toBeNull();
    expect(getItem('missing-key')).toBeNull();
  });
});

describe('setItem', () => {
  beforeEach(() => {
    sessionStorage.clear();
    localStorage.clear();
    jest.restoreAllMocks();
  });

  it('is declared with a two-argument signature', () => {
    expect(setItem.length).toBe(2);
  });

  it('returns the current guard result for an empty or unauthorized input', () => {
    expect(setItem('', 'value')).toBeUndefined();
    expect(setItem('missing-key', 'value')).toBeUndefined();
  });
});

describe('removeItem', () => {
  beforeEach(() => {
    sessionStorage.clear();
    localStorage.clear();
    jest.restoreAllMocks();
  });

  it('is declared with a single-argument signature', () => {
    expect(removeItem.length).toBe(1);
  });

  it('returns the current guard result for an empty or unauthorized input', () => {
    expect(removeItem('')).toBeUndefined();
    expect(removeItem('missing-key')).toBeUndefined();
  });
});
  });
});
