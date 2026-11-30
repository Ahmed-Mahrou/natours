const nodemailer = require('nodemailer');
const { Resend } = require('resend');
const pug = require('pug');
const htmlToText = require('html-to-text');
const path = require('path');

let resend;

const getResend = () => {
  if (!resend) {
    resend = new Resend(process.env.RESEND_API_KEY);
  }

  return resend;
};

module.exports = class Email {
  constructor(user, url) {
    this.to = user.email;
    this.firstName = user.name.split(' ')[0];

    this.from =
      process.env.NODE_ENV === 'production'
        ? process.env.EMAIL_FROM
        : process.env.MAILTRAP_FROM;

    this.url = url;
  }

  newTransporter() {
    return nodemailer.createTransport({
      host: process.env.MAILTRAP_HOST,
      port: Number(process.env.MAILTRAP_PORT),
      auth: {
        user: process.env.MAILTRAP_USERNAME,
        pass: process.env.MAILTRAP_PASSWORD,
      },
    });
  }

  async send(template, subject) {
    // 1) Render HTML
    const html = pug.renderFile(
      path.join(__dirname, '..', 'views', 'emails', template),
      {
        firstName: this.firstName,
        url: this.url,
        subject,
      },
    );

    // 2) Prepare email options
    const emailOptions = {
      from: this.from,
      to: this.to,
      subject,
      html,
      text: htmlToText.convert(html),
    };

    // 3) Choose email provider
    if (process.env.NODE_ENV === 'production') {
      const { data, error } = await getResend().emails.send(emailOptions);

      if (error) {
        throw new Error(error.message);
      }

      return data;
    }

    // Development: Mailtrap + Nodemailer
    const transporter = this.newTransporter();

    return await transporter.sendMail(emailOptions);
  }

  async sendWelcome() {
    await this.send('welcome.pug', 'Welcome to Natours Family');
  }

  async resetPassword() {
    await this.send('passwordReset.pug', 'Reset Password');
  }
};

// const nodemailer = require('nodemailer');
// const pug = require('pug');
// const htmlToText = require('html-to-text');
// const path = require('path');

// module.exports = class Email {
//   constructor(user, url) {
//     this.to = user.email;
//     this.firstName = user.name.split(' ')[0];
//     this.from = `Ahmed Mahrous ${process.env.EMAIL_FROM}`;
//     this.url = url;
//   }

//   newTransporter() {
//     if (process.env.NODE_ENV === 'production') {
//       return 1;
//     }
//     return nodemailer.createTransport({
//       host: process.env.EMAIL_HOST,
//       port: process.env.EMAIL_PORT,
//       auth: {
//         user: process.env.EMAIL_USERNAME,
//         pass: process.env.EMAIL_PASSWORD,
//       },
//     });
//   }

//   async send(template, subject) {
//     const html = pug.renderFile(
//       path.join(__dirname, '..', 'views', 'emails', template),
//       {
//         firstName: this.firstName,
//         url: this.url,
//         subject,
//       },
//     );
//     const emailOptions = {
//       to: this.to,
//       from: this.from,
//       subject,
//       html,
//       text: htmlToText.convert(html),
//     };
//     await this.newTransporter().sendMail(emailOptions);
//   }

//   async sendWelcome() {
//     await this.send('welcome.pug', 'welcome to natours family');
//   }

//   async resetPassword() {
//     await this.send('passwordReset.pug', 'Reset Password');
//   }
// };
