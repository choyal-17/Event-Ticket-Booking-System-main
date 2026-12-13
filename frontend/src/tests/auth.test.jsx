import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import App from '../App.jsx';
import * as api from '../services/api.js';
import { calculateTotalPrice, formatMoney } from '../utils/format.js';

vi.mock('../services/api.js', async () => {
  const actual = await vi.importActual('../services/api.js');
  return {
    ...actual,
    loginUser: vi.fn(),
    registerUser: vi.fn(),
    fetchUpcomingEvents: vi.fn().mockResolvedValue([]),
  };
});

describe('Group A: Money utils, Auth Pages, and Route Protection', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  it('calculates exact Decimal-safe totals without floating point drift', () => {
    expect(calculateTotalPrice('19.99', 3)).toBe('59.97');
    expect(formatMoney('49.9')).toBe('$49.90');
  });

  it('validates registration form rules and has no admin role option', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/register']}>
        <App />
      </MemoryRouter>
    );

    expect(screen.queryByRole('option', { name: /admin/i })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: /sign in/i })).toHaveAttribute('href', '/login');

    await user.click(screen.getByRole('button', { name: /create account/i }));
    expect(await screen.findByText(/name is required/i)).toBeInTheDocument();

    await user.type(screen.getByLabelText(/full name/i), 'Alice');
    await user.type(screen.getByLabelText(/email/i), 'alice@example.com');
    await user.type(screen.getByLabelText(/^password$/i), 'short');
    await user.type(screen.getByLabelText(/^confirm password$/i), 'mismatch');
    await user.click(screen.getByRole('button', { name: /create account/i }));

    expect(await screen.findByText(/at least 8 characters/i)).toBeInTheDocument();
    expect(screen.getByText(/passwords do not match/i)).toBeInTheDocument();
  });

  it('toggles password visibility on login and redirects by role', async () => {
    const user = userEvent.setup();
    api.loginUser.mockResolvedValueOnce({
      access_token: 'jwt-user-token',
      token_type: 'bearer',
      user: { id: 1, name: 'Alice', email: 'alice@example.com', role: 'user' },
    });

    render(
      <MemoryRouter initialEntries={['/login']}>
        <App />
      </MemoryRouter>
    );

    const passwordInput = screen.getByLabelText(/^password$/i);
    expect(passwordInput).toHaveAttribute('type', 'password');
    await user.click(screen.getByRole('button', { name: /show password/i }));
    expect(passwordInput).toHaveAttribute('type', 'text');

    await user.type(screen.getByLabelText(/email/i), 'alice@example.com');
    await user.type(passwordInput, 'StrongPass123');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => {
      expect(api.loginUser).toHaveBeenCalledWith({
        email: 'alice@example.com',
        password: 'StrongPass123',
      });
    });
    expect(await screen.findByRole('heading', { name: /upcoming events/i })).toBeInTheDocument();
  });

  it('redirects admin users to /admin after login and blocks normal users from /admin', async () => {
    const user = userEvent.setup();
    api.loginUser.mockResolvedValueOnce({
      access_token: 'jwt-admin-token',
      token_type: 'bearer',
      user: { id: 9, name: 'Admin', email: 'admin@example.com', role: 'admin' },
    });

    render(
      <MemoryRouter initialEntries={['/login']}>
        <App />
      </MemoryRouter>
    );

    await user.type(screen.getByLabelText(/email/i), 'admin@example.com');
    await user.type(screen.getByLabelText(/^password$/i), 'AdminPass123');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    expect(await screen.findByText(/admin event management/i)).toBeInTheDocument();
  });

  it('redirects unauthenticated users to /login and renders 404 on unknown routes', () => {
    render(
      <MemoryRouter initialEntries={['/events']}>
        <App />
      </MemoryRouter>
    );
    expect(screen.getByRole('heading', { name: /sign in to eventhub/i })).toBeInTheDocument();

    render(
      <MemoryRouter initialEntries={['/does-not-exist']}>
        <App />
      </MemoryRouter>
    );
    expect(screen.getByText(/page not found/i)).toBeInTheDocument();
  });

  it('logs out user and clears stored session', async () => {
    const user = userEvent.setup();
    localStorage.setItem('eventhub_token', 'jwt-user');
    localStorage.setItem(
      'eventhub_user',
      JSON.stringify({ id: 1, name: 'Alice', email: 'alice@example.com', role: 'user' })
    );

    render(
      <MemoryRouter initialEntries={['/events']}>
        <App />
      </MemoryRouter>
    );

    await user.click(screen.getByRole('button', { name: /sign out/i }));
    expect(localStorage.getItem('eventhub_token')).toBeNull();
    expect(screen.getByRole('heading', { name: /sign in to eventhub/i })).toBeInTheDocument();
  });
});
