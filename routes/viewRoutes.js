const express = require('express');
const viewController = require('../controllers/viewController');
const authController = require('../controllers/authController');
const bookingController = require('../controllers/bookingController');

const router = express.Router();

router.get('/me', authController.protect, viewController.getMe);

router.get(
  '/',
  bookingController.createBooking,
  authController.isLoggedIn,
  viewController.getOverview,
);
router.get('/tours/:id', authController.isLoggedIn, viewController.getTour);
router.get('/login', authController.isLoggedIn, viewController.getLoginForm);
router.get(
  '/my-tours',
  authController.isLoggedIn,
  authController.protect,
  viewController.getMyTours,
);

module.exports = router;
