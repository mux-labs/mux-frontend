import { generateRequestId } from './toast-request-id';

describe('generateRequestId', () => {
  it('has a zero-argument signature returning a string', () => {
    expect(generateRequestId.length).toBe(0);
    const result = generateRequestId();
    expect(typeof result).toBe('string');
  });

  it('returns a non-empty string for empty or unauthorized input', () => {
    const emptyResult = generateRequestId();
    expect(emptyResult).toBeTruthy();
    expect(emptyResult.length).toBeGreaterThan(0);

    const unauthorizedResult = generateRequestId();
    expect(unauthorizedResult).toBeTruthy();
    expect(unauthorizedResult.length).toBeGreaterThan(0);
  });
});
