import { useEffect, useState } from 'react';
import Alert from './Alert.jsx';

export default function AddSeatsModal({ event, onClose, onAddSeats }) {
  const [seats, setSeats] = useState('10');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setSeats('10');
    setError('');
  }, [event]);

  if (!event) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const parsed = Number(seats);
    if (seats.trim() === '' || !Number.isInteger(parsed) || parsed <= 0) {
      setError('Seats to add must be a positive whole number.');
      return;
    }

    setSubmitting(true);
    try {
      await onAddSeats(event.id, parsed);
    } catch (err) {
      setError(err.message || 'Failed to add seats.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-seats-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/50 px-4"
    >
      <div className="w-full max-w-sm rounded-2xl border border-stone-200 bg-white p-6 shadow-xl">
        <h2 id="add-seats-title" className="text-lg font-bold text-stone-900">
          Add Seats
        </h2>
        <p className="mt-1 text-sm text-stone-600">
          {event.name} (Current: {event.available_seats} seats)
        </p>

        <form onSubmit={handleSubmit} noValidate className="mt-4 space-y-4">
          <Alert type="error" message={error} />

          <div>
            <label htmlFor="seats-to-add" className="block text-sm font-medium text-stone-700 mb-1">
              Seats to Add
            </label>
            <input
              id="seats-to-add"
              type="number"
              min="1"
              step="1"
              value={seats}
              onChange={(e) => setSeats(e.target.value)}
              className="w-full rounded-lg border border-stone-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-stone-400"
            />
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
              {submitting ? 'Adding...' : 'Confirm Add Seats'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
