const mongoose = require('mongoose');

const eventSchema = new mongoose.Schema(
  {
    event_code: {
      type: String,
      required: [true, 'Event code is required.'],
      unique: true,
      trim: true,
    },
    name: {
      type: String,
      required: [true, 'Event name is required.'],
      trim: true,
    },
    venue: {
      type: String,
      required: [true, 'Venue is required.'],
      trim: true,
    },
    category: {
      type: String,
      required: [true, 'Category is required.'],
      trim: true,
    },
    date_time: {
      type: Date,
      required: [true, 'Event date and time is required.'],
    },
    ticket_price: {
      type: Number,
      required: [true, 'Ticket price is required.'],
      min: [0, 'Ticket price must be non-negative.'],
    },
    available_seats: {
      type: Number,
      required: [true, 'Available seats is required.'],
      min: [0, 'Available seats cannot be negative.'],
      validate: {
        validator: Number.isInteger,
        message: 'Available seats must be a whole number.',
      },
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        ret.id = String(ret._id);
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  }
);

module.exports = mongoose.model('Event', eventSchema);
