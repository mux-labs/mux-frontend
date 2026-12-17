import { describe, expect, it } from 'vitest';
import { validateAmount, validateLimits } from './limits-validation';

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

describe('validateLimits', () => {
  it('accepts a single Record<string, unknown> input as its call shape', () => {
    // Signature guard: validateLimits(input: Record<string, unknown>): LimitsErrorCode | ...
    const input: Record<string, unknown> = {};
    const result: ReturnType<typeof validateLimits> = validateLimits(input);

    expect(result).toBeDefined();
  });

  it('returns the current guard result for empty input', () => {
    expect(validateLimits({})).toBe('LIMITS_REQUIRED');
  });

  it('returns the current guard result for unauthorized input', () => {
    expect(validateLimits({ authorized: false })).toBe('UNAUTHORIZED');
  });
});
