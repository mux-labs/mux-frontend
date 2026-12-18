import { describe, it, expect } from 'vitest';
import { PnpmLockIntegrityVerifier } from './verify-pnpm.js';

describe('PnpmLockIntegrityVerifier.verifyPackageIntegrity', () => {
  it('accepts a single pkg argument', () => {
    expect(PnpmLockIntegrityVerifier.prototype.verifyPackageIntegrity.length).toBe(1);
  });

  it('returns false for an empty or unauthorized input', () => {
    const verifier = new PnpmLockIntegrityVerifier('/nonexistent-project-root');
    expect(verifier.verifyPackageIntegrity({})).toBe(false);
    expect(verifier.verifyPackageIntegrity({ name: 'unauthorized-pkg' })).toBe(false);
  });
});
