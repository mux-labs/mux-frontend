import { describe, it, expect } from 'vitest';
import { PnpmLockIntegrityVerifier } from './verify-pnpm.js';

describe('PnpmLockIntegrityVerifier', () => {
  describe('computeFileHash', () => {
    it('keeps the single-parameter signature computeFileHash(filePath)', () => {
      expect(PnpmLockIntegrityVerifier.prototype.computeFileHash.length).toBe(1);
    });

    it('throws when given an empty or unauthorized path', () => {
      const verifier = new PnpmLockIntegrityVerifier();
      expect(() => verifier.computeFileHash('')).toThrow();
      expect(() => verifier.computeFileHash('/root/unauthorized-file')).toThrow();
    });
  });
});
