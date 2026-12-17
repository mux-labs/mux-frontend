import { describe, expect, it } from 'vitest';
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

describe('normalizeConnectSrcOrigin', () => {
	it('accepts a single string argument and returns string | null', () => {
		const normalize: (raw: string) => string | null = normalizeConnectSrcOrigin;

		expect(normalize.length).toBe(1);
		expect(typeof normalize).toBe('function');
	});

	it('returns null for empty input', () => {
		expect(normalizeConnectSrcOrigin('')).toBeNull();
	});

	it('returns null for unauthorized input', () => {
		expect(normalizeConnectSrcOrigin('https://unauthorized.example.com')).toBeNull();
	});
});

describe('resolveConnectSrcOrigins', () => {
	it('holds the zero-argument signature returning string[]', () => {
		const resolve: () => string[] = resolveConnectSrcOrigins;

		expect(resolve.length).toBe(0);
		expect(typeof resolve).toBe('function');
	});

	it('returns the current value for empty or unauthorized input', () => {
		const origins = resolveConnectSrcOrigins();

		expect(Array.isArray(origins)).toBe(true);
		expect(origins).toEqual(["'self'"]);
	});
});

describe('next.config headers', () => {
	it('holds the zero-argument async headers() signature', () => {
		const headers = nextConfig.headers;

		expect(typeof headers).toBe('function');
		expect(headers?.length).toBe(0);
	});

	it('returns the current headers value for empty or unauthorized input', async () => {
		const result = await nextConfig.headers?.();

		expect(Array.isArray(result)).toBe(true);
		expect(result).toEqual([
			{
				source: '/(.*)',
				headers: [
					{
						key: 'Content-Security-Policy',
						value: expect.stringContaining("connect-src 'self'"),
					},
				],
			},
		]);
	});
});
