const mongoose = require('mongoose');

const dbUrl = process.env.DATABASE;
// mongoose.connect(dbUrl);
module.exports = async function connectToDataBase() {
  await mongoose.connect(dbUrl);
  console.log('connected to the db');
};
