const Tour = require('../models/tourModel');
const AppError = require('../util/appError');
const Booking = require('../models/bookingModel');

exports.getOverview = async (req, res) => {
  const tours = await Tour.find();
  res.status(200).render('overview', {
    pageTitle: 'Exciting tours for adventurous people',
    tours,
  });
};
exports.getTour = async (req, res) => {
  const tour = await Tour.findById(req.params.id).populate({
    path: 'reviews',
    fields: 'review rating user',
  });
  if (!tour) {
    throw new AppError('there is no tour with this id', 404);
  }
  res.status(200).render('tour', {
    pageTitle: `${tour.name} tour`,
    tour,
  });
};

exports.getLoginForm = (req, res, next) => {
  res.status(200).render('login', {
    pageTitle: 'log into your account',
  });
};

exports.getMe = (req, res) => {
  res.status(200).render('account', {
    pageTitle: `${req.user.name}`,
    user: req.user,
  });
};

exports.getMyTours = async (req, res, next) => {
  const bookings = await Booking.find({
    user: req.user._id,
  });
  const toursIds = bookings.map((booking) => booking.tour._id);
  const tours = await Tour.find({
    _id: { $in: toursIds },
  });

  res.status(200).render('overview', {
    pageTitle: `${req.user.name} tours`,
    tours,
  });
};
