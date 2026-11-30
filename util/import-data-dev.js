const mongoose = require('mongoose');
const path = require('path');
const fs = require('fs');
require('dotenv').config();
const Tour = require('../models/tourModel');
const User = require('../models/userModel');
const Review = require('../models/reviewModel');

const rootDir = path.dirname(require.main.filename);
const psTours = path.join(rootDir, '..', 'dev-data', 'data', 'tours.json');
const psUsers = path.join(rootDir, '..', 'dev-data', 'data', 'users.json');
const psReviews = path.join(rootDir, '..', 'dev-data', 'data', 'reviews.json');

const database = process.env.DATABASE;
const tours = JSON.parse(fs.readFileSync(psTours, 'utf-8'));
const users = JSON.parse(fs.readFileSync(psUsers, 'utf-8'));
const reviews = JSON.parse(fs.readFileSync(psReviews, 'utf-8'));

async function importData() {
  try {
    await mongoose.connect(database);
    await Tour.create(tours);
    await User.create(users);
    await Review.create(reviews);

    console.log('successfuly created');
  } catch (err) {
    console.log(err);
  }
  process.exit();
}

async function deleteData() {
  try {
    await mongoose.connect(database);
    await Tour.deleteMany();
    await User.deleteMany();
    await Review.deleteMany();
    console.log('successfuly deleted');
  } catch (err) {
    console.log(err);
  }
  process.exit();
}

if (process.argv[2] === '--import') {
  importData();
}
if (process.argv[2] === '--delete') {
  deleteData();
}
