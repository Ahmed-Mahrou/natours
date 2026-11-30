const Review = require('../models/reviewModel');
const AppError = require('../util/appError');
const factoryController = require('./factoryController');

exports.autherizeReview = async (req, res, next) => {
  const review = await Review.findById(req.params.id);
  if (!review) {
    throw new AppError('invalid id please inter valid review id', 404);
  }
  if (
    review.user._id.toString() !== req.user._id.toString() &&
    req.user.role !== 'admin'
  ) {
    throw new AppError("this review dosen't belong to this user", 403);
  }
  next();
};

exports.setTour = (req, res, next) => {
  if (!req.body.tour) req.body.tour = req.params.tourId;
  req.body.user = req.user._id;
  next();
};

exports.getReviews = factoryController.findMany(Review);

exports.getReviewById = factoryController.findOne(Review);

exports.createReview = factoryController.createOne(Review);

exports.updateReview = factoryController.updateOne(Review);

exports.deleteReview = factoryController.deleteOne(Review);
