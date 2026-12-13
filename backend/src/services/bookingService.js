const mongoose = require('mongoose');
const Event = require('../models/Event');
const Booking = require('../models/Booking');
const { AppError } = require('../utils/errors');

function validateObjectId(id, label) {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError(404, `${label} not found.`);
  }
}

/**
 * Book tickets for an upcoming event atomically so seats cannot be oversold.
 */
async function bookTickets(userId, eventId, tickets) {
  if (typeof tickets !== 'number' || !Number.isInteger(tickets) || tickets < 1) {
    throw new AppError(422, 'Number of tickets must be a whole number of at least 1.');
  }

  validateObjectId(eventId, 'Event');

  const existingEvent = await Event.findById(eventId);
  if (!existingEvent) {
    throw new AppError(404, 'Event not found.');
  }

  const now = new Date();
  if (existingEvent.date_time <= now) {
    throw new AppError(400, 'Cannot book tickets for an event that has already started or passed.');
  }

  // Atomic conditional decrement ensures concurrent requests cannot oversell seats.
  const updatedEvent = await Event.findOneAndUpdate(
    {
      _id: eventId,
      date_time: { $gt: new Date() },
      available_seats: { $gte: tickets },
    },
    { $inc: { available_seats: -tickets } },
    { new: true }
  );

  if (!updatedEvent) {
    const refreshed = await Event.findById(eventId);
    if (!refreshed) {
      throw new AppError(404, 'Event not found.');
    }
    if (refreshed.date_time <= new Date()) {
      throw new AppError(400, 'Cannot book tickets for an event that has already started or passed.');
    }
    throw new AppError(
      400,
      `Not enough seats available. Only ${refreshed.available_seats} seat(s) remaining.`
    );
  }

  const totalPrice = Number((updatedEvent.ticket_price * tickets).toFixed(2));
  const booking = await Booking.create({
    user: userId,
    event: eventId,
    tickets,
    total_price: totalPrice,
    booking_time: new Date(),
    status: 'confirmed',
  });

  await booking.populate('event');
  return booking.toJSON();
}

/**
 * Retrieve all bookings belonging to the authenticated user, newest first.
 */
async function getUserBookings(userId) {
  const bookings = await Booking.find({ user: userId })
    .populate('event')
    .sort({ booking_time: -1 });
  return bookings.map((booking) => booking.toJSON());
}

/**
 * Cancel a confirmed booking before the event starts and restore seats.
 */
async function cancelBooking(userId, bookingId) {
  validateObjectId(bookingId, 'Booking');

  const booking = await Booking.findById(bookingId).populate('event');
  if (!booking) {
    throw new AppError(404, 'Booking not found.');
  }

  if (String(booking.user) !== String(userId)) {
    throw new AppError(403, 'You can only cancel your own bookings.');
  }

  if (booking.status === 'cancelled') {
    throw new AppError(409, 'Booking has already been cancelled.');
  }

  if (booking.event && booking.event.date_time <= new Date()) {
    throw new AppError(400, 'Cannot cancel booking after the event has started.');
  }

  const cancelledBooking = await Booking.findOneAndUpdate(
    { _id: bookingId, user: userId, status: 'confirmed' },
    { $set: { status: 'cancelled' } },
    { new: true }
  ).populate('event');

  if (!cancelledBooking) {
    throw new AppError(409, 'Booking has already been cancelled.');
  }

  if (booking.event) {
    await Event.findByIdAndUpdate(booking.event._id, {
      $inc: { available_seats: booking.tickets },
    });
    // Refresh populated event seat count in returned booking
    await cancelledBooking.populate('event');
  }

  return cancelledBooking.toJSON();
}

module.exports = {
  bookTickets,
  getUserBookings,
  cancelBooking,
};
