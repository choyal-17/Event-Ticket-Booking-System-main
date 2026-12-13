import { useEffect, useState } from 'react';
import { bookEventTickets } from '../services/api.js';
import { calculateTotalPrice, formatDateTime, formatMoney } from '../utils/format.js';
import Alert from './Alert.jsx';

export default function BookingModal({ event, onClose, onBooked }) {
  const [quantity, setQuantity] = useState('1');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setQuantity('1');
    setError('');
  }, [event]);

  if (!event) return null;

  const parsedQty = Number(quantity);
  const isValidInt = Number.isInteger(parsedQty) && parsedQty > 0;
  const estimatedTotal = isValidInt
    ? calculateTotalPrice(event.ticket_price, parsedQty)
    : '0.00';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!isValidInt) {
      setError('Please enter a valid positive whole number of tickets.');
      return;
    }
    if (parsedQty > event.available_seats) {
      setError(`Ticket quantity cannot exceed ${event.available_seats} available seats.`);
      return;
    }

    setSubmitting(true);
    try {
      const booking = await bookEventTickets(event.id, parsedQty);
      onBooked(booking);
    } catch (err) {
      setError(err.message || 'Booking failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/50 px-4"
    >
      <div className="w-full max-w-md rounded-2xl border border-stone-200 bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="booking-modal-title" className="text-lg font-bold text-stone-900">
              Book Tickets
            </h2>
            <p className="mt-0.5 text-sm text-stone-600">{event.name}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md px-2 py-1 text-sm text-stone-500 hover:bg-stone-100"
          >
            Close
          </button>
        </div>

        <div className="mt-4 rounded-xl bg-stone-50 p-4 text-sm text-stone-600 space-y-1">
          <p>
            <span className="font-medium text-stone-700">Venue:</span> {event.venue}
          </p>
          <p>
            <span className="font-medium text-stone-700">Date:</span>{' '}
            {formatDateTime(event.date_time)}
          </p>
          <p>
            <span className="font-medium text-stone-700">Unit Price:</span>{' '}
            {formatMoney(event.ticket_price)}
          </p>
          <p>
            <span className="font-medium text-stone-700">Available Seats:</span>{' '}
            {event.available_seats}
          </p>
        </div>

        <form onSubmit={handleSubmit} noValidate className="mt-4 space-y-4">
          <Alert type="error" message={error} />

          <div>
            <label htmlFor="booking-quantity" className="block text-sm font-medium text-stone-700 mb-1">
              Number of Tickets
            </label>
            <input
              id="booking-quantity"
              type="number"
              min="1"
              max={event.available_seats}
              step="1"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              className="w-full rounded-lg border border-stone-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-stone-400"
            />
          </div>

          <div className="flex items-center justify-between rounded-xl border border-stone-200 bg-stone-100 px-4 py-3">
            <span className="text-sm font-medium text-stone-900">Estimated Total</span>
            <span className="text-lg font-bold text-stone-900">${estimatedTotal}</span>
          </div>

          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="rounded-lg border border-stone-300 bg-white px-4 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-stone-900 px-4 py-2 text-sm font-semibold text-white hover:bg-stone-900 disabled:opacity-60"
            >
              {submitting ? 'Booking...' : 'Confirm Booking'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
