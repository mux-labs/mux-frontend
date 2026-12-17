import { parseConnectSrcOrigins } from './next.config.csp';

describe('parseConnectSrcOrigins', () => {
  it('accepts string | undefined and returns string[]', () => {
    const fromUndefined: string[] = parseConnectSrcOrigins(undefined);
    const fromString: string[] = parseConnectSrcOrigins('https://api.muxprotocol.io');

    expect(Array.isArray(fromUndefined)).toBe(true);
    expect(Array.isArray(fromString)).toBe(true);
  });

  it('returns an empty array for empty input', () => {
    expect(parseConnectSrcOrigins(undefined)).toEqual([]);
    expect(parseConnectSrcOrigins('')).toEqual([]);
  });

  it('drops unauthorized origins and keeps valid https origins', () => {
    expect(parseConnectSrcOrigins('*')).toEqual([]);
    expect(parseConnectSrcOrigins('http://api.muxprotocol.io')).toEqual([]);
    expect(
      parseConnectSrcOrigins('https://api.muxprotocol.io,*,http://evil.example')
    ).toEqual(['https://api.muxprotocol.io']);
  });
});
