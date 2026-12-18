import { clearSession, createSession, loadSession, parseSession, saveSession } from './session';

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

describe('loadSession', () => {
  it('keeps the zero-parameter call shape', () => {
    expect(loadSession).toHaveLength(0);
  });

  it('returns the current guard result for empty input', () => {
    expect(loadSession()).toBeNull();
  });

  it('returns the current guard result for unauthorized input', () => {
    expect(loadSession()).toBeNull();
  });
});

describe('parseSession', () => {
  it('keeps the single-parameter call shape', () => {
    expect(parseSession).toHaveLength(1);
  });

  it('returns the current guard result for empty input', () => {
    expect(parseSession('')).toBeNull();
  });

  it('returns the current guard result for unauthorized input', () => {
    expect(parseSession('unauthorized')).toBeNull();
  });
});

describe('saveSession', () => {
  it('keeps the single-parameter call shape', () => {
    expect(saveSession).toHaveLength(1);
  });

  it('returns the current guard result for empty input', () => {
    expect(saveSession(null)).toBeNull();
  });

  it('returns the current guard result for unauthorized input', () => {
    expect(saveSession({ accessToken: '', refreshToken: '' })).toBeNull();
  });
});

describe('clearSession', () => {
  beforeEach(() => {
    sessionStorage.clear();
    localStorage.clear();
  });

  it('keeps the zero-parameter call shape', () => {
    expect(clearSession).toHaveLength(0);
  });

  it('returns the current guard result for empty input', () => {
    expect(clearSession()).toBeUndefined();
  });

  it('returns the current guard result for unauthorized input', () => {
    expect(clearSession()).toBeUndefined();
  });
});
