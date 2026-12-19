import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import KeyboardShortcutsHelp from './KeyboardShortcutsHelp';

describe('KeyboardShortcutsHelp', () => {
  it('is hidden by default', () => {
    render(<KeyboardShortcutsHelp />);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('opens the dialog when pressing ?', () => {
    render(<KeyboardShortcutsHelp />);
    fireEvent.keyDown(window, { key: '?' });
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('closes the dialog when pressing Escape', () => {
    render(<KeyboardShortcutsHelp />);
    fireEvent.keyDown(window, { key: '?' });
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('does not trigger the shortcut when typing in an input', () => {
    render(
      <div>
        <input aria-label="test input" />
        <KeyboardShortcutsHelp />
      </div>
    );
    const input = screen.getByLabelText('test input');
    input.focus();
    fireEvent.keyDown(input, { key: '?' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('closes the dialog when clicking the Close button', () => {
    render(<KeyboardShortcutsHelp />);
    fireEvent.keyDown(window, { key: '?' });
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /close/i }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
