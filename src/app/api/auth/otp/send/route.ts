import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const rawMobile = String(body.mobile || "").replace(/\D/g, "");
    const mobile = rawMobile.slice(-10);

    if (!/^[6-9]\d{9}$/.test(mobile)) {
      return NextResponse.json(
        { error: "Please enter a valid 10-digit Indian mobile number." },
        { status: 400 }
      );
    }

    const otp = String(crypto.randomInt(100000, 999999));
    const otpHash = await bcrypt.hash(otp, 8);
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000);

    await prisma.otpVerification.deleteMany({ where: { mobile } });
    await prisma.otpVerification.create({
      data: {
        mobile,
        otpHash,
        expiresAt,
      },
    });

    // In production, integrate SMS gateway (Twilio / MSG91) here.
    console.log(`[OTP] Mobile: +91${mobile} | Code: ${otp}`);

    const canEchoDevOtp =
      process.env.NODE_ENV !== "production" && process.env.OTP_DEV_ECHO === "true";

    return NextResponse.json({
      ok: true,
      message: "OTP sent to +91 " + mobile,
      ...(canEchoDevOtp ? { devOtp: otp } : {}),
    });
  } catch (error) {
    console.error("Send OTP error:", error);
    return NextResponse.json({ error: "Failed to send OTP." }, { status: 500 });
  }
}
