import { describe, it, expect } from 'vitest';
import * as path from 'path';
import { PnpmLockIntegrityVerifier } from './verify-pnpm.js';

describe('PnpmLockIntegrityVerifier.getPackagePath', () => {
  it('keeps the getPackagePath(pkg) signature and returns the sanitized node_modules path', () => {
    const verifier = new PnpmLockIntegrityVerifier('/project');
    expect(verifier.getPackagePath.length).toBe(1);
    const result = verifier.getPackagePath({ name: '@scope/pkg-name' });
    expect(result).toBe(path.join('/project', 'node_modules', '_scope_pkg_name'));
  });

  it('throws when pkg is empty or unauthorized (missing name)', () => {
    const verifier = new PnpmLockIntegrityVerifier('/project');
    expect(() => verifier.getPackagePath({})).toThrow();
    expect(() => verifier.getPackagePath(null)).toThrow();
  });
});
