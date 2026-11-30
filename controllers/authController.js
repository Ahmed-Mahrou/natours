const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const User = require('../models/userModel');
const AppError = require('../util/appError');
const Email = require('../util/email');

const signToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN,
  });

const createSendToken = (user, statusCode, res) => {
  const token = signToken(user._id);
  res.cookie('jwt', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: process.env.COOKIE_JWT_EXPIRES_IN * 24 * 60 * 60 * 1000,
  });
  user.password = undefined;
  user.loginAttepmts = undefined;
  res.status(statusCode).json({
    status: 'success',
    token,
    data: {
      user,
    },
  });
};

exports.signup = async (req, res, next) => {
  const newUser = await User.create({
    name: req.body.name,
    email: req.body.email,
    password: req.body.password,
    confirmPassword: req.body.confirmPassword,
  });
  const url = `${req.protocol}://${req.get('host')}/me`;
  await new Email(newUser, url).sendWelcome();
  createSendToken(newUser, 201, res);
};

exports.login = async (req, res, next) => {
  const { email, password } = req.body;
  if (!email || !password) {
    throw new AppError('please provide an email and password', 400);
  }
  const user = await User.findOne({ email })
    .select('+password')
    .select('+loginAttepmts')
    .select('+loginAgainAfter');
  if (!user) {
    throw new AppError('email or password is incorrct', 400);
  }
  if (user.loginAgainAfter > Date.now()) {
    throw new AppError(
      `you have many login failed, please login again after ${Math.ceil((user.loginAgainAfter - Date.now()) / 1000 / 60)} min `,
      401,
    );
  }
  if (user.loginAttepmts >= 9) {
    user.loginAgainAfter = new Date(Date.now() + 60 * 60 * 1000);
    user.loginAttepmts = 0;
    await user.save({ validateBeforeSave: false });
    throw new AppError(
      'you have many login failed, please login again after 60min',
      401,
    );
  }
  if (!(await user.correctPassword(password, user.password))) {
    user.loginAttepmts += 1;
    await user.save({ validateBeforeSave: false });
    throw new AppError('email or password is incorrct', 401);
  }
  user.loginAttepmts = 0;
  user.loginAgainAfter = undefined;
  await user.save({ validateBeforeSave: false });

  createSendToken(user, 200, res);
};

exports.isLoggedIn = async (req, res, next) => {
  if (req.cookies.jwt) {
    if (!req.cookies.jwt) {
      return next();
    }
    let decoded;
    try {
      decoded = jwt.verify(req.cookies.jwt, process.env.JWT_SECRET);
    } catch (err) {
      return next();
    }
    const currentUser = await User.findById(decoded.id);
    if (!currentUser) {
      return next();
    }
    if (currentUser.changePasswordAfter(decoded.iat)) {
      return next();
    }
    res.locals.user = currentUser;
    return next();
  }
  next();
};

exports.protect = async (req, res, next) => {
  // 1. Get token and check if it is there
  let token;

  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer')
  ) {
    token = req.headers.authorization.split(' ')[1];
  } else if (req.cookies.jwt) {
    token = req.cookies.jwt;
  }

  if (!token) {
    throw new AppError(
      'You are not logged in! Please login to get access',
      401,
    );
  }

  // 2. Verify token
  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET); //jwt.verify will return a jwt payload
  } catch (err) {
    throw new AppError('Invalid or expired token', 401);
  }

  // 3. Check if user still exists
  const currentUser = await User.findById(decoded.id);

  if (!currentUser) {
    throw new AppError(
      'The user belonging to this token no longer exists',
      401,
    );
  }

  //4. check if user chages password
  if (currentUser.changePasswordAfter(decoded.iat)) {
    throw new AppError(
      'you changed your password recently please login again',
      401,
    );
  }
  // 5. Grant access
  req.user = currentUser;
  next();
};

exports.restrictTo = function (...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      throw new AppError(
        "You don't have a permission to perform this action",
        403,
      );
    }
    next();
  };
};

exports.forgetPassword = async (req, res, next) => {
  //1. get user based on posted email
  const user = await User.findOne({ email: req.body.email });
  if (!user) {
    throw new AppError('there is no user with this email address', 404);
  }
  //2. generate a random token
  const resetToken = user.createPasswordResetToken();
  await user.save({ validateBeforeSave: false });
  //3. send it to the user's email
  const resetUrl = `${req.protocol}://${req.get('host')}/api/v1/users/resetPassword/${resetToken}`;
  try {
    await new Email(user, resetUrl).resetPassword();
    res.status(200).json({
      status: 'success',
      message: 'token sent to email',
    });
  } catch (err) {
    console.log(err);
    user.passwordResetToken = undefined;
    user.passwordResetExpires = undefined;
    await user.save({ validateBeforeSave: false });
    return next(
      new AppError('There was an error sending the email,try again later', 500),
    );
  }
};

exports.resetPassword = async (req, res, next) => {
  //1. get user based on token

  const hashedToken = crypto
    .createHash('sha256')
    .update(req.params.token)
    .digest('hex');
  const user = await User.findOne({
    passwordResetToken: hashedToken,
    passwordResetExpires: { $gt: Date.now() },
  });

  //2. if token hasn't expired and there is a user set new password
  if (!user) {
    throw new AppError('invalid or expired token', 400);
  }
  user.password = req.body.password;
  user.confirmPassword = req.body.confirmPassword;
  user.passwordResetToken = undefined;
  user.passwordResetExpires = undefined;
  await user.save();
  //3. update changePasswordAt
  //4. log the user in
  createSendToken(user, 200, res);
};

exports.changePassword = async (req, res, next) => {
  const user = await User.findById(req.user._id).select('+password');
  const isCorrect = await user.correctPassword(
    req.body.oldPassword,
    user.password,
  );
  if (!isCorrect) {
    throw new AppError('old password is inncorrect', 401);
  }
  user.password = req.body.newPassword;
  user.confirmPassword = req.body.confirmNewPassword;
  await user.save();
  createSendToken(user, 200, res);
};

exports.logout = (req, res, next) => {
  res.clearCookie('jwt', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/',
  });
  res.status(200).json({
    status: 'success',
    message: 'logged out successfuly',
  });
};
