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
    searchEvents: vi.fn(),
    bookEventTickets: vi.fn(),
    fetchMyBookings: vi.fn(),
    cancelBooking: vi.fn(),
  };
});

const FUTURE_ISO = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
const PAST_ISO = new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString();

const SAMPLE_EVENTS = [
  {
    id: 1,
    event_code: 'CONF-1',
    name: 'React Summit',
    venue: 'Grand Hall',
    category: 'Technology',
    date_time: FUTURE_ISO,
    ticket_price: '19.99',
    available_seats: 10,
  },
  {
    id: 2,
    event_code: 'SOLD-1',
    name: 'Sold Out Jazz',
    venue: 'Blue Note',
    category: 'Music',
    date_time: FUTURE_ISO,
    ticket_price: '30.00',
    available_seats: 0,
  },
  {
    id: 3,
    event_code: 'PAST-1',
    name: 'Already Started Show',
    venue: 'City Arena',
    category: 'Music',
    date_time: PAST_ISO,
    ticket_price: '25.00',
    available_seats: 5,
  },
];

function seedAuthenticatedUser() {
  localStorage.setItem('eventhub_token', 'jwt-user');
  localStorage.setItem(
    'eventhub_user',
    JSON.stringify({ id: 2, name: 'Alice', email: 'alice@example.com', role: 'user' })
  );
}

describe('Group B: Events Dashboard, Search, Booking Modal, and My Bookings', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
    seedAuthenticatedUser();
  });

  it('renders event cards and disables booking for sold-out and past events', async () => {
    api.fetchUpcomingEvents.mockResolvedValueOnce(SAMPLE_EVENTS);

    render(
      <MemoryRouter initialEntries={['/events']}>
        <App />
      </MemoryRouter>
    );

    expect(await screen.findByText('React Summit')).toBeInTheDocument();
    expect(screen.getByText('Grand Hall')).toBeInTheDocument();
    expect(screen.getByText('$19.99')).toBeInTheDocument();
    expect(screen.getByText(/10 seats left/i)).toBeInTheDocument();

    const bookButtons = screen.getAllByRole('button', {
      name: /book tickets|sold out|event started/i,
    });
    expect(bookButtons[0]).toBeEnabled();
    expect(bookButtons[1]).toBeDisabled();
    expect(bookButtons[2]).toBeDisabled();
  });

  it('renders empty state when no events match', async () => {
    api.fetchUpcomingEvents.mockResolvedValueOnce([]);

    render(
      <MemoryRouter initialEntries={['/events']}>
        <App />
      </MemoryRouter>
    );

    expect(await screen.findByText(/no upcoming events found/i)).toBeInTheDocument();
  });

  it('validates invalid search filter ranges and submits valid search filters', async () => {
    const user = userEvent.setup();
    api.fetchUpcomingEvents.mockResolvedValue(SAMPLE_EVENTS);
    api.searchEvents.mockResolvedValueOnce([SAMPLE_EVENTS[0]]);

    render(
      <MemoryRouter initialEntries={['/events']}>
        <App />
      </MemoryRouter>
    );

    await screen.findByText('React Summit');

    await user.type(screen.getByLabelText(/min price/i), '100');
    await user.type(screen.getByLabelText(/max price/i), '50');
    await user.click(screen.getByRole('button', { name: /search/i }));
    expect(
      await screen.findByText(/minimum price cannot exceed maximum price/i)
    ).toBeInTheDocument();
    expect(api.searchEvents).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: /clear filters/i }));
    await user.type(screen.getByLabelText(/event name/i), 'React');
    await user.click(screen.getByRole('button', { name: /search/i }));

    await waitFor(() => {
      expect(api.searchEvents).toHaveBeenCalledWith(
        expect.objectContaining({ name: 'React' })
      );
    });
  });

  it('validates ticket quantity, shows calculated total, and books tickets', async () => {
    const user = userEvent.setup();
    api.fetchUpcomingEvents
      .mockResolvedValueOnce(SAMPLE_EVENTS)
      .mockResolvedValueOnce([{ ...SAMPLE_EVENTS[0], available_seats: 7 }]);
    api.bookEventTickets.mockResolvedValueOnce({
      id: 99,
      user_id: 2,
      event_id: 1,
      tickets: 3,
      total_price: '59.97',
      booking_time: FUTURE_ISO,
      status: 'confirmed',
      event: SAMPLE_EVENTS[0],
    });

    render(
      <MemoryRouter initialEntries={['/events']}>
        <App />
      </MemoryRouter>
    );

    await screen.findByText('React Summit');
    const bookButtons = screen.getAllByRole('button', { name: /book tickets/i });
    await user.click(bookButtons[0]);

    const qtyInput = screen.getByLabelText(/number of tickets/i);
    await user.clear(qtyInput);
    await user.type(qtyInput, '3');
    expect(screen.getByText('$59.97')).toBeInTheDocument();

    await user.clear(qtyInput);
    await user.type(qtyInput, '99');
    await user.click(screen.getByRole('button', { name: /confirm booking/i }));
    expect(await screen.findByText(/cannot exceed 10 available seats/i)).toBeInTheDocument();

    await user.clear(qtyInput);
    await user.type(qtyInput, '3');
    await user.click(screen.getByRole('button', { name: /confirm booking/i }));

    await waitFor(() => {
      expect(api.bookEventTickets).toHaveBeenCalledWith(1, 3);
    });
  });

  it('renders personal booking history, enforces cancel eligibility, and confirms cancellation', async () => {
    const user = userEvent.setup();
    api.fetchMyBookings
      .mockResolvedValueOnce([
        {
          id: 10,
          user_id: 2,
          event_id: 1,
          tickets: 2,
          total_price: '39.98',
          booking_time: FUTURE_ISO,
          status: 'confirmed',
          event: SAMPLE_EVENTS[0],
        },
        {
          id: 11,
          user_id: 2,
          event_id: 3,
          tickets: 1,
          total_price: '25.00',
          booking_time: PAST_ISO,
          status: 'cancelled',
          event: SAMPLE_EVENTS[2],
        },
      ])
      .mockResolvedValueOnce([
        {
          id: 10,
          user_id: 2,
          event_id: 1,
          tickets: 2,
          total_price: '39.98',
          booking_time: FUTURE_ISO,
          status: 'cancelled',
          event: SAMPLE_EVENTS[0],
        },
        {
          id: 11,
          user_id: 2,
          event_id: 3,
          tickets: 1,
          total_price: '25.00',
          booking_time: PAST_ISO,
          status: 'cancelled',
          event: SAMPLE_EVENTS[2],
        },
      ]);
    api.cancelBooking.mockResolvedValueOnce({ id: 10, status: 'cancelled' });

    render(
      <MemoryRouter initialEntries={['/bookings']}>
        <App />
      </MemoryRouter>
    );

    expect(await screen.findByText('React Summit')).toBeInTheDocument();
    expect(screen.getByText('$39.98')).toBeInTheDocument();

    const cancelButtons = screen.getAllByRole('button', { name: /cancel booking/i });
    expect(cancelButtons).toHaveLength(1);

    await user.click(cancelButtons[0]);
    expect(await screen.findByText(/are you sure you want to cancel/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /confirm cancellation/i }));

    await waitFor(() => {
      expect(api.cancelBooking).toHaveBeenCalledWith(10);
    });
  });
});
