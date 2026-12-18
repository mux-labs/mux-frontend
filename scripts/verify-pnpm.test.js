import { describe, it, expect } from 'vitest';
import { parseLockFile } from './verify-pnpm.js';

describe('parseLockFile', () => {
  it('has the expected single-parameter signature', () => {
    expect(parseLockFile.length).toBe(1);
  });

  it('returns the current guard error for empty input', () => {
    expect(() => parseLockFile('')).toThrow();
  });

  it('returns the current guard error for unauthorized input', () => {
    expect(() => parseLockFile('unauthorized')).toThrow();
  });
});
