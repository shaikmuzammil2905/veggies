import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { setSessionCookie } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const cleanEmail = String(body.email || "").trim().toLowerCase();
    const otp = String(body.otp || "").trim();

    if (!cleanEmail || !/^\d{6}$/.test(otp)) {
      return NextResponse.json(
        { error: "Valid email and 6-digit OTP are required." },
        { status: 400 }
      );
    }

    const user = await prisma.user.findUnique({ where: { email: cleanEmail } });
    if (!user || !user.otpCodeHash || !user.otpExpiresAt) {
      return NextResponse.json(
        { error: "OTP not found. Please request a new OTP." },
        { status: 400 }
      );
    }

    if (new Date() > user.otpExpiresAt) {
      return NextResponse.json(
        { error: "OTP expired. Please request a new one." },
        { status: 400 }
      );
    }

    if (user.isBlocked) {
      return NextResponse.json(
        { error: "Your account is blocked. Please contact support." },
        { status: 403 }
      );
    }

    const valid = await bcrypt.compare(otp, user.otpCodeHash);
    if (!valid) {
      return NextResponse.json({ error: "Invalid OTP." }, { status: 400 });
    }

    const updatedUser = await prisma.user.update({
      where: { id: user.id },
      data: {
        emailVerified: true,
        otpCodeHash: null,
        otpExpiresAt: null,
      },
    });

    const token = await setSessionCookie({
      userId: updatedUser.id,
      role: updatedUser.role,
      accountType: updatedUser.accountType,
    });

    return NextResponse.json({
      ok: true,
      success: true,
      token,
      user: {
        id: updatedUser.id,
        name: updatedUser.name,
        email: updatedUser.email,
        mobile: updatedUser.mobile,
        accountType: updatedUser.accountType,
        role: updatedUser.role,
        businessStatus: updatedUser.businessStatus,
      },
    });
  } catch (error) {
    console.error("POST /api/auth/verify-otp error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "OTP verification failed." },
      { status: 500 }
    );
  }
}
