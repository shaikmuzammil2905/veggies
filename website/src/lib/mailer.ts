import nodemailer from "nodemailer";

const smtpPort = Number(process.env.SMTP_PORT || 587);

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || "smtp.gmail.com",
  port: smtpPort,
  secure: smtpPort === 465,
  auth: {
    user: process.env.SMTP_USER || "theveggies92@gmail.com",
    pass: process.env.SMTP_PASS || "",
  },
});

export async function sendOtpEmail(to: string, otp: string) {
  const sender = process.env.SMTP_USER || "theveggies92@gmail.com";
  await transporter.sendMail({
    from: `"THE VEGGIES" <${sender}>`,
    replyTo: sender,
    to,
    subject: `THE VEGGIES Sign-In Code: ${otp}`,
    text: `Hello,\n\nYour THE VEGGIES verification code is ${otp}.\nThis code expires in 10 minutes.\n\nIf you did not request this, you can safely ignore this email.\n\n- THE VEGGIES Team`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 480px; margin: auto; padding: 24px; border: 1px solid #dce8cf; border-radius: 16px; background: #ffffff;">
        <h2 style="color: #28630e; margin-top: 0;">THE VEGGIES</h2>
        <p style="color: #1b2418; font-size: 14px;">Hello,</p>
        <p style="color: #1b2418; font-size: 14px;">Use this verification code to sign in to your THE VEGGIES account:</p>
        <div style="font-size: 28px; font-weight: bold; letter-spacing: 6px; background: #eff8e5; color: #28630e; padding: 14px; text-align: center; border-radius: 12px; margin: 18px 0;">
          ${otp}
        </div>
        <p style="color: #5c6b57; font-size: 13px;">This code is valid for 10 minutes.</p>
      </div>
    `,
  });
}

export async function sendResetPasswordEmail(to: string, resetUrl: string) {
  const sender = process.env.SMTP_USER || "theveggies92@gmail.com";
  await transporter.sendMail({
    from: `"THE VEGGIES" <${sender}>`,
    replyTo: sender,
    to,
    subject: "Reset your THE VEGGIES password",
    text: `Hello,\n\nWe received a request to reset your THE VEGGIES account password.\nOpen this link to set a new password (valid for 15 minutes):\n${resetUrl}\n\n- THE VEGGIES Team`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 480px; margin: auto; padding: 24px; border: 1px solid #dce8cf; border-radius: 16px; background: #ffffff;">
        <h2 style="color: #28630e; margin-top: 0;">THE VEGGIES</h2>
        <p style="color: #1b2418; font-size: 14px;">We received a request to reset your account password. Click below to set a new password:</p>
        <p style="text-align: center; margin: 24px 0;">
          <a href="${resetUrl}" style="background: #478d19; color: #ffffff; padding: 12px 24px; text-decoration: none; border-radius: 10px; font-weight: bold; display: inline-block;">
            Reset Password
          </a>
        </p>
        <p style="color: #5c6b57; font-size: 12px; word-break: break-all;">Link: ${resetUrl}</p>
        <p style="color: #5c6b57; font-size: 12px;">This link expires in 15 minutes.</p>
      </div>
    `,
  });
}
