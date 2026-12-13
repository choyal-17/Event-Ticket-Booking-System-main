import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import App from '../App.jsx';
import * as api from '../services/api.js';

vi.mock('../services/api.js', async () => {
  const actual = await vi.importActual('../services/api.js');
  return {
    ...actual,
    fetchUpcomingEvents: vi.fn(),
    createEvent: vi.fn(),
    updateEvent: vi.fn(),
    deleteEvent: vi.fn(),
    addEventSeats: vi.fn(),
  };
});

const FUTURE_ISO = new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString();

const ADMIN_EVENTS = [
  {
    id: 1,
    event_code: 'ADM-101',
    name: 'Cloud Expo',
    venue: 'Hall A',
    category: 'Technology',
    date_time: FUTURE_ISO,
    ticket_price: '75.00',
    available_seats: 50,
  },
];

function seedUser(role = 'admin') {
  localStorage.setItem('eventhub_token', `jwt-${role}`);
  localStorage.setItem(
    'eventhub_user',
    JSON.stringify({ id: 1, name: role.toUpperCase(), email: `${role}@example.com`, role })
  );
}

describe('Group C: Admin Dashboard Event Management', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  it('blocks normal users from accessing the admin dashboard', () => {
    seedUser('user');
    render(
      <MemoryRouter initialEntries={['/admin']}>
        <App />
      </MemoryRouter>
    );
    expect(screen.getByText(/unauthorized access/i)).toBeInTheDocument();
  });

  it('renders admin event table and validates create event form', async () => {
    const user = userEvent.setup();
    seedUser('admin');
    api.fetchUpcomingEvents
      .mockResolvedValueOnce(ADMIN_EVENTS)
      .mockResolvedValueOnce(ADMIN_EVENTS);
    api.createEvent.mockResolvedValueOnce({ ...ADMIN_EVENTS[0], id: 2, event_code: 'NEW-202' });

    render(
      <MemoryRouter initialEntries={['/admin']}>
        <App />
      </MemoryRouter>
    );

    expect(await screen.findAllByText('ADM-101')).not.toHaveLength(0);
    expect(screen.getAllByText('Cloud Expo')).not.toHaveLength(0);

    await user.click(screen.getByRole('button', { name: /create event/i }));
    await user.click(screen.getByRole('button', { name: /save event/i }));
    expect(await screen.findByText(/event code is required/i)).toBeInTheDocument();

    await user.type(screen.getByLabelText(/event code/i), 'NEW-202');
    await user.type(screen.getByLabelText(/event name/i), 'AI Conf');
    await user.type(screen.getByLabelText(/venue/i), 'Main Hall');
    await user.type(screen.getByLabelText(/category/i), 'Tech');
    await user.type(screen.getByLabelText(/date & time/i), '2026-12-28T18:00');
    await user.type(screen.getByLabelText(/ticket price/i), '50.00');
    await user.type(screen.getByLabelText(/available seats/i), '100');
    await user.click(screen.getByRole('button', { name: /save event/i }));

    await waitFor(() => {
      expect(api.createEvent).toHaveBeenCalledWith(
        expect.objectContaining({
          event_code: 'NEW-202',
          name: 'AI Conf',
          available_seats: 100,
        })
      );
    });
  });

  it('handles edit event seat-overwrite 409 conflict and delete confirmation', async () => {
    const user = userEvent.setup();
    seedUser('admin');
    api.fetchUpcomingEvents.mockResolvedValue(ADMIN_EVENTS);
    api.updateEvent.mockRejectedValueOnce(
      new api.ApiError('Cannot overwrite available_seats via PUT when booking records exist.', 409)
    );
    api.deleteEvent.mockRejectedValueOnce(
      new api.ApiError('Cannot delete an event with existing booking history.', 409)
    );

    render(
      <MemoryRouter initialEntries={['/admin']}>
        <App />
      </MemoryRouter>
    );

    await screen.findAllByText('ADM-101');

    await user.click(screen.getAllByRole('button', { name: /edit/i })[0]);
    await user.click(screen.getByRole('button', { name: /save event/i }));
    expect(
      await screen.findByText(/cannot overwrite available_seats via put/i)
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /cancel/i }));
    await user.click(screen.getAllByRole('button', { name: /delete/i })[0]);
    expect(await screen.findByText(/are you sure you want to delete/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /confirm delete/i }));
    expect(
      await screen.findByText(/cannot delete an event with existing booking history/i)
    ).toBeInTheDocument();
  });

  it('validates add-seats positive integer input and submits seats', async () => {
    const user = userEvent.setup();
    seedUser('admin');
    api.fetchUpcomingEvents
      .mockResolvedValueOnce(ADMIN_EVENTS)
      .mockResolvedValueOnce([{ ...ADMIN_EVENTS[0], available_seats: 75 }]);
    api.addEventSeats.mockResolvedValueOnce({ ...ADMIN_EVENTS[0], available_seats: 75 });

    render(
      <MemoryRouter initialEntries={['/admin']}>
        <App />
      </MemoryRouter>
    );

    await screen.findAllByText('ADM-101');
    await user.click(screen.getAllByRole('button', { name: /add seats/i })[0]);

    const seatsInput = screen.getByLabelText(/seats to add/i);
    await user.clear(seatsInput);
    await user.type(seatsInput, '0');
    await user.click(screen.getByRole('button', { name: /confirm add seats/i }));
    expect(await screen.findByText(/positive whole number/i)).toBeInTheDocument();

    await user.clear(seatsInput);
    await user.type(seatsInput, '25');
    await user.click(screen.getByRole('button', { name: /confirm add seats/i }));

    await waitFor(() => {
      expect(api.addEventSeats).toHaveBeenCalledWith(1, 25);
    });
  });
});
