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
    to,
    subject: "Your THE VEGGIES Email Verification OTP",
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 480px; margin: auto; padding: 24px; border: 1px solid #dce8cf; border-radius: 16px; background: #ffffff;">
        <h2 style="color: #28630e; margin-top: 0;">THE VEGGIES</h2>
        <p style="color: #1b2418;">Use the following One-Time Password (OTP) to sign in and verify your email address:</p>
        <div style="font-size: 30px; font-weight: bold; letter-spacing: 8px; background: #eff8e5; color: #28630e; padding: 16px; text-align: center; border-radius: 12px; margin: 18px 0;">
          ${otp}
        </div>
        <p style="color: #5c6b57; font-size: 13px;">This OTP is valid for 10 minutes. Do not share it with anyone.</p>
      </div>
    `,
  });
}

export async function sendResetPasswordEmail(to: string, resetUrl: string) {
  const sender = process.env.SMTP_USER || "theveggies92@gmail.com";
  await transporter.sendMail({
    from: `"THE VEGGIES" <${sender}>`,
    to,
    subject: "Reset Your THE VEGGIES Password",
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 480px; margin: auto; padding: 24px; border: 1px solid #dce8cf; border-radius: 16px; background: #ffffff;">
        <h2 style="color: #28630e; margin-top: 0;">Reset Password — THE VEGGIES</h2>
        <p style="color: #1b2418;">We received a request to reset your account password. Click the button below to set a new password:</p>
        <p style="text-align: center; margin: 24px 0;">
          <a href="${resetUrl}" style="background: #478d19; color: #ffffff; padding: 12px 24px; text-decoration: none; border-radius: 10px; font-weight: bold; display: inline-block;">
            Reset Password
          </a>
        </p>
        <p style="color: #5c6b57; font-size: 12px; word-break: break-all;">Or copy this link: ${resetUrl}</p>
        <p style="color: #5c6b57; font-size: 12px;">This link expires in 15 minutes.</p>
      </div>
    `,
  });
}
