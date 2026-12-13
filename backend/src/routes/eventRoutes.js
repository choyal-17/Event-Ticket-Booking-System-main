const express = require('express');
const { authenticate, requireAdmin } = require('../middleware/auth');
const eventService = require('../services/eventService');
const bookingService = require('../services/bookingService');

const router = express.Router();

router.use(authenticate);

router.get('/', async (_req, res, next) => {
  try {
    const events = await eventService.getUpcomingEvents();
    res.status(200).json(events);
  } catch (err) {
    next(err);
  }
});

router.get('/search', async (req, res, next) => {
  try {
    const events = await eventService.searchEvents(req.query);
    res.status(200).json(events);
  } catch (err) {
    next(err);
  }
});

router.post('/', requireAdmin, async (req, res, next) => {
  try {
    const event = await eventService.createEvent(req.body || {});
    res.status(201).json(event);
  } catch (err) {
    next(err);
  }
});

router.put('/:id', requireAdmin, async (req, res, next) => {
  try {
    const event = await eventService.updateEvent(req.params.id, req.body || {});
    res.status(200).json(event);
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', requireAdmin, async (req, res, next) => {
  try {
    await eventService.deleteEvent(req.params.id);
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

router.post('/:id/add-seats', requireAdmin, async (req, res, next) => {
  try {
    const seats = req.body ? req.body.seats : undefined;
    const event = await eventService.addSeats(req.params.id, seats);
    res.status(200).json(event);
  } catch (err) {
    next(err);
  }
});

router.post('/:id/book', async (req, res, next) => {
  try {
    const tickets = req.body ? req.body.tickets : undefined;
    const booking = await bookingService.bookTickets(req.user.id, req.params.id, tickets);
    res.status(201).json(booking);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
