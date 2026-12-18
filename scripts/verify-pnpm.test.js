import { describe, it, expect } from 'vitest';
import { PnpmLockIntegrityVerifier, verifyPnpmLock } from './verify-pnpm.js';

describe('PnpmLockIntegrityVerifier', () => {
  describe('validateIntegrity', () => {
    it('holds the validateIntegrity(packages) signature', () => {
      const verifier = new PnpmLockIntegrityVerifier();
      expect(verifier.validateIntegrity.length).toBe(1);
      expect(verifier.validateIntegrity.name).toBe('validateIntegrity');
    });

    it('returns empty missing/mismatched arrays for empty input', () => {
      const verifier = new PnpmLockIntegrityVerifier();
      const result = verifier.validateIntegrity([]);
      expect(result).toEqual({ missing: [], mismatched: [] });
    });

    it('reports packages without integrity as missing', () => {
      const verifier = new PnpmLockIntegrityVerifier();
      const result = verifier.validateIntegrity([
        { name: 'unauthorized-pkg', version: '1.0.0', integrity: '' },
      ]);
      expect(result.missing).toEqual(['unauthorized-pkg@1.0.0']);
      expect(result.mismatched).toEqual([]);
    });
  });
});

describe('verifyPnpmLock', () => {
  it('holds the verifyPnpmLock(projectRoot) signature', () => {
    expect(verifyPnpmLock.length).toBe(1);
    expect(verifyPnpmLock.name).toBe('verifyPnpmLock');
  });

  it('returns the current guard error for empty or unauthorized input', () => {
    expect(() => verifyPnpmLock('')).toThrow();
    expect(() => verifyPnpmLock(undefined)).toThrow();
  });
});
