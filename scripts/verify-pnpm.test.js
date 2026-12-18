import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { PnpmLockIntegrityVerifier } from './verify-pnpm.js';

describe('PnpmLockIntegrityVerifier', () => {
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
