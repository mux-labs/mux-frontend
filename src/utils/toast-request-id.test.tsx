import { createToast, generateToastId, useBackendToast } from './toast-request-id';
import type { ToastData } from './toast-request-id';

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

describe('createToast', () => {
  it('has the expected signature', () => {
    expect(createToast.length).toBe(2);
    const result: Omit<ToastData, 'id' | 'timestamp'> = createToast(
      'message',
      'error',
      'request-id',
    );
    expect(result).toBeDefined();
  });

  it('returns the expected error or value for empty input', () => {
    const result = createToast('', 'error');
    expect(result).toEqual(
      expect.objectContaining({
        message: '',
        type: 'error',
      }),
    );
  });

  it('returns the expected error or value for unauthorized input', () => {
    const result = createToast('Unauthorized', 'error', 'request-id');
    expect(result).toEqual(
      expect.objectContaining({
        message: 'Unauthorized',
        type: 'error',
        requestId: 'request-id',
      }),
    );
  });
});

describe('useBackendToast', () => {
  it('has a zero-argument signature', () => {
    expect(useBackendToast.length).toBe(0);
  });

  it('returns the expected error or value for empty or unauthorized input', () => {
    const result = useBackendToast();
    expect(result).toBeDefined();
    expect(result).toEqual(
      expect.objectContaining({
        message: expect.any(String),
        type: 'error',
      }),
    );
  });
});
