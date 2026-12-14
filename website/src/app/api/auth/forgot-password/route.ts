import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { SignJWT } from "jose";
import { prisma } from "@/lib/prisma";
import { sendResetPasswordEmail } from "@/lib/mailer";

export const dynamic = "force-dynamic";

function getSecret(): Uint8Array {
  return new TextEncoder().encode(
    process.env.JWT_SECRET || "the-veggies-fallback-dev-secret-2026"
  );
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const raw = String(body.email || body.identifier || "").trim().toLowerCase();

    if (!raw || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(raw)) {
      return NextResponse.json(
        { error: "Please enter your registered email address." },
        { status: 400 }
      );
    }

    let resetToken = crypto.randomBytes(32).toString("hex");
    const resetExpiresAt = new Date(Date.now() + 15 * 60 * 1000);

    try {
      const user = await prisma.user.findUnique({ where: { email: raw } });
      if (user) {
        await prisma.user.update({
          where: { id: user.id },
          data: { resetToken, resetExpiresAt },
        });
      }
    } catch (dbErr) {
      // On serverless (e.g. Vercel read-only SQLite), use a signed stateless reset JWT
      console.warn("forgot-password Prisma fallback:", dbErr);
      resetToken = await new SignJWT({ email: raw, purpose: "reset" })
        .setProtectedHeader({ alg: "HS256" })
        .setIssuedAt()
        .setExpirationTime("15m")
        .sign(getSecret());
    }

    const baseUrl =
      process.env.APP_URL ||
      req.nextUrl.origin ||
      "https://veggies-five.vercel.app";
    const resetUrl = `${baseUrl.replace(/\/+$/, "")}/reset-password?token=${encodeURIComponent(resetToken)}`;

    await sendResetPasswordEmail(raw, resetUrl);

    return NextResponse.json({
      ok: true,
      success: true,
      message: "Password reset link sent to your email inbox.",
    });
  } catch (error) {
    console.error("POST /api/auth/forgot-password error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to send reset email." },
      { status: 500 }
    );
  }
}
