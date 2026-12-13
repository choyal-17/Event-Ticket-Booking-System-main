const mongoose = require('mongoose');
const Event = require('../models/Event');
const Booking = require('../models/Booking');
const { AppError } = require('../utils/errors');

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function validateObjectId(id, label = 'Event') {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError(404, `${label} not found.`);
  }
}

function validateEventPayload(payload, { partial = false } = {}) {
  const data = {};

  if (!partial || payload.event_code !== undefined) {
    const code = typeof payload.event_code === 'string' ? payload.event_code.trim() : '';
    if (!code) throw new AppError(422, 'Event code is required.');
    data.event_code = code;
  }

  if (!partial || payload.name !== undefined) {
    const name = typeof payload.name === 'string' ? payload.name.trim() : '';
    if (!name) throw new AppError(422, 'Event name is required.');
    data.name = name;
  }

  if (!partial || payload.venue !== undefined) {
    const venue = typeof payload.venue === 'string' ? payload.venue.trim() : '';
    if (!venue) throw new AppError(422, 'Venue is required.');
    data.venue = venue;
  }

  if (!partial || payload.category !== undefined) {
    const category = typeof payload.category === 'string' ? payload.category.trim() : '';
    if (!category) throw new AppError(422, 'Category is required.');
    data.category = category;
  }

  if (!partial || payload.date_time !== undefined) {
    const parsedDate = new Date(payload.date_time);
    if (!payload.date_time || Number.isNaN(parsedDate.getTime())) {
      throw new AppError(422, 'A valid event date and time is required.');
    }
    data.date_time = parsedDate;
  }

  if (!partial || payload.ticket_price !== undefined) {
    const price = Number(payload.ticket_price);
    if (
      payload.ticket_price === undefined ||
      payload.ticket_price === null ||
      payload.ticket_price === '' ||
      !Number.isFinite(price) ||
      price < 0
    ) {
      throw new AppError(422, 'Ticket price must be a non-negative number.');
    }
    data.ticket_price = Number(price.toFixed(2));
  }

  if (!partial || payload.available_seats !== undefined) {
    const seats = Number(payload.available_seats);
    if (
      payload.available_seats === undefined ||
      payload.available_seats === null ||
      payload.available_seats === '' ||
      !Number.isInteger(seats) ||
      seats < 0
    ) {
      throw new AppError(422, 'Available seats must be a non-negative whole number.');
    }
    data.available_seats = seats;
  }

  return data;
}

/**
 * Create a new event, rejecting duplicate event codes.
 */
async function createEvent(payload) {
  const data = validateEventPayload(payload, { partial: false });

  const existing = await Event.findOne({ event_code: data.event_code });
  if (existing) {
    throw new AppError(409, `Event code '${data.event_code}' already exists.`);
  }

  const event = await Event.create(data);
  return event.toJSON();
}

/**
 * List all upcoming events ordered chronologically.
 */
async function getUpcomingEvents() {
  const events = await Event.find({ date_time: { $gt: new Date() } }).sort({ date_time: 1 });
  return events.map((event) => event.toJSON());
}

/**
 * Search events by name, venue, category, date range, and price range.
 */
async function searchEvents(filters = {}) {
  const { name, venue, category, start_date, end_date, min_price, max_price } = filters;
  const query = {};

  if (name && String(name).trim()) {
    query.name = { $regex: escapeRegex(String(name).trim()), $options: 'i' };
  }

  if (venue && String(venue).trim()) {
    query.venue = { $regex: escapeRegex(String(venue).trim()), $options: 'i' };
  }

  if (category && String(category).trim()) {
    query.category = { $regex: `^${escapeRegex(String(category).trim())}$`, $options: 'i' };
  }

  let parsedStart = null;
  let parsedEnd = null;

  if (start_date !== undefined && String(start_date).trim() !== '') {
    parsedStart = new Date(start_date);
    if (Number.isNaN(parsedStart.getTime())) {
      throw new AppError(422, 'Invalid start_date format.');
    }
  }

  if (end_date !== undefined && String(end_date).trim() !== '') {
    const rawEnd = String(end_date).trim();
    parsedEnd = /^\d{4}-\d{2}-\d{2}$/.test(rawEnd)
      ? new Date(`${rawEnd}T23:59:59.999Z`)
      : new Date(rawEnd);
    if (Number.isNaN(parsedEnd.getTime())) {
      throw new AppError(422, 'Invalid end_date format.');
    }
  }

  if (parsedStart && parsedEnd && parsedStart > parsedEnd) {
    throw new AppError(400, 'Start date cannot be after end date.');
  }

  if (parsedStart || parsedEnd) {
    query.date_time = {};
    if (parsedStart) query.date_time.$gte = parsedStart;
    if (parsedEnd) query.date_time.$lte = parsedEnd;
  } else {
    query.date_time = { $gt: new Date() };
  }

  let parsedMinPrice = null;
  let parsedMaxPrice = null;

  if (min_price !== undefined && String(min_price).trim() !== '') {
    parsedMinPrice = Number(min_price);
    if (!Number.isFinite(parsedMinPrice) || parsedMinPrice < 0) {
      throw new AppError(422, 'min_price must be a non-negative number.');
    }
  }

  if (max_price !== undefined && String(max_price).trim() !== '') {
    parsedMaxPrice = Number(max_price);
    if (!Number.isFinite(parsedMaxPrice) || parsedMaxPrice < 0) {
      throw new AppError(422, 'max_price must be a non-negative number.');
    }
  }

  if (parsedMinPrice !== null && parsedMaxPrice !== null && parsedMinPrice > parsedMaxPrice) {
    throw new AppError(400, 'Minimum price cannot exceed maximum price.');
  }

  if (parsedMinPrice !== null || parsedMaxPrice !== null) {
    query.ticket_price = {};
    if (parsedMinPrice !== null) query.ticket_price.$gte = parsedMinPrice;
    if (parsedMaxPrice !== null) query.ticket_price.$lte = parsedMaxPrice;
  }

  const events = await Event.find(query).sort({ date_time: 1 });
  return events.map((event) => event.toJSON());
}

/**
 * Update an existing event by ID while enforcing unique event_code.
 */
async function updateEvent(id, payload) {
  validateObjectId(id, 'Event');
  const data = validateEventPayload(payload, { partial: true });

  const existingEvent = await Event.findById(id);
  if (!existingEvent) {
    throw new AppError(404, 'Event not found.');
  }

  if (data.event_code && data.event_code !== existingEvent.event_code) {
    const duplicate = await Event.findOne({
      event_code: data.event_code,
      _id: { $ne: id },
    });
    if (duplicate) {
      throw new AppError(409, `Event code '${data.event_code}' already exists.`);
    }
  }

  Object.assign(existingEvent, data);
  await existingEvent.save();
  return existingEvent.toJSON();
}

/**
 * Delete an event by ID and remove its associated bookings.
 */
async function deleteEvent(id) {
  validateObjectId(id, 'Event');
  const deleted = await Event.findByIdAndDelete(id);
  if (!deleted) {
    throw new AppError(404, 'Event not found.');
  }
  await Booking.deleteMany({ event: id });
}

/**
 * Add seats to an existing event.
 */
async function addSeats(id, seats) {
  validateObjectId(id, 'Event');
  if (typeof seats !== 'number' || !Number.isInteger(seats) || seats < 1) {
    throw new AppError(422, 'Seats to add must be a whole number of at least 1.');
  }

  const updated = await Event.findByIdAndUpdate(
    id,
    { $inc: { available_seats: seats } },
    { new: true }
  );

  if (!updated) {
    throw new AppError(404, 'Event not found.');
  }

  return updated.toJSON();
}

module.exports = {
  createEvent,
  getUpcomingEvents,
  searchEvents,
  updateEvent,
  deleteEvent,
  addSeats,
};
