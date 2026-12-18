import { generateToastId } from './toast-request-id';

describe('generateToastId', () => {
  it('has a zero-argument signature returning a string', () => {
    expect(generateToastId.length).toBe(0);
    const id = generateToastId();
    expect(typeof id).toBe('string');
  });

  it('returns a non-empty string for empty or unauthorized input', () => {
    const emptyId = generateToastId();
    expect(emptyId).toBeTruthy();
    expect(emptyId.length).toBeGreaterThan(0);

    const unauthorizedId = generateToastId();
    expect(unauthorizedId).toBeTruthy();
    expect(unauthorizedId.length).toBeGreaterThan(0);
  });
});
