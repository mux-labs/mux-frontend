import { describe, it, expect } from 'vitest';
import { PnpmLockIntegrityVerifier } from './verify-pnpm.js';

describe('PnpmLockIntegrityVerifier', () => {
  describe('findUnusedPackages', () => {
    it('holds the (packages, packageJson) signature and returns [] for unauthorized input', () => {
      const verifier = new PnpmLockIntegrityVerifier();
      expect(verifier.findUnusedPackages.length).toBe(2);
      expect(verifier.findUnusedPackages([], null)).toEqual([]);
      expect(verifier.findUnusedPackages([{ name: 'left-pad', version: '1.0.0' }], null)).toEqual([]);
    });

    it('reports packages not referenced by package.json', () => {
      const verifier = new PnpmLockIntegrityVerifier();
      const packages = [
        { name: 'used-pkg', version: '1.0.0' },
        { name: 'unused-pkg', version: '1.0.0' },
        { name: '@types/node', version: '20.0.0' },
      ];
      const packageJson = { dependencies: { 'used-pkg': '^1.0.0' } };
      expect(verifier.findUnusedPackages(packages, packageJson)).toEqual([
        'Potentially unused package: unused-pkg',
      ]);
    });
  });
});
