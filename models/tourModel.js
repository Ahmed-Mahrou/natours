const mongoose = require('mongoose');
const slugify = require('slugify');
// const User = require('./user');
// const validator = require('validator');
/** @type {import("mongoose").SchemaDefinition} */

const tourSchemaDefination = {
  name: {
    type: String,
    required: [true, 'A tour must have a name'],
    unique: true,
    trim: true,
    minLength: [10, 'the name must be more than or equal 10 characters'],
    maxLength: [40, 'the name must be less than or equal 40 characters'],
  },
  slug: String,
  duration: {
    type: Number,
    required: [true, 'A tour must have a duration'],
  },
  maxGroupSize: {
    type: Number,
    required: [true, 'A tour must have a group size'],
  },
  difficulty: {
    type: String,
    required: [true, 'A tour must have a difficulty'],
    enum: {
      values: ['easy', 'medium', 'difficult'],
      message: 'difficulty must be either: easy,medium,difficult',
    },
  },
  ratingsAverage: {
    type: Number,
    default: 4.5,
    min: [1, 'Rating must be above 1'],
    max: [5, 'Rating must be below 5'],
  },
  ratingsQuantity: {
    type: Number,
    default: 0,
  },
  price: {
    type: Number,
    required: [true, 'A tour must have a price'],
  },
  priceDiscount: {
    type: Number,
    validate: {
      validator: function (val) {
        // this kew word only works on create or save
        return val < this.price;
      },
      message: 'Price discount ({VALUE}) must be less than price',
    },
  },
  summary: {
    type: String,
    trim: true,
    required: [true, 'A tour must have a description'],
  },
  description: {
    type: String,
    trim: true,
  },
  imageCover: {
    type: String,
    required: [true, 'A tour must have a cover image'],
  },
  images: [String],
  createdAt: {
    type: Date,
    default: Date.now(),
    select: false,
  },
  startDates: [Date],
  secretTour: {
    type: Boolean,
    default: false,
  },
  startLocation: {
    //GeoJSON or Geospatial json for locations must contain at least two properties
    type: {
      type: String,
      default: 'Point',
      enum: ['Point'],
    },
    coordinates: [Number],
    address: String,
    description: String,
  },
  locations: [
    {
      type: {
        type: String,
        default: 'Point',
        enum: ['Point'],
      },
      coordinates: [Number],
      address: String,
      description: String,
      day: Number,
    },
  ],
  guides: [
    {
      type: mongoose.Schema.ObjectId,
      ref: 'User',
    },
  ],
};
const tourSchema = new mongoose.Schema(tourSchemaDefination, {
  toJSON: { virtuals: true },
  toObject: { virtuals: true },
});

// tourSchema.index({ ratingsAverage: 1 });
// tourSchema.index({ price: 1 });
tourSchema.index({ startLocation: '2dsphere' });

//virtual properties

tourSchema.virtual('durationWeeks').get(function () {
  return this.duration / 7;
});

tourSchema.virtual('reviews', {
  ref: 'Review',
  foreignField: 'tour',
  localField: '_id',
});

tourSchema.virtual('booking', {
  ref: 'Booking',
  foreignField: 'tour',
  localField: '_id',
});

//document middleware

tourSchema.pre('save', function () {
  this.slug = slugify(this.name, { lower: true });
});

// How to embede documents

// tourSchema.pre('save', async function () {
//   const guidesPromises = this.guides.map(async (id) => await User.findById(id));
//   this.guides = Promise.all(guidesPromises);
// });

tourSchema.pre(/^find/, function () {
  this.find({ secretTour: { $ne: true } });
  this.start = Date.now(); //will be saved in query object
});

tourSchema.pre(/^find/, function () {
  this.populate({
    path: 'guides',
    select: '-__v -changePasswordAt',
  });
});

// tourSchema.post(/^find/, function (docs, next) {
//   console.log(
//     `this query is executed in ${Date.now() - this.start} milliseconds`,
//   );
//   next();
// });
tourSchema.pre('aggregate', function () {
  this.pipeline().unshift({ $match: { secretTour: { $ne: true } } });
});

// tourSchema.pre('save', function () {
//   console.log(this.name, 'two executed');
// });

// tourSchema.post('save', function (doc, next) {
//   console.log(doc.name, 'three executed');
//   next();
// });
// tourSchema.post('save', function (doc, next) {
//   console.log(doc.name, 'four executed');
//   next();
// });

module.exports = mongoose.model('Tour', tourSchema);
