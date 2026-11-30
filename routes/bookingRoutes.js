const express = require('express');
const bookingController = require('../controllers/bookingController');
const authController = require('../controllers/authController');

const router = express.Router();

router.use(authController.protect);

router.get('/checkout-session/:tourId', bookingController.getCheckoutSession);

router.use(
  authController.protect,
  authController.restrictTo('admin', 'lead-guide'),
);

router
  .route('/')
  .get(bookingController.getBookings)
  .post(bookingController.createBookingAdmin);

router
  .route('/:id')
  .get(bookingController.getBookingById)
  .patch(bookingController.updateBooking)
  .delete(bookingController.deleteBooking);

module.exports = router;
