const mongoose = require('mongoose');
const Tour = require('./tourModel');
/** @type {import("mongoose").SchemaDefinition} */

const reviewSchemaDefination = {
  review: {
    type: String,
    required: [true, "Review can't be empty"],
  },
  rating: {
    type: Number,
    min: [1, 'rating must be above or equal 1'],
    max: [5, 'rating must be less than or equal 5'],
  },
  tour: {
    type: mongoose.Schema.ObjectId,
    ref: 'Tour',
    required: [true, 'Review must belong to a Tour'],
  },
  user: {
    type: mongoose.Schema.ObjectId,
    ref: 'User',
    required: [true, 'Review must belong to a user'],
  },
};

const reviewSchema = new mongoose.Schema(reviewSchemaDefination, {
  toJSON: { virtuals: true },
  toObject: { virtuals: true },
  timestamps: true,
});

reviewSchema.pre(/^find/, function () {
  this.populate({
    path: 'user',
    select: 'name photo',
  });
});

reviewSchema.post('save', function (docs, next) {
  this.constructor.calcTourAverageRatings(docs.tour);
  next();
});

reviewSchema.post(/findOneAnd/, (docs, next) => {
  docs.constructor.calcTourAverageRatings(docs.tour);
  next();
});

reviewSchema.statics.calcTourAverageRatings = async function (tourId) {
  const stats = await this.aggregate([
    {
      $match: { tour: tourId },
    },
    {
      $group: {
        _id: '$tour',
        numRevs: { $sum: 1 },
        avgRat: { $avg: '$rating' },
      },
    },
  ]);

  if (stats.length > 0) {
    await Tour.findByIdAndUpdate(tourId, {
      ratingsAverage: stats[0].avgRat,
      ratingsQuantity: stats[0].numRevs,
    });
  }
};

module.exports = mongoose.model('Review', reviewSchema);
