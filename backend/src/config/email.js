const nodemailer = require('nodemailer');

let transporter;

async function initMailer() {
  if (process.env.SMTP_HOST && process.env.SMTP_USER) {
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT) || 587,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
  } else {
    const testAccount = await nodemailer.createTestAccount();
    transporter = nodemailer.createTransport({
      host: 'smtp.ethereal.email',
      port: 587,
      secure: false,
      auth: {
        user: testAccount.user,
        pass: testAccount.pass,
      },
    });
    console.log(`Ethereal SMTP initialized. User: ${testAccount.user}`);
  }
}

function getMailer() {
  if (!transporter) {
    throw new Error('Mailer transporter has not been initialized yet.');
  }
  return transporter;
}

module.exports = { initMailer, getMailer };