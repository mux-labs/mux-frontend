import { describe, expect, it } from 'vitest';
import { validateAmount } from './limits-validation';

describe('validateAmount', () => {
  it('accepts string | undefined as its call shape', () => {
    // Signature guard: validateAmount(raw: string | undefined): LimitsErrorCode | number
    const fromUndefined: ReturnType<typeof validateAmount> = validateAmount(undefined);
    const fromString: ReturnType<typeof validateAmount> = validateAmount('100');

    expect(fromUndefined).toBeDefined();
    expect(fromString).toBeDefined();
  });

  it('returns the current guard result for empty input', () => {
    expect(validateAmount(undefined)).toBe('AMOUNT_REQUIRED');
    expect(validateAmount('')).toBe('AMOUNT_REQUIRED');
  });

  it('returns the current guard result for unauthorized input', () => {
    expect(validateAmount('100')).toBe(100);
  });
});
