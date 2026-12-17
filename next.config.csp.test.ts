import {
  buildConnectSrcDirective,
  DEFAULT_CONNECT_SRC_ORIGINS,
  normalizeConnectSrcOrigin,
  parseConnectSrcOrigins,
  resolveConnectSrcOrigins,
} from './next.config.csp';

describe('normalizeConnectSrcOrigin', () => {
  it('accepts concrete https origins', () => {
    expect(normalizeConnectSrcOrigin('https://api.muxprotocol.io')).toBe('https://api.muxprotocol.io');
  });

  it('rejects empty, wildcard, broad scheme, and non-https entries', () => {
    expect(normalizeConnectSrcOrigin(undefined)).toBeNull();
    expect(normalizeConnectSrcOrigin('')).toBeNull();
    expect(normalizeConnectSrcOrigin('   ')).toBeNull();
    expect(normalizeConnectSrcOrigin('*')).toBeNull();
    expect(normalizeConnectSrcOrigin('https:')).toBeNull();
    expect(normalizeConnectSrcOrigin('http://api.muxprotocol.io')).toBeNull();
    expect(normalizeConnectSrcOrigin('not-a-url')).toBeNull();
  });
});

describe('parseConnectSrcOrigins', () => {
  it('returns an empty list for unset input', () => {
    expect(parseConnectSrcOrigins(undefined)).toEqual([]);
  });

  it('drops invalid entries and keeps valid https origins', () => {
    expect(
      parseConnectSrcOrigins('https://api.muxprotocol.io, *, http://insecure.example, https://horizon.stellar.org')
    ).toEqual(['https://api.muxprotocol.io', 'https://horizon.stellar.org']);
  });
});

describe('resolveConnectSrcOrigins', () => {
  it('fails closed to self plus defaults when env is empty', () => {
    expect(resolveConnectSrcOrigins({})).toEqual(["'self'", ...DEFAULT_CONNECT_SRC_ORIGINS]);
  });

  it('adds valid configured origins without duplicates', () => {
    const result = resolveConnectSrcOrigins({
      NEXT_PUBLIC_API_URL: 'https://api.muxprotocol.io',
      NEXT_PUBLIC_CONNECT_SRC_ALLOWLIST: 'https://extra.example, *',
    });
    expect(result).toContain('https://extra.example');
    expect(result.filter((o) => o === 'https://api.muxprotocol.io')).toHaveLength(1);
    expect(result).not.toContain('*');
  });
});

describe('buildConnectSrcDirective', () => {
  it('accepts an env object and emits the connect-src directive', () => {
    const directive = buildConnectSrcDirective({});
    expect(directive).toBe(`connect-src 'self' ${DEFAULT_CONNECT_SRC_ORIGINS.join(' ')}`);
  });

  it('defaults to process.env when called with no arguments', () => {
    const original = process.env.NEXT_PUBLIC_CONNECT_SRC_ALLOWLIST;
    process.env.NEXT_PUBLIC_CONNECT_SRC_ALLOWLIST = 'https://default-env.example';
    try {
      expect(buildConnectSrcDirective()).toContain('https://default-env.example');
    } finally {
      if (original === undefined) {
        delete process.env.NEXT_PUBLIC_CONNECT_SRC_ALLOWLIST;
      } else {
        process.env.NEXT_PUBLIC_CONNECT_SRC_ALLOWLIST = original;
      }
    }
  });

  it('drops unauthorized entries from the emitted directive', () => {
    const directive = buildConnectSrcDirective({
      NEXT_PUBLIC_CONNECT_SRC_ALLOWLIST: '*, http://insecure.example',
    });
    expect(directive).toBe(`connect-src 'self' ${DEFAULT_CONNECT_SRC_ORIGINS.join(' ')}`);
    expect(directive).not.toContain('*');
    expect(directive).not.toContain('http://insecure.example');
  });
});
