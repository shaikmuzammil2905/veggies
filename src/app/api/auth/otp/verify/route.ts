import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { setSessionCookie } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const mobile = String(body.mobile || "").replace(/\D/g, "").slice(-10);
    const otp = String(body.otp || "").trim();

    if (!/^[6-9]\d{9}$/.test(mobile) || !/^\d{6}$/.test(otp)) {
      return NextResponse.json(
        { error: "Valid mobile number and 6-digit OTP are required." },
        { status: 400 }
      );
    }

    const record = await prisma.otpVerification.findFirst({
      where: { mobile, verified: false },
      orderBy: { createdAt: "desc" },
    });

    if (!record) {
      return NextResponse.json(
        { error: "No active OTP found. Please request a new OTP." },
        { status: 400 }
      );
    }

    if (record.expiresAt < new Date()) {
      return NextResponse.json(
        { error: "OTP has expired. Please request a new one." },
        { status: 400 }
      );
    }

    if (record.attempts >= 5) {
      return NextResponse.json(
        { error: "Too many failed attempts. Please request a new OTP." },
        { status: 429 }
      );
    }

    const isMatch = await bcrypt.compare(otp, record.otpHash);
    if (!isMatch) {
      await prisma.otpVerification.update({
        where: { id: record.id },
        data: { attempts: { increment: 1 } },
      });
      return NextResponse.json({ error: "Invalid OTP." }, { status: 400 });
    }

    await prisma.otpVerification.update({
      where: { id: record.id },
      data: { verified: true },
    });

    const user = await prisma.user.findUnique({
      where: { mobile },
      include: { businessProfile: true, addresses: true },
    });

    if (!user) {
      return NextResponse.json({
        ok: true,
        needsRegistration: true,
        mobile,
      });
    }

    if (user.isBlocked) {
      return NextResponse.json(
        { error: "Your account has been blocked. Contact support." },
        { status: 403 }
      );
    }

    await setSessionCookie({
      userId: user.id,
      role: user.role,
      accountType: user.accountType,
    });

    return NextResponse.json({
      ok: true,
      needsRegistration: false,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        mobile: user.mobile,
        accountType: user.accountType,
        role: user.role,
        businessStatus: user.businessStatus,
      },
    });
  } catch (error) {
    console.error("Verify OTP error:", error);
    return NextResponse.json({ error: "OTP verification failed." }, { status: 500 });
  }
}
