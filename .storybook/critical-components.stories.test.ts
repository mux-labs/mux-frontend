import { CriticalComponentDisplay } from './critical-components.stories';

describe('CriticalComponentDisplay', () => {
  it('keeps the CriticalComponentProps signature', () => {
    expect(CriticalComponentDisplay.length).toBe(1);
    expect(CriticalComponentDisplay.name).toBe('CriticalComponentDisplay');
  });

  it('returns the guard error for empty input', () => {
    expect(() => CriticalComponentDisplay({} as never)).toThrow();
  });

  it('returns the guard error for unauthorized input', () => {
    expect(() =>
      CriticalComponentDisplay({ authorized: false } as never),
    ).toThrow();
  });
});
