import { useCallback, useEffect, useState } from 'react';
import Alert from '../components/Alert.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import { cancelBooking, fetchMyBookings } from '../services/api.js';
import { formatDateTime, formatMoney } from '../utils/format.js';

export default function MyBookingsPage() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [targetBooking, setTargetBooking] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  const loadBookings = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchMyBookings();
      setBookings(data);
    } catch (err) {
      setError(err.message || 'Failed to load your bookings.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  const handleConfirmCancel = async () => {
    if (!targetBooking) return;
    setCancelling(true);
    setError('');
    setSuccessMessage('');
    try {
      await cancelBooking(targetBooking.id);
      setSuccessMessage(`Booking #${targetBooking.id} has been cancelled.`);
      setTargetBooking(null);
      await loadBookings();
    } catch (err) {
      setError(err.message || 'Failed to cancel booking.');
      setTargetBooking(null);
    } finally {
      setCancelling(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-stone-900">My Bookings</h1>
        <p className="mt-1 text-sm text-stone-600">
          View your confirmed and cancelled ticket reservations.
        </p>
      </div>

      <Alert type="error" message={error} />
      <Alert type="success" message={successMessage} />

      {loading ? (
        <div className="space-y-4">
          {[1, 2].map((n) => (
            <div
              key={n}
              className="h-32 animate-pulse rounded-2xl border border-stone-200 bg-white p-6"
            />
          ))}
        </div>
      ) : bookings.length === 0 ? (
        <div className="rounded-2xl border border-stone-200 bg-white p-12 text-center">
          <p className="text-base font-medium text-stone-700">You have no bookings yet.</p>
          <p className="mt-1 text-sm text-stone-500">
            Browse upcoming events to reserve your first ticket.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {bookings.map((booking) => {
            const eventStarted =
              new Date(booking.event.date_time).getTime() <= Date.now();
            const canCancel = booking.status === 'confirmed' && !eventStarted;

            return (
              <article
                key={booking.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-stone-200 bg-white p-6 shadow-sm sm:flex-row sm:items-center"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-mono text-stone-500">
                      Booking #{booking.id}
                    </span>
                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                        booking.status === 'confirmed'
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-stone-100 text-stone-600'
                      }`}
                    >
                      {booking.status}
                    </span>
                  </div>
                  <h2 className="text-lg font-bold text-stone-900">
                    {booking.event.name}
                  </h2>
                  <p className="text-sm text-stone-600">
                    {booking.event.venue} &middot; {formatDateTime(booking.event.date_time)}
                  </p>
                  <p className="text-xs text-stone-500">
                    Booked on {formatDateTime(booking.booking_time)}
                  </p>
                </div>

                <div className="flex flex-col items-start gap-3 sm:items-end">
                  <div className="text-left sm:text-right">
                    <p className="text-sm text-stone-600">
                      {booking.tickets} ticket{booking.tickets > 1 ? 's' : ''}
                    </p>
                    <p className="text-lg font-bold text-stone-900">
                      {formatMoney(booking.total_price)}
                    </p>
                  </div>

                  {canCancel && (
                    <button
                      type="button"
                      onClick={() => setTargetBooking(booking)}
                      className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2 text-sm font-medium text-red-700 hover:bg-red-100"
                    >
                      Cancel Booking
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(targetBooking)}
        title="Cancel Booking"
        message={
          targetBooking
            ? `Are you sure you want to cancel Booking #${targetBooking.id} for ${targetBooking.event.name}?`
            : ''
        }
        confirmLabel="Confirm Cancellation"
        cancelLabel="Keep Booking"
        loading={cancelling}
        danger
        onConfirm={handleConfirmCancel}
        onCancel={() => setTargetBooking(null)}
      />
    </div>
  );
}
