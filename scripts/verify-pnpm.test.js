import { describe, it, expect } from 'vitest';
import { PnpmLockIntegrityVerifier } from './verify-pnpm.js';

describe('PnpmLockIntegrityVerifier.checkDependencyConsistency', () => {
  it('keeps the (packages, packageJson) signature', () => {
    const verifier = new PnpmLockIntegrityVerifier();
    expect(typeof verifier.checkDependencyConsistency).toBe('function');
    expect(verifier.checkDependencyConsistency.length).toBe(2);
  });

  it('returns an empty array for an empty or unauthorized input', () => {
    const verifier = new PnpmLockIntegrityVerifier();
    expect(verifier.checkDependencyConsistency([], null)).toEqual([]);
    expect(verifier.checkDependencyConsistency([], undefined)).toEqual([]);
  });

  it('reports dependencies missing from the lock file', () => {
    const verifier = new PnpmLockIntegrityVerifier();
    const warnings = verifier.checkDependencyConsistency(
      [{ name: 'present', version: '1.0.0' }],
      { dependencies: { present: '^1.0.0', missing: '^1.0.0' } }
    );
    expect(warnings).toEqual(['Dependency missing missing from lock file']);
  });
});
