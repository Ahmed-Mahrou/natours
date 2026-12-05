const express = require('express');
const path = require('path');
const cookieParser = require('cookie-parser');
const compression = require('compression');
require('dotenv').config();
const { rateLimit, ipKeyGenerator } = require('express-rate-limit');
const helmet = require('helmet');
const mongoSenitize = require('express-mongo-sanitize');
const xss = require('xss-clean');
const hpp = require('hpp');
const cors = require('cors');
const viewRoutes = require('./routes/viewRoutes');
const tourRoutes = require('./routes/tourRoutes');
const userRoutes = require('./routes/userRoutes');
const reviewRoutes = require('./routes/reviewRoutes');
const bookingRoutes = require('./routes/bookingRoutes');
const connectToDatabase = require('./util/database');
const AppError = require('./util/appError');
const errorHandler = require('./controllers/error');

const port = process.env.PORT;
const app = express();
app.set('trust proxy', 1);

//setting teplete engine to pug
app.set('view engine', 'pug');
app.set('views', path.join(__dirname, 'views'));

const corsOptions = {
  origin: 'https://natours-sooty-ten.vercel.app', // no trailing slash!
  methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true, // only needed if you use cookies (e.g. JWT in a cookie)
};

// Must come BEFORE your routes
app.use(cors(corsOptions));

//helmet is using for adding http headers for security
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        scriptSrc: [
          "'self'",
          'https://cdn.jsdelivr.net',
          'https://js.stripe.com',
          'https://dist.stripe.com', // Added
        ],

        connectSrc: [
          "'self'",
          'https://cdn.jsdelivr.net',
          'https://api.stripe.com',
        ],

        frameSrc: [
          "'self'",
          'https://js.stripe.com',
          'https://hooks.stripe.com',
        ],
      },
    },
  }),
);
//limit number of requests
const limiter = rateLimit({
  max: 100,
  windowMs: 60 * 60 * 1000,
  message: {
    status: 'fail',
    message: 'Too many requests. Please try again later.',
  },
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  keyGenerator: (req) => ipKeyGenerator(req.headers['x-real-ip'] || req.ip),
  // skipSuccessfulRequests: true,
});
app.use('/api', limiter);

//useful for req.query for gte-gt-lt-lte
app.set('query parser', 'extended');
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());

app.use((req, res, next) => {
  Object.defineProperty(req, 'query', {
    value: req.query,
    writable: true,
    configurable: true,
    enumerable: true,
  });

  next();
});

app.use(mongoSenitize());
app.use(xss());
app.use(
  hpp({
    whitelist: [
      'duration',
      'maxGroupSize',
      'difficulty',
      'price',
      'ratingsQuantity',
      'ratingsAverage',
    ],
  }),
);

app.use(compression());

app.use(express.static(path.join(__dirname, 'public')));

app.use(viewRoutes);
app.use('/api/v1/tours', tourRoutes);
app.use('/api/v1/users', userRoutes);
app.use('/api/v1/reviews', reviewRoutes);
app.use('/api/v1/booking', bookingRoutes);
app.use((req, res, next) => {
  const err = new AppError(
    `can't find ${req.originalUrl} on this server!`,
    404,
  );

  next(err);
});

app.use(errorHandler);

async function startServer() {
  try {
    await connectToDatabase();
    app.listen(port, '0.0.0.0', () => {
      console.log(`App running on port ${port}`);
    });
  } catch (err) {
    console.log(err);
    process.exit(1);
  }
}
startServer();
