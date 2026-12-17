import { afterEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import {
  OnboardingErrorCode,
  POST,
  __test__,
  provisionFirstWallet,
  resolveAuthContext,
} from './route';

const AUTH_HEADERS = {
  authorization: 'Bearer test-token',
  'x-subject': 'user_owner',
  'x-role': 'owner',
  'x-owner-scopes': 'user_owner',
  'idempotency-key': 'idem-1',
};

function walletRequest(
  body: unknown = {},
  headers: Record<string, string> = AUTH_HEADERS,
) {
  return new NextRequest('http://localhost/api/wallets', {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...headers },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
}

function without(key: string) {
  const rest: Record<string, string> = { ...AUTH_HEADERS };
  delete rest[key];
  return rest;
}

async function errorCode(res: Response) {
  const json = await res.json();
  return json.error.code as string;
}

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('resolveAuthContext', () => {
  it('holds the declared signature: single NextRequest param returning AuthContext | null', () => {
    // Compile-time contract: resolveAuthContext must accept exactly one
    // NextRequest and return AuthContext | null (not a widened signature).
    const fn: (req: NextRequest) => ReturnType<typeof resolveAuthContext> =
      resolveAuthContext;
    expect(typeof fn).toBe('function');
    expect(fn.length).toBe(1);
  });

  it('returns a valid auth context for a well-formed owner credential', () => {
    const ctx = resolveAuthContext(walletRequest({}));
    expect(ctx).not.toBeNull();
    expect(ctx?.subject).toBe('user_owner');
    expect(ctx?.role).toBe('owner');
  });

  it('accepts an API key in place of a bearer token', () => {
    const ctx = resolveAuthContext(
      walletRequest({}, { ...without('authorization'), 'x-api-key': 'key_123' }),
    );
    expect(ctx).not.toBeNull();
  });

  it('returns null when no credential is present', () => {
    const ctx = resolveAuthContext(
      walletRequest({}, { 'x-subject': 'user_owner', 'x-role': 'owner' }),
    );
    expect(ctx).toBeNull();
  });

  it('returns null when the subject or role cannot be resolved', () => {
    expect(resolveAuthContext(walletRequest({}, without('x-subject')))).toBeNull();
    expect(resolveAuthContext(walletRequest({}, without('x-role')))).toBeNull();
  });

  it('returns null for an unknown role', () => {
    expect(
      resolveAuthContext(walletRequest({}, { ...AUTH_HEADERS, 'x-role': 'admin' })),
    ).toBeNull();
  });

  it('returns null for an expired token', () => {
    expect(
      resolveAuthContext(walletRequest({}, { ...AUTH_HEADERS, 'x-token-expires-at': '0' })),
    ).toBeNull();
  });

  it('returns null for a revoked delegate', () => {
    expect(
      resolveAuthContext(
        walletRequest({}, { ...AUTH_HEADERS, 'x-role': 'delegate', 'x-delegate-revoked': 'true' }),
      ),
    ).toBeNull();
  });
});

describe('isAuthorizedForOwner', () => {
  it('holds the declared signature: (auth: AuthContext, owner: string) => boolean', () => {
    // Compile-time contract: isAuthorizedForOwner must accept exactly
    // (AuthContext, string) and return boolean (not a widened signature).
    const fn: (
      auth: Parameters<typeof __test__.isAuthorizedForOwner>[0],
      owner: string,
    ) => boolean = __test__.isAuthorizedForOwner;
    expect(typeof fn).toBe('function');
    expect(fn.length).toBe(2);
  });

  it('denies an empty owner', () => {
    const auth = resolveAuthContext(walletRequest({}));
    expect(auth).not.toBeNull();
    expect(__test__.isAuthorizedForOwner(auth!, '')).toBe(false);
  });

  it('denies an owner the caller is not scoped to', () => {
    const auth = resolveAuthContext(walletRequest({}));
    expect(auth).not.toBeNull();
    expect(__test__.isAuthorizedForOwner(auth!, 'someone_else')).toBe(false);
  });

  it('allows an owner the caller is scoped to', () => {
    const auth = resolveAuthContext(walletRequest({}));
    expect(auth).not.toBeNull();
    expect(__test__.isAuthorizedForOwner(auth!, 'user_owner')).toBe(true);
  });
});

describe('POST /api/wallets auth checks', () => {
  it('returns 401 without any credential', async () => {
    const res = await POST(
      walletRequest({}, { 'x-subject': 'user_owner', 'x-role': 'owner' }),
    );
    expect(res.status).toBe(401);
    expect(await errorCode(res)).toBe(OnboardingErrorCode.UNAUTHORIZED);
  });

  it('returns 401 when subject or role cannot be resolved', async () => {
    expect((await POST(walletRequest({}, without('x-subject')))).status).toBe(401);
    expect((await POST(walletRequest({}, without('x-role')))).status).toBe(401);
  });

  it('returns 401 for an unknown role', async () => {
    const res = await POST(walletRequest({}, { ...AUTH_HEADERS, 'x-role': 'admin' }));
    expect(res.status).toBe(401);
  });

  it('rejects an unknown role header even with all other placeholder headers present', async () => {
    // `admin` is not one of the roles resolveAuthContext accepts (owner, delegate,
    // guardian), so the request must be denied before any onboarding work runs.
    // Once real token verification lands, swap the placeholder headers for a
    // verified token whose role is admin and keep expecting a denial.
    const res = await POST(
      walletRequest(
        {},
        {
          ...AUTH_HEADERS,
          authorization: 'Bearer verified-admin-token',
          'x-role': 'admin',
        },
      ),
    );
    expect(res.status).toBe(401);
    expect(await errorCode(res)).toBe(OnboardingErrorCode.UNAUTHORIZED);
  });

  it('accepts an API key in place of a bearer token', async () => {
    const res = await POST(
      walletRequest({}, { ...without('authorization'), 'x-api-key': 'key_123' }),
    );
    expect(res.status).not.toBe(401);
  });

  it('returns 403 when the caller is not scoped to the owner', async () => {
    const res = await POST(walletRequest({ owner: 'someone_else' }));
    expect(res.status).toBe(403);
    expect(await errorCode(res)).toBe(OnboardingErrorCode.FORBIDDEN);
  });

  it('returns 403 for a delegate with no owner scope', async () => {
    const res = await POST(
      walletRequest({}, { ...AUTH_HEADERS, 'x-role': 'delegate', 'x-owner-scopes': '' }),
    );
    expect(res.status).toBe(403);
  });

  it('requires an Idempotency-Key header', async () => {
    const res = await POST(walletRequest({}, without('idempotency-key')));
    expect(res.status).toBe(400);
    expect(await errorCode(res)).toBe(OnboardingErrorCode.INVALID_REQUEST);
  });

  it('echoes the caller correlation id on errors', async () => {
    const res = await POST(
      walletRequest({}, { 'x-correlation-id': 'corr-123' }),
    );
    expect(res.headers.get('x-correlation-id')).toBe('corr-123');
    expect((await res.json()).error.correlationId).toBe('corr-123');
  });

  it('fails closed with 503 when provisioning is unavailable', async () => {
    const res = await POST(walletRequest({}));
    expect(res.status).toBe(503);
    expect(await errorCode(res)).toBe(OnboardingErrorCode.UPSTREAM_UNAVAILABLE);
  });

  it('rejects a label longer than 128 characters', async () => {
    const res = await POST(walletRequest({ label: 'x'.repeat(129) }));
    expect(res.status).toBe(400);
    expect(await errorCode(res)).toBe(OnboardingErrorCode.INVALID_REQUEST);
  });

  it('accepts a label at exactly 128 characters', async () => {
    const res = await POST(walletRequest({ label: 'x'.repeat(128) }));
    expect(await errorCode(res)).not.toBe(OnboardingErrorCode.INVALID_REQUEST);
  });
});

describe('POST /api/wallets network param', () => {
  it('defaults to testnet when network is omitted', async () => {
    const res = await POST(walletRequest({}));
    expect(await errorCode(res)).not.toBe(OnboardingErrorCode.INVALID_NETWORK);
  });

  it('accepts testnet explicitly', async () => {
    const res = await POST(walletRequest({ network: 'testnet' }));
    expect(res.status).toBe(503);
  });

  it('rejects unknown networks with a stable error code', async () => {
    for (const network of ['futurenet', 'MAINNET', '']) {
      const res = await POST(walletRequest({ network }));
      expect(res.status).toBe(400);
      expect(await errorCode(res)).toBe(OnboardingErrorCode.INVALID_NETWORK);
    }
  });

  it('rejects a non-string network as malformed', async () => {
    const res = await POST(walletRequest({ network: 1 }));
    expect(res.status).toBe(400);
    expect(await errorCode(res)).toBe(OnboardingErrorCode.INVALID_REQUEST);
  });

  it('blocks mainnet unless MUX_MAINNET_ENABLED=true', async () => {
    vi.stubEnv('MUX_MAINNET_ENABLED', '');
    const res = await POST(walletRequest({ network: 'mainnet' }));
    expect(res.status).toBe(403);
    expect(await errorCode(res)).toBe(OnboardingErrorCode.NETWORK_DISABLED);
  });

  it('allows mainnet when the flag is enabled', async () => {
    vi.stubEnv('MUX_MAINNET_ENABLED', 'true');
    const res = await POST(walletRequest({ network: 'mainnet' }));
    expect(res.status).toBe(503);
  });

  it('checks auth before validating the network', async () => {
    const res = await POST(
      walletRequest({ network: 'futurenet' }, { 'x-subject': 'user_owner', 'x-role': 'owner' }),
    );
    expect(res.status).toBe(401);
    expect(await errorCode(res)).toBe(OnboardingErrorCode.UNAUTHORIZED);
  });
});

describe('provisionFirstWallet', () => {
  it('is exported for direct testing', () => {
    expect(typeof provisionFirstWallet).toBe('function');
  });
});
