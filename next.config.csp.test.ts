import { describe, expect, it } from 'vitest';
import { buildConnectSrcDirective } from './next.config.csp';
import {
	default as nextConfig,
	normalizeConnectSrcOrigin,
	resolveConnectSrcOrigins,
} from './next.config';

describe('buildConnectSrcDirective', () => {
	it('holds the zero-argument signature returning string', () => {
		const build: () => string = buildConnectSrcDirective;

		expect(build.length).toBe(0);
		expect(typeof build).toBe('function');
	});

	it('returns the current value for empty or unauthorized input', () => {
		const directive = buildConnectSrcDirective();

		expect(typeof directive).toBe('string');
		expect(directive).toBe("connect-src 'self'");
	});

	it('returns the joined connect-src directive string', () => {
		const directive = buildConnectSrcDirective([
			"'self'",
			'https://api.example.com',
			'https://rpc.example.com',
		]);

		expect(directive).toBe(
			"connect-src 'self' https://api.example.com https://rpc.example.com",
		);
	});

	it('prefixes the directive with connect-src and joins sources with spaces', () => {
		const directive = buildConnectSrcDirective(["'self'", 'https://a.test']);

		expect(directive.startsWith('connect-src ')).toBe(true);
		expect(directive).toBe("connect-src 'self' https://a.test");
		expect(directive).not.toContain(',');
	});

	it('fails when the function stops producing the joined directive', () => {
		const directive = buildConnectSrcDirective(["'self'", 'https://a.test']);

		// Regression guard: the emitted value must be the full directive string,
		// not the intermediate array or a bare source list.
		expect(directive).not.toEqual(["'self'", 'https://a.test']);
		expect(directive).not.toBe("'self' https://a.test");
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
