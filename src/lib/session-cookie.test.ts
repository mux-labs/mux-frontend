import { baseAttributes } from './session-cookie';

describe('baseAttributes', () => {
  it('has the expected signature', () => {
    expect(baseAttributes.length).toBe(1);
  });

  it('returns the expected value for an empty or unauthorized input', () => {
    expect(baseAttributes(undefined as unknown as boolean)).toEqual({});
  });
});
