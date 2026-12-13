import { useEffect, useState } from 'react';
import { toLocalInputFromUtc, toUtcIsoFromLocalInput } from '../utils/format.js';
import Alert from './Alert.jsx';

const EMPTY_FORM = {
  event_code: '',
  name: '',
  venue: '',
  category: '',
  date_time: '',
  ticket_price: '',
  available_seats: '',
};

export default function EventFormModal({
  open,
  initialEvent,
  onClose,
  onSubmit,
}) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [fieldErrors, setFieldErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const isEditing = Boolean(initialEvent);

  useEffect(() => {
    if (!open) return;
    setFieldErrors({});
    setApiError('');
    if (initialEvent) {
      setForm({
        event_code: initialEvent.event_code || '',
        name: initialEvent.name || '',
        venue: initialEvent.venue || '',
        category: initialEvent.category || '',
        date_time: toLocalInputFromUtc(initialEvent.date_time),
        ticket_price: String(initialEvent.ticket_price ?? ''),
        available_seats: String(initialEvent.available_seats ?? ''),
      });
    } else {
      setForm(EMPTY_FORM);
    }
  }, [open, initialEvent]);

  if (!open) return null;

  const updateField = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
  };

  const validate = () => {
    const errors = {};
    if (!form.event_code.trim()) errors.event_code = 'Event code is required.';
    if (!form.name.trim()) errors.name = 'Event name is required.';
    if (!form.venue.trim()) errors.venue = 'Venue is required.';
    if (!form.category.trim()) errors.category = 'Category is required.';
    if (!form.date_time) errors.date_time = 'Date & time is required.';

    if (!form.ticket_price.trim()) {
      errors.ticket_price = 'Ticket price is required.';
    } else if (!/^\d+(\.\d{1,2})?$/.test(form.ticket_price.trim())) {
      errors.ticket_price = 'Enter a non-negative price with up to 2 decimals.';
    }

    const seatsNum = Number(form.available_seats);
    if (
      form.available_seats.trim() === '' ||
      !Number.isInteger(seatsNum) ||
      seatsNum < 0
    ) {
      errors.available_seats = 'Available seats must be a non-negative whole number.';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setApiError('');
    if (!validate()) return;

    const payload = {
      event_code: form.event_code.trim().toUpperCase(),
      name: form.name.trim(),
      venue: form.venue.trim(),
      category: form.category.trim(),
      date_time: toUtcIsoFromLocalInput(form.date_time),
      ticket_price: form.ticket_price.trim(),
      available_seats: Number(form.available_seats),
    };

    setSubmitting(true);
    try {
      await onSubmit(payload);
    } catch (err) {
      setApiError(err.message || 'Failed to save event.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="event-form-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/50 px-4 py-6 overflow-y-auto"
    >
      <div className="w-full max-w-lg rounded-2xl border border-stone-200 bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between">
          <h2 id="event-form-title" className="text-lg font-bold text-stone-900">
            {isEditing ? 'Edit Event' : 'Create Event'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md px-2 py-1 text-sm text-stone-500 hover:bg-stone-100"
          >
            Close
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="mt-4 space-y-4">
          <Alert type="error" message={apiError} />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="event-code" className="block text-sm font-medium text-stone-700 mb-1">
                Event Code
              </label>
              <input
                id="event-code"
                type="text"
                value={form.event_code}
                onChange={updateField('event_code')}
                placeholder="CONF-2026"
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-stone-400"
              />
              {fieldErrors.event_code && (
                <p className="mt-1 text-xs text-red-600">{fieldErrors.event_code}</p>
              )}
            </div>

            <div>
              <label htmlFor="event-category" className="block text-sm font-medium text-stone-700 mb-1">
                Category
              </label>
              <input
                id="event-category"
                type="text"
                value={form.category}
                onChange={updateField('category')}
                placeholder="Technology"
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-stone-400"
              />
              {fieldErrors.category && (
                <p className="mt-1 text-xs text-red-600">{fieldErrors.category}</p>
              )}
            </div>
          </div>

          <div>
            <label htmlFor="event-name" className="block text-sm font-medium text-stone-700 mb-1">
              Event Name
            </label>
            <input
              id="event-name"
              type="text"
              value={form.name}
              onChange={updateField('name')}
              placeholder="Software Craftsmanship Summit"
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-stone-400"
            />
            {fieldErrors.name && (
              <p className="mt-1 text-xs text-red-600">{fieldErrors.name}</p>
            )}
          </div>

          <div>
            <label htmlFor="event-venue" className="block text-sm font-medium text-stone-700 mb-1">
              Venue
            </label>
            <input
              id="event-venue"
              type="text"
              value={form.venue}
              onChange={updateField('venue')}
              placeholder="Grand Convention Center"
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-stone-400"
            />
            {fieldErrors.venue && (
              <p className="mt-1 text-xs text-red-600">{fieldErrors.venue}</p>
            )}
          </div>

          <div>
            <label htmlFor="event-datetime" className="block text-sm font-medium text-stone-700 mb-1">
              Date &amp; Time
            </label>
            <input
              id="event-datetime"
              type="datetime-local"
              value={form.date_time}
              onChange={updateField('date_time')}
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-stone-400"
            />
            {fieldErrors.date_time && (
              <p className="mt-1 text-xs text-red-600">{fieldErrors.date_time}</p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="event-price" className="block text-sm font-medium text-stone-700 mb-1">
                Ticket Price ($)
              </label>
              <input
                id="event-price"
                type="number"
                min="0"
                step="0.01"
                value={form.ticket_price}
                onChange={updateField('ticket_price')}
                placeholder="49.99"
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-stone-400"
              />
              {fieldErrors.ticket_price && (
                <p className="mt-1 text-xs text-red-600">{fieldErrors.ticket_price}</p>
              )}
            </div>

            <div>
              <label htmlFor="event-seats" className="block text-sm font-medium text-stone-700 mb-1">
                Available Seats
              </label>
              <input
                id="event-seats"
                type="number"
                min="0"
                step="1"
                value={form.available_seats}
                onChange={updateField('available_seats')}
                placeholder="100"
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-stone-400"
              />
              {fieldErrors.available_seats && (
                <p className="mt-1 text-xs text-red-600">{fieldErrors.available_seats}</p>
              )}
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2">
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
              {submitting ? 'Saving...' : 'Save Event'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
