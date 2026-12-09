import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { jwtVerify } from "jose";
import { prisma } from "@/lib/prisma";
import { DEMO_USERS, setSessionCookie } from "@/lib/auth";

function getOtpSecret(): Uint8Array {
  return new TextEncoder().encode(
    process.env.JWT_SECRET || "the-veggies-fallback-dev-secret-2026"
  );
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const mobile = String(body.mobile || "").replace(/\D/g, "").slice(-10);
    const otp = String(body.otp || "").trim();
    const otpToken = String(body.otpToken || "");

    if (!/^[6-9]\d{9}$/.test(mobile) || !/^\d{6}$/.test(otp)) {
      return NextResponse.json(
        { error: "Valid mobile number and 6-digit OTP are required." },
        { status: 400 }
      );
    }

    let verified = false;
    try {
      const record = await prisma.otpVerification.findFirst({
        where: { mobile, verified: false },
        orderBy: { createdAt: "desc" },
      });

      if (record) {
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
        verified = true;
      }
    } catch {
      // Fall through to stateless otpToken verification
    }

    if (!verified && otpToken) {
      try {
        const { payload } = await jwtVerify(otpToken, getOtpSecret());
        if (payload.mobile === mobile && typeof payload.otpHash === "string") {
          verified = await bcrypt.compare(otp, payload.otpHash);
        }
      } catch {
        verified = false;
      }
    }

    if (!verified) {
      return NextResponse.json({ error: "Invalid or expired OTP." }, { status: 400 });
    }

    try {
      const user = await prisma.user.findUnique({
        where: { mobile },
        include: { businessProfile: true, addresses: true },
      });

      if (user) {
        if (user.isBlocked) {
          return NextResponse.json(
            { error: "Your account has been blocked. Contact support." },
            { status: 403 }
          );
        }
        const token = await setSessionCookie({
          userId: user.id,
          role: user.role,
          accountType: user.accountType,
        });
        return NextResponse.json({
          ok: true,
          token,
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
      }
    } catch {
      // Fallback to demo user if DB unavailable
      const demo = DEMO_USERS.find((d) => d.mobile === mobile) || DEMO_USERS[0];
      const token = await setSessionCookie({
        userId: demo.id,
        role: demo.role,
        accountType: demo.accountType,
      });
      return NextResponse.json({
        ok: true,
        token,
        needsRegistration: false,
        user: {
          id: demo.id,
          name: demo.name,
          email: demo.email,
          mobile: demo.mobile,
          accountType: demo.accountType,
          role: demo.role,
          businessStatus: demo.businessStatus,
        },
      });
    }

    return NextResponse.json({
      ok: true,
      needsRegistration: true,
      mobile,
    });
  } catch (error) {
    console.error("Verify OTP error:", error);
    return NextResponse.json({ error: "OTP verification failed." }, { status: 500 });
  }
}
