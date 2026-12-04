const nodemailer = require('nodemailer');
const pug = require('pug');
const htmlToText = require('html-to-text');
const path = require('path');

let transporter;

const getTransporter = () => {
  if (transporter) return transporter;

  if (process.env.NODE_ENV === 'production') {
    transporter = nodemailer.createTransport({
      host: process.env.BREVO_SMTP_HOST,
      port: Number(process.env.BREVO_SMTP_PORT),
      secure: false,
      requireTLS: true,
      auth: {
        user: process.env.BREVO_SMTP_USER,
        pass: process.env.BREVO_SMTP_KEY,
      },
    });
  } else {
    transporter = nodemailer.createTransport({
      host: process.env.MAILTRAP_EMAIL_HOST,
      port: Number(process.env.MAILTRAP_EMAIL_PORT),
      auth: {
        user: process.env.MAILTRAP_EMAIL_USERNAME,
        pass: process.env.MAILTRAP_EMAIL_PASSWORD,
      },
    });
  }

  return transporter;
};

module.exports = class Email {
  constructor(user, url) {
    this.to = user.email;
    this.firstName = user.name.split(' ')[0];
    this.url = url;
    // In production EMAIL_FROM must be a sender/domain verified in Brevo
    this.from = process.env.EMAIL_FROM;
  }

  async send(template, subject) {
    const html = pug.renderFile(path.join(__dirname, '..', 'views', template), {
      firstName: this.firstName,
      url: this.url,
      subject,
    });

    const emailOptions = {
      to: this.to,
      from: this.from,
      subject,
      html,
      text: htmlToText.convert(html),
    };

    await getTransporter().sendMail(emailOptions);
  }

  async sendWelcome() {
    await this.send('emails/welcome.pug', 'Welcome to the Mahrous Agency');
  }

  async resetPassword() {
    await this.send('emails/passwordReset.pug', 'Reset your password');
  }

  async verificationEmail() {
    await this.send('confirmEmail.pug', 'confirm your email');
  }

  static async verifyEmailConnection() {
    return getTransporter().verify();
  }
};

// to verify email in terminal we use

// node -e "require('dotenv').config(); const Email = require('./src/services/emailService'); Email.verifyEmailConnection().then(() => console.log('SMTP connection verified')).catch((err) => { console.error('SMTP verification failed:', err.message); process.exitCode = 1; });"
