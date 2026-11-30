const AppError = require('../util/appError');

function hanldeCastError(err) {
  const message = `invalid ${err.path} : ${err.value}`;
  return new AppError(message, 400);
}
function handleDuplicateError(err) {
  const fields = Object.keys(err.keyPattern || err.keyValue || {}).join(',');
  const message = `Duplicate value for: ${fields}. Please use another value.`;
  return new AppError(message, 409);
}
function handleValidationError(err) {
  const errors = Object.values(err.errors).map((el) => el.message);

  const message = `Invalid input data. ${errors.join('. ')}`;

  return new AppError(message, 400);
}

function sendErrDev(err, req, res) {
  if (req.originalUrl.startsWith('/api')) {
    res.status(err.statusCode).json({
      status: err.status,
      err: err,
      message: err.message,
      stack: err.stack,
    });
  } else {
    res.status(err.statusCode).render('error', {
      pageTitle: 'some thing went wrong',
      msg: err.message,
    });
  }
}

function sendErrProd(err, req, res) {
  if (req.originalUrl.startsWith('/api')) {
    if (err.isOperational) {
      return res.status(err.statusCode).json({
        status: err.status,
        message: err.message,
      });
    }
    console.error('Error 💥', err);
    return res.status(500).json({
      status: 'error',
      message: 'Some thing went wrong',
    });
  }

  if (err.isOperational) {
    res.status(err.statusCode).render('error', {
      pageTitle: 'some thing went wrong',
      msg: err.message,
    });
  } else {
    console.error('Error 💥', err);
    res.status(500).render('error', {
      pageTitle: 'some thing went wrong',
      msg: 'please try again later',
    });
  }
}

module.exports = (err, req, res, next) => {
  err.statusCode = err.statusCode || 500;
  err.status = err.status || 'error';

  if (process.env.NODE_ENV === 'development') {
    sendErrDev(err, req, res);
  } else if (process.env.NODE_ENV === 'production') {
    if (err.name === 'CastError') {
      err = hanldeCastError(err);
    }
    if (err.code === 11000) {
      err = handleDuplicateError(err);
    }
    if (err.name === 'ValidationError') {
      err = handleValidationError(err);
    }
    sendErrProd(err, req, res);
  }
};
