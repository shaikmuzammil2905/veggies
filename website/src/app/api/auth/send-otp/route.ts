import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { sendOtpEmail } from "@/lib/mailer";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const cleanEmail = String(body.email || "").trim().toLowerCase();

    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return NextResponse.json(
        { error: "Please enter a valid email address." },
        { status: 400 }
      );
    }

    const otp = crypto.randomInt(100000, 999999).toString();
    const otpCodeHash = await bcrypt.hash(otp, 10);
    const otpExpiresAt = new Date(Date.now() + 10 * 60 * 1000);

    await prisma.user.upsert({
      where: { email: cleanEmail },
      update: { otpCodeHash, otpExpiresAt },
      create: {
        email: cleanEmail,
        name: cleanEmail.split("@")[0],
        otpCodeHash,
        otpExpiresAt,
      },
    });

    await sendOtpEmail(cleanEmail, otp);

    return NextResponse.json({
      ok: true,
      success: true,
      message: "OTP sent to your email inbox.",
    });
  } catch (error) {
    console.error("POST /api/auth/send-otp error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to send OTP email." },
      { status: 500 }
    );
  }
}
