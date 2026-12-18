import { describe, it, expect } from 'vitest';
import { PnpmLockIntegrityVerifier } from './verify-pnpm.js';

describe('PnpmLockIntegrityVerifier.splitNameVersion', () => {
  const verifier = new PnpmLockIntegrityVerifier();

  it('keeps the splitNameVersion(key) call shape and returns the current value for empty input', () => {
    expect(verifier.splitNameVersion.length).toBe(1);
    expect(verifier.splitNameVersion('')).toEqual({ name: '', version: '' });
  });

  it('returns the current value for an unauthorized input', () => {
    expect(verifier.splitNameVersion('unauthorized')).toEqual({
      name: 'unauthorized',
      version: '',
    });
  });
});
