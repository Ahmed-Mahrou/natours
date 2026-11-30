const path = require('path');

module.exports = {
  mode: 'production',

  entry: {
    logout: './public/js/logout.js',
    login: './public/js/login.js',
    stripe: './public/js/stripe.js',
    updateUserData: './public/js/updateUserData.js',
  },

  output: {
    filename: '[name].bundle.js',
    path: path.resolve(__dirname, 'public/dist'),
    clean: true,
  },
};
