import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import bcrypt from "bcryptjs";
import { SignJWT } from "jose";
import { prisma } from "@/lib/prisma";

function getOtpSecret(): Uint8Array {
  return new TextEncoder().encode(
    process.env.JWT_SECRET || "the-veggies-fallback-dev-secret-2026"
  );
}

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

    let dbStored = false;
    try {
      await prisma.otpVerification.deleteMany({ where: { mobile } });
      await prisma.otpVerification.create({
        data: {
          mobile,
          otpHash,
          expiresAt,
        },
      });
      dbStored = true;
    } catch (dbErr) {
      console.warn("OTP DB fallback (stateless challenge):", dbErr);
    }

    const otpToken = await new SignJWT({ mobile, otpHash })
      .setProtectedHeader({ alg: "HS256" })
      .setIssuedAt()
      .setExpirationTime("5m")
      .sign(getOtpSecret());

    console.log(`[OTP] Mobile: +91${mobile} | Code: ${otp}`);

    const canEchoDevOtp =
      !dbStored ||
      process.env.NODE_ENV !== "production" ||
      process.env.OTP_DEV_ECHO === "true";

    return NextResponse.json({
      ok: true,
      message: "OTP sent to +91 " + mobile,
      otpToken,
      ...(canEchoDevOtp ? { devOtp: otp } : {}),
    });
  } catch (error) {
    console.error("Send OTP error:", error);
    return NextResponse.json({ error: "Failed to send OTP." }, { status: 500 });
  }
}
