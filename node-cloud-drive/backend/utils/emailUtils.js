const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST,
  port: Number(process.env.EMAIL_PORT) || 587,
  secure: process.env.EMAIL_SECURE === 'true',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

const isEmailConfigured = () => {
  return (
    process.env.EMAIL_HOST &&
    process.env.EMAIL_PORT &&
    process.env.EMAIL_USER &&
    process.env.EMAIL_PASS &&
    process.env.EMAIL_FROM
  );
};

const sendRegistrationEmail = async (to, username) => {
  if (!isEmailConfigured()) {
    console.warn('Email configuration is missing. Registration email not sent.');
    return;
  }

  const mailOptions = {
    from: process.env.EMAIL_FROM,
    to,
    subject: 'Welcome to CloudDrive — Registration Successful',
    text: `Hi ${username},\n\nYour registration on CloudDrive is complete. You can now log in and start uploading files.\n\nThank you for joining us!\n\nBest,\nCloudDrive Team`,
    html: `
      <div style="font-family: Arial, sans-serif; color: #111;">
        <h2 style="color: #4f46e5;">Welcome to CloudDrive, ${username}!</h2>
        <p>Your registration on <strong>CloudDrive</strong> is now complete.</p>
        <p>You can now log in and start uploading your files securely.</p>
        <p style="margin-top: 24px;">Thank you for joining us.</p>
        <p style="color: #6b7280;">— The CloudDrive Team</p>
      </div>
    `,
  };

  await transporter.sendMail(mailOptions);
};

module.exports = { sendRegistrationEmail, isEmailConfigured };
