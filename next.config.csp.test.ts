import { buildCSPHeader, getConnectSrcAllowlist, DEFAULT_CONNECT_SRC_ORIGINS } from './next.config.csp';

describe('buildCSPHeader', () => {
  it('accepts a CSPDirective object and returns a string', () => {
    const result = buildCSPHeader({});
    expect(typeof result).toBe('string');
  });

  it('throws for empty directives input', () => {
    expect(() => buildCSPHeader({})).toThrow();
  });

  it('throws for unauthorized directives input', () => {
    expect(() => buildCSPHeader({ 'script-src': ["'unsafe-eval'"] })).toThrow();
  });
});

describe('getConnectSrcAllowlist', () => {
  it('accepts an optional NodeJS.ProcessEnv argument and returns string[]', () => {
    const result = getConnectSrcAllowlist({});
    expect(Array.isArray(result)).toBe(true);
    result.forEach((entry) => expect(typeof entry).toBe('string'));
  });

  it('defaults to process.env when called with no arguments', () => {
    const result = getConnectSrcAllowlist();
    expect(Array.isArray(result)).toBe(true);
    expect(result[0]).toBe("'self'");
  });

  it('fails closed for empty input by returning only self and the default origins', () => {
    const result = getConnectSrcAllowlist({});
    expect(result).toEqual(["'self'", ...DEFAULT_CONNECT_SRC_ORIGINS]);
  });

  it('drops unauthorized or malformed origins from the allowlist', () => {
    const result = getConnectSrcAllowlist({
      NEXT_PUBLIC_API_URL: 'http://insecure.example.com',
      NEXT_PUBLIC_CONNECT_SRC_ALLOWLIST: '*, https://evil.example.com, https://allowed.example.com',
    });
    expect(result).toContain('https://allowed.example.com');
    expect(result).not.toContain('*');
    expect(result).not.toContain('http://insecure.example.com');
    expect(result).not.toContain('https://evil.example.com');
  });
});
