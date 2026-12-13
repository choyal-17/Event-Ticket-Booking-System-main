import { useCallback, useEffect, useState } from 'react';
import AddSeatsModal from '../components/AddSeatsModal.jsx';
import Alert from '../components/Alert.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import EventFormModal from '../components/EventFormModal.jsx';
import {
  addEventSeats,
  createEvent,
  deleteEvent,
  fetchUpcomingEvents,
  updateEvent,
} from '../services/api.js';
import { formatDateTime, formatMoney } from '../utils/format.js';

export default function AdminDashboardPage() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const [formOpen, setFormOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [addSeatsTarget, setAddSeatsTarget] = useState(null);

  const loadEvents = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchUpcomingEvents();
      setEvents(data);
    } catch (err) {
      setError(err.message || 'Failed to load events.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  const handleSaveEvent = async (payload) => {
    setError('');
    setSuccessMessage('');
    if (editingEvent) {
      await updateEvent(editingEvent.id, payload);
      setSuccessMessage(`Event ${payload.event_code} updated.`);
    } else {
      await createEvent(payload);
      setSuccessMessage(`Event ${payload.event_code} created.`);
    }
    setFormOpen(false);
    setEditingEvent(null);
    await loadEvents();
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setError('');
    setSuccessMessage('');
    try {
      await deleteEvent(deleteTarget.id);
      setSuccessMessage(`Event ${deleteTarget.event_code} deleted.`);
      setDeleteTarget(null);
      await loadEvents();
    } catch (err) {
      setError(err.message || 'Failed to delete event.');
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const handleAddSeats = async (eventId, seats) => {
    setError('');
    setSuccessMessage('');
    await addEventSeats(eventId, seats);
    setAddSeatsTarget(null);
    setSuccessMessage(`Added ${seats} seat(s) successfully.`);
    await loadEvents();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-stone-900">Admin Event Management</h1>
          <p className="mt-1 text-sm text-stone-600">
            Create, update, delete events, and manage seat inventory.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditingEvent(null);
            setFormOpen(true);
          }}
          className="rounded-lg bg-stone-900 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-stone-900"
        >
          Create Event
        </button>
      </div>

      <Alert type="error" message={error} />
      <Alert type="success" message={successMessage} />

      {loading ? (
        <div className="h-48 animate-pulse rounded-2xl border border-stone-200 bg-white p-6" />
      ) : events.length === 0 ? (
        <div className="rounded-2xl border border-stone-200 bg-white p-12 text-center">
          <p className="text-base font-medium text-stone-700">No upcoming events found.</p>
          <p className="mt-1 text-sm text-stone-500">
            Click &ldquo;Create Event&rdquo; to publish your first event.
          </p>
        </div>
      ) : (
        <>
          <div className="hidden md:block overflow-x-auto rounded-2xl border border-stone-200 bg-white shadow-sm">
            <table className="min-w-full divide-y divide-stone-200 text-left text-sm">
              <thead className="bg-stone-50 text-xs font-semibold uppercase tracking-wider text-stone-500">
                <tr>
                  <th className="px-4 py-3">Code</th>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Venue</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Date &amp; Time</th>
                  <th className="px-4 py-3">Price</th>
                  <th className="px-4 py-3">Seats</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {events.map((event) => (
                  <tr key={event.id} className="hover:bg-stone-50">
                    <td className="px-4 py-3 font-mono text-xs text-stone-600">
                      {event.event_code}
                    </td>
                    <td className="px-4 py-3 font-medium text-stone-900">{event.name}</td>
                    <td className="px-4 py-3 text-stone-600">{event.venue}</td>
                    <td className="px-4 py-3 text-stone-600">{event.category}</td>
                    <td className="px-4 py-3 text-stone-600">
                      {formatDateTime(event.date_time)}
                    </td>
                    <td className="px-4 py-3 font-medium text-stone-900">
                      {formatMoney(event.ticket_price)}
                    </td>
                    <td className="px-4 py-3 text-stone-700">{event.available_seats}</td>
                    <td className="px-4 py-3 text-right space-x-2 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setAddSeatsTarget(event)}
                        className="rounded-md border border-stone-200 bg-stone-100 px-2.5 py-1 text-xs font-medium text-stone-900 hover:bg-stone-200"
                      >
                        Add Seats
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingEvent(event);
                          setFormOpen(true);
                        }}
                        className="rounded-md border border-stone-300 bg-white px-2.5 py-1 text-xs font-medium text-stone-700 hover:bg-stone-50"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(event)}
                        className="rounded-md border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-medium text-red-700 hover:bg-red-100"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="space-y-4 md:hidden">
            {events.map((event) => (
              <article
                key={event.id}
                className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm space-y-2"
              >
                <div className="flex justify-between text-xs text-stone-500">
                  <span className="font-mono">{event.event_code}</span>
                  <span>{event.category}</span>
                </div>
                <h2 className="font-bold text-stone-900">{event.name}</h2>
                <p className="text-sm text-stone-600">
                  {event.venue} &middot; {formatDateTime(event.date_time)}
                </p>
                <p className="text-sm font-medium text-stone-800">
                  {formatMoney(event.ticket_price)} &middot; {event.available_seats} seats
                </p>
                <div className="flex gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setAddSeatsTarget(event)}
                    className="rounded-md border border-stone-200 bg-stone-100 px-3 py-1.5 text-xs font-medium text-stone-900"
                  >
                    Add Seats
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingEvent(event);
                      setFormOpen(true);
                    }}
                    className="rounded-md border border-stone-300 px-3 py-1.5 text-xs font-medium text-stone-700"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(event)}
                    className="rounded-md border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-medium text-red-700"
                  >
                    Delete
                  </button>
                </div>
              </article>
            ))}
          </div>
        </>
      )}

      <EventFormModal
        open={formOpen}
        initialEvent={editingEvent}
        onClose={() => {
          setFormOpen(false);
          setEditingEvent(null);
        }}
        onSubmit={handleSaveEvent}
      />

      <AddSeatsModal
        event={addSeatsTarget}
        onClose={() => setAddSeatsTarget(null)}
        onAddSeats={handleAddSeats}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Event"
        message={
          deleteTarget
            ? `Are you sure you want to delete ${deleteTarget.name} (${deleteTarget.event_code})?`
            : ''
        }
        confirmLabel="Confirm Delete"
        cancelLabel="Cancel"
        loading={deleting}
        danger
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
