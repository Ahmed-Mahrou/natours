const mongoose = require('mongoose');
/** @type {import("mongoose").SchemaDefinition} */

const bookingSchemaDefintion = {
  tour: {
    type: mongoose.Schema.ObjectId,
    ref: 'Tour',
    required: [true, 'Booking must belong to a tour'],
  },
  user: {
    type: mongoose.Schema.ObjectId,
    ref: 'User',
    required: [true, 'Booking must belong to a user'],
  },
  price: {
    type: Number,
    required: [true, 'Booking must have a price'],
  },
  paid: {
    type: Boolean,
    default: true,
  },
};

const bookingSchema = new mongoose.Schema(bookingSchemaDefintion, {
  timestamps: true,
});

bookingSchema.pre(/^find/, function () {
  this.populate('user').populate({
    path: 'tour',
    select: 'name',
  });
});

module.exports = mongoose.model('Booking', bookingSchema);
