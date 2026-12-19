import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { PnpmLockIntegrityVerifier, verifyPnpmLock } from './verify-pnpm.js';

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

  describe('verifyPackageIntegrity', () => {
    it('accepts a single pkg argument', () => {
      expect(PnpmLockIntegrityVerifier.prototype.verifyPackageIntegrity.length).toBe(1);
    });

    it('returns false for an empty or unauthorized input', () => {
      const verifier = new PnpmLockIntegrityVerifier('/nonexistent-project-root');
      expect(verifier.verifyPackageIntegrity({})).toBe(false);
      expect(verifier.verifyPackageIntegrity({ name: 'unauthorized-pkg' })).toBe(false);
    });
  });

  let tmpDir;

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'verify-pnpm-'));
  });

  afterEach(() => {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  describe('readPackageJson', () => {
    it('is declared with no parameters', () => {
      expect(PnpmLockIntegrityVerifier.prototype.readPackageJson.length).toBe(0);
    });

    it('returns null when package.json is missing', () => {
      const verifier = new PnpmLockIntegrityVerifier(tmpDir);
      expect(verifier.readPackageJson()).toBeNull();
    });

    it('returns null when package.json is unreadable', () => {
      const verifier = new PnpmLockIntegrityVerifier(tmpDir);
      fs.writeFileSync(path.join(tmpDir, 'package.json'), '{ not valid json');
      expect(verifier.readPackageJson()).toBeNull();
    });

    it('returns parsed package.json when readable', () => {
      const verifier = new PnpmLockIntegrityVerifier(tmpDir);
      fs.writeFileSync(
        path.join(tmpDir, 'package.json'),
        JSON.stringify({ name: 'demo', dependencies: { foo: '1.0.0' } })
      );
      expect(verifier.readPackageJson()).toEqual({
        name: 'demo',
        dependencies: { foo: '1.0.0' },
      });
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
