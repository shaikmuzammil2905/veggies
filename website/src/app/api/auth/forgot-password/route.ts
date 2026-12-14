import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import { sendResetPasswordEmail } from "@/lib/mailer";

export const dynamic = "force-dynamic";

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

    const user = await prisma.user.findUnique({ where: { email: raw } });
    if (!user) {
      return NextResponse.json(
        { error: "No account found with this email address." },
        { status: 404 }
      );
    }

    const resetToken = crypto.randomBytes(32).toString("hex");
    const resetExpiresAt = new Date(Date.now() + 15 * 60 * 1000);

    await prisma.user.update({
      where: { id: user.id },
      data: { resetToken, resetExpiresAt },
    });

    const baseUrl =
      process.env.APP_URL ||
      req.nextUrl.origin ||
      "https://veggies-five.vercel.app";
    const resetUrl = `${baseUrl.replace(/\/+$/, "")}/reset-password?token=${resetToken}`;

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
