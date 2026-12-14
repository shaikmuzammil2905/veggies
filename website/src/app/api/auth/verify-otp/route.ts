import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { jwtVerify } from "jose";
import { prisma } from "@/lib/prisma";
import { DEMO_USERS, setSessionCookie } from "@/lib/auth";

export const dynamic = "force-dynamic";

function getSecret(): Uint8Array {
  return new TextEncoder().encode(
    process.env.JWT_SECRET || "the-veggies-fallback-dev-secret-2026"
  );
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const cleanEmail = String(body.email || "").trim().toLowerCase();
    const otp = String(body.otp || "").trim();
    const otpToken = String(body.otpToken || "");

    if (!cleanEmail || !/^\d{6}$/.test(otp)) {
      return NextResponse.json(
        { error: "Valid email and 6-digit OTP are required." },
        { status: 400 }
      );
    }

    let verified = false;
    let dbUser: {
      id: string;
      name: string;
      email: string | null;
      mobile: string | null;
      accountType: string;
      role: string;
      businessStatus: string;
    } | null = null;

    try {
      const user = await prisma.user.findUnique({ where: { email: cleanEmail } });
      if (user && user.otpCodeHash && user.otpExpiresAt) {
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
        dbUser = await prisma.user.update({
          where: { id: user.id },
          data: { emailVerified: true, otpCodeHash: null, otpExpiresAt: null },
        });
        verified = true;
      }
    } catch (dbErr) {
      console.warn("verify-otp Prisma fallback:", dbErr);
    }

    if (!verified && otpToken) {
      try {
        const { payload } = await jwtVerify(otpToken, getSecret());
        if (payload.email === cleanEmail && typeof payload.otpCodeHash === "string") {
          verified = await bcrypt.compare(otp, payload.otpCodeHash);
        }
      } catch {
        verified = false;
      }
    }

    if (!verified) {
      return NextResponse.json(
        { error: "Invalid or expired OTP. Please request a new one." },
        { status: 400 }
      );
    }

    const demoMatch = DEMO_USERS.find((d) => d.email?.toLowerCase() === cleanEmail);
    const finalUser = dbUser || {
      id: demoMatch?.id || `email-${cleanEmail}`,
      name: demoMatch?.name || cleanEmail.split("@")[0],
      email: cleanEmail,
      mobile: demoMatch?.mobile || null,
      accountType: demoMatch?.accountType || "B2C",
      role: demoMatch?.role || "CUSTOMER",
      businessStatus: demoMatch?.businessStatus || "NONE",
    };

    const token = await setSessionCookie({
      userId: finalUser.id,
      role: finalUser.role,
      accountType: finalUser.accountType,
      email: finalUser.email,
      name: finalUser.name,
    });

    return NextResponse.json({
      ok: true,
      success: true,
      token,
      user: finalUser,
    });
  } catch (error) {
    console.error("POST /api/auth/verify-otp error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "OTP verification failed." },
      { status: 500 }
    );
  }
}
