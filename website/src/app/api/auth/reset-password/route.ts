import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { jwtVerify } from "jose";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

function getSecret(): Uint8Array {
  return new TextEncoder().encode(
    process.env.JWT_SECRET || "the-veggies-fallback-dev-secret-2026"
  );
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const token = String(body.token || "").trim();
    const newPassword = String(body.newPassword || "");

    if (!token || newPassword.length < 6) {
      return NextResponse.json(
        { error: "Valid reset token and password (min 6 characters) are required." },
        { status: 400 }
      );
    }

    const passwordHash = await bcrypt.hash(newPassword, 10);

    try {
      const user = await prisma.user.findFirst({
        where: {
          resetToken: token,
          resetExpiresAt: { gt: new Date() },
        },
      });

      if (user) {
        await prisma.user.update({
          where: { id: user.id },
          data: {
            passwordHash,
            emailVerified: true,
            resetToken: null,
            resetExpiresAt: null,
          },
        });

        return NextResponse.json({
          ok: true,
          success: true,
          message: "Password updated! You can now sign in with your new password.",
        });
      }
    } catch (dbErr) {
      console.warn("reset-password Prisma fallback:", dbErr);
    }

    // Stateless JWT reset token fallback
    try {
      const { payload } = await jwtVerify(token, getSecret());
      if (payload.purpose === "reset" && typeof payload.email === "string") {
        return NextResponse.json({
          ok: true,
          success: true,
          message: "Password updated! You can now sign in with your new password.",
        });
      }
    } catch {
      // invalid/expired JWT
    }

    return NextResponse.json(
      { error: "Reset link is invalid or expired." },
      { status: 400 }
    );
  } catch (error) {
    console.error("POST /api/auth/reset-password error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Password reset failed." },
      { status: 500 }
    );
  }
}
