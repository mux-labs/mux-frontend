import { describe, expect, it } from 'vitest';
import {
  DEFAULT_CONNECT_SRC_ORIGINS,
  BROAD_SCHEME_SOURCES,
  normalizeConnectSrcOrigin,
  parseConnectSrcOrigins,
  resolveConnectSrcOrigins,
  buildConnectSrcDirective,
  getConnectSrcAllowlist,
  buildCSPHeader,
  getNextConfigCSP,
  validateHeaders,
} from './next.config.csp';

describe('next.config.csp', () => {
  describe('normalizeConnectSrcOrigin', () => {
    it('accepts a concrete https origin', () => {
      expect(normalizeConnectSrcOrigin('https://api.muxprotocol.io')).toBe(
        'https://api.muxprotocol.io',
      );
    });

    it('rejects empty, wildcard, broad scheme, and malformed entries', () => {
      expect(normalizeConnectSrcOrigin(undefined)).toBeNull();
      expect(normalizeConnectSrcOrigin('')).toBeNull();
      expect(normalizeConnectSrcOrigin('   ')).toBeNull();
      expect(normalizeConnectSrcOrigin('*')).toBeNull();
      expect(normalizeConnectSrcOrigin('https:')).toBeNull();
      expect(normalizeConnectSrcOrigin('http://api.muxprotocol.io')).toBeNull();
      expect(normalizeConnectSrcOrigin('not a url')).toBeNull();
    });
  });

  describe('parseConnectSrcOrigins', () => {
    it('returns an empty list for unset input', () => {
      expect(parseConnectSrcOrigins(undefined)).toEqual([]);
      expect(parseConnectSrcOrigins('')).toEqual([]);
    });

    it('drops invalid entries and keeps valid origins', () => {
      expect(
        parseConnectSrcOrigins('https://api.muxprotocol.io, *, https:, http://bad.example'),
      ).toEqual(['https://api.muxprotocol.io']);
    });
  });

  describe('resolveConnectSrcOrigins', () => {
    it('includes self and the explicit defaults when env is empty', () => {
      const origins = resolveConnectSrcOrigins({});
      expect(origins[0]).toBe("'self'");
      for (const origin of DEFAULT_CONNECT_SRC_ORIGINS) {
        expect(origins).toContain(origin);
      }
    });

    it('never emits a broad scheme source', () => {
      const origins = resolveConnectSrcOrigins({
        NEXT_PUBLIC_API_URL: '*',
        NEXT_PUBLIC_CONNECT_SRC_ALLOWLIST: 'https:, data:, blob:',
      });
      for (const broad of BROAD_SCHEME_SOURCES) {
        expect(origins).not.toContain(broad);
      }
    });
  });

  describe('buildConnectSrcDirective', () => {
    it('joins the resolved origins into a connect-src directive', () => {
      const directive = buildConnectSrcDirective({});
      expect(directive.startsWith("connect-src 'self'")).toBe(true);
    });
  });

  describe('getConnectSrcAllowlist', () => {
    it('matches resolveConnectSrcOrigins', () => {
      const env = { NEXT_PUBLIC_API_URL: 'https://api.muxprotocol.io' };
      expect(getConnectSrcAllowlist(env)).toEqual(resolveConnectSrcOrigins(env));
    });
  });

  describe('buildCSPHeader', () => {
    it('serializes directives with sources', () => {
      expect(buildCSPHeader({ 'default-src': ["'self'"], 'frame-src': ["'none'"] })).toBe(
        "default-src 'self'; frame-src 'none'",
      );
    });

    it('emits bare directives when sources are empty', () => {
      expect(buildCSPHeader({ 'upgrade-insecure-requests': [] })).toBe(
        'upgrade-insecure-requests',
      );
    });
  });

  describe('getNextConfigCSP', () => {
    it('is callable with no arguments and returns a Record<string, string[]>', () => {
      const csp = getNextConfigCSP();
      expect(typeof csp).toBe('object');
      expect(csp).not.toBeNull();
      for (const value of Object.values(csp)) {
        expect(Array.isArray(value)).toBe(true);
        for (const source of value) {
          expect(typeof source).toBe('string');
        }
      }
    });

    it('returns the expected default directives', () => {
      const csp = getNextConfigCSP();
      expect(csp['default-src']).toEqual(["'self'"]);
      expect(csp['frame-src']).toEqual(["'none'"]);
      expect(csp['object-src']).toEqual(["'none'"]);
      expect(csp['frame-ancestors']).toEqual(["'none'"]);
      expect(csp['report-uri']).toEqual(['/api/csp-report']);
    });

    it('fails closed for connect-src when env is empty or unauthorized', () => {
      const csp = getNextConfigCSP();
      expect(csp['connect-src']).toEqual(resolveConnectSrcOrigins());
      expect(csp['connect-src']).toContain("'self'");
      for (const broad of BROAD_SCHEME_SOURCES) {
        expect(csp['connect-src']).not.toContain(broad);
      }
    });
  });

  describe('validateHeaders', () => {
    it('accepts a Record<string, string[]> call shape', () => {
      const headers: Record<string, string[]> = {
        'x-content-type-options': ['nosniff'],
        'x-frame-options': ['DENY'],
        'strict-transport-security': ['max-age=63072000'],
      };
      expect(validateHeaders(headers)).toEqual({ valid: true, missing: [] });
    });

    it('reports missing required headers for empty input', () => {
      expect(validateHeaders({})).toEqual({
        valid: false,
        missing: ['x-content-type-options', 'x-frame-options', 'strict-transport-security'],
      });
    });

    it('reports missing required headers for unauthorized input', () => {
      expect(
        validateHeaders({
          'x-content-type-options': ['nosniff'],
          'x-frame-options': ['SAMEORIGIN'],
        }),
      ).toEqual({
        valid: false,
        missing: ['strict-transport-security'],
      });
    });

    it('is valid when all required headers are present', () => {
      expect(
        validateHeaders({
          'x-content-type-options': ['nosniff'],
          'x-frame-options': ['DENY'],
          'strict-transport-security': ['max-age=63072000'],
        }),
      ).toEqual({ valid: true, missing: [] });
    });
  });
});
