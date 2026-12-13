const express = require('express');
const { authenticate } = require('../middleware/auth');
const bookingService = require('../services/bookingService');

const router = express.Router();

router.use(authenticate);

router.get('/me', async (req, res, next) => {
  try {
    const bookings = await bookingService.getUserBookings(req.user.id);
    res.status(200).json(bookings);
  } catch (err) {
    next(err);
  }
});

router.post('/:id/cancel', async (req, res, next) => {
  try {
    const booking = await bookingService.cancelBooking(req.user.id, req.params.id);
    res.status(200).json(booking);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
