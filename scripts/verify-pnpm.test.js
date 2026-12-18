import { describe, it, expect } from 'vitest';
import * as fs from 'fs';
import * as path from 'path';
import { PnpmLockIntegrityVerifier } from './verify-pnpm.js';

describe('PnpmLockIntegrityVerifier', () => {
  it('parses packages from a pnpm-lock.yaml packages section', () => {
    const verifier = new PnpmLockIntegrityVerifier();
    const content = [
      'lockfileVersion: 9.0',
      'packages:',
      "  '@scope/pkg@1.2.3':",
      '    resolution: {integrity: sha512-abc123}',
      '  plain@4.5.6:',
      '    resolution:',
      '      integrity: sha512-def456',
      'snapshots:',
      '  foo@1.0.0: {}',
    ].join('\n');

    const packages = verifier.parseLockFile(content);
    expect(packages).toHaveLength(2);
    expect(packages[0]).toMatchObject({
      name: '@scope/pkg',
      version: '1.2.3',
      integrity: 'sha512-abc123',
    });
    expect(packages[1]).toMatchObject({
      name: 'plain',
      version: '4.5.6',
      integrity: 'sha512-def456',
    });
  });

  it('splits scoped and unscoped package keys', () => {
    const verifier = new PnpmLockIntegrityVerifier();
    expect(verifier.splitNameVersion('@scope/pkg@1.2.3')).toEqual({
      name: '@scope/pkg',
      version: '1.2.3',
    });
    expect(verifier.splitNameVersion('plain@4.5.6')).toEqual({
      name: 'plain',
      version: '4.5.6',
    });
  });

  it('reports missing integrity hashes as invalid', () => {
    const verifier = new PnpmLockIntegrityVerifier();
    const issues = verifier.validateIntegrity([
      { name: 'pkg', version: '1.0.0', integrity: '' },
    ]);
    expect(issues.missing).toEqual(['pkg@1.0.0']);
    expect(issues.mismatched).toEqual([]);
  });

  it('extracts sha512 integrity hashes', () => {
    const verifier = new PnpmLockIntegrityVerifier();
    expect(verifier.extractIntegrityHash('sha512-abc123==')).toBe('abc123==');
    expect(verifier.extractIntegrityHash('sha1-xyz')).toBeNull();
  });

  it('holds the generateReport signature and guard behavior', () => {
    const verifier = new PnpmLockIntegrityVerifier();

    // Signature: generateReport must be declared with a single `result` param.
    expect(verifier.generateReport.length).toBe(1);
    const source = fs.readFileSync(
      path.join(process.cwd(), 'scripts', 'verify-pnpm.js'),
      'utf-8'
    );
    expect(source).toMatch(/generateReport\s*\(\s*result\s*\)/);

    // Guard: empty/unauthorized input must not produce a report.
    expect(() => verifier.generateReport({})).toThrow();
    expect(() => verifier.generateReport(null)).toThrow();
  });
});
