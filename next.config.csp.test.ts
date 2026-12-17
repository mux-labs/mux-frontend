import {
  DEFAULT_CONNECT_SRC_ORIGINS,
  resolveConnectSrcOrigins,
} from './next.config.csp';

describe('resolveConnectSrcOrigins', () => {
  it('accepts an optional NodeJS.ProcessEnv and returns string[]', () => {
    const env: NodeJS.ProcessEnv = {};
    const result: string[] = resolveConnectSrcOrigins(env);
    expect(Array.isArray(result)).toBe(true);
    expect(result.every((origin) => typeof origin === 'string')).toBe(true);
  });

  it('defaults to process.env when called without arguments', () => {
    const result: string[] = resolveConnectSrcOrigins();
    expect(Array.isArray(result)).toBe(true);
    expect(result[0]).toBe("'self'");
  });

  it('fails closed for empty input by returning only self and defaults', () => {
    const result = resolveConnectSrcOrigins({});
    expect(result).toEqual(["'self'", ...DEFAULT_CONNECT_SRC_ORIGINS]);
  });

  it('drops unauthorized or broad-scheme origins from the allowlist', () => {
    const result = resolveConnectSrcOrigins({
      NEXT_PUBLIC_API_URL: 'http://insecure.example.com',
      NEXT_PUBLIC_CONNECT_SRC_ALLOWLIST: '* , https: , https://allowed.example.com',
    });
    expect(result).toEqual([
      "'self'",
      ...DEFAULT_CONNECT_SRC_ORIGINS,
      'https://allowed.example.com',
    ]);
  });
});
