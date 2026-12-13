import { screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

describe('Application entry point (main.jsx)', () => {
  beforeEach(() => {
    document.body.innerHTML = '<div id="root"></div>';
    localStorage.clear();
    vi.resetModules();
  });

  it('mounts App inside a Router context and renders the login page', async () => {
    await import('../main.jsx');

    expect(
      await screen.findByRole('heading', { name: /sign in to eventhub/i })
    ).toBeInTheDocument();
  });
});
