const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
const Tour = require('../models/tourModel');
const Booking = require('../models/bookingModel');
const factoryController = require('./factoryController');

exports.getCheckoutSession = async (req, res, next) => {
  //1) get current booked tour
  const tour = await Tour.findById(req.params.tourId);

  //2) create checkout session
  const session = await stripe.checkout.sessions.create({
    allowed_payment_method_types: ['card'],
    mode: 'payment',
    success_url: `${req.protocol}://${req.get('host')}/?tour=${tour._id}&user=${req.user._id}&price=${tour.price}`,
    cancel_url: `${req.protocol}://${req.get('host')}/tours/${req.params.tourId}`,
    customer_email: req.user.email,
    client_reference_id: req.params.tourId,
    line_items: [
      {
        price_data: {
          currency: 'usd',
          product_data: {
            name: `${tour.name} tour`,
            description: tour.summary,
            images: [`https://www.natours.dev/img/tours/${tour.imageCover}`],
          },
          unit_amount: tour.price * 100,
        },
        quantity: 1,
      },
    ],
  });

  //3)send session as a response

  res.status(200).json({
    status: 'success',
    session,
  });
};

exports.createBooking = async (req, res, next) => {
  const { tour, user, price } = req.query;
  if (!tour && !user && !price) return next();
  await Booking.create({
    tour,
    price,
    user,
  });
  res.redirect('/');
};

exports.getBookings = factoryController.findMany('Booking');
exports.getBookingById = factoryController.findOne('Booking');
exports.createBooking = factoryController.createOne('Booking');
exports.deleteBooking = factoryController.deleteOne('Booking');
exports.updateBooking = factoryController.updateOne('Booking');
