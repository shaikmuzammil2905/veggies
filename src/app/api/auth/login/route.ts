import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { setSessionCookie } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const identifier = String(body.identifier || body.email || "").trim().toLowerCase();
    const password = String(body.password || "");

    if (!identifier || !password) {
      return NextResponse.json(
        { error: "Email/mobile and password are required." },
        { status: 400 }
      );
    }

    const mobileDigits = identifier.replace(/\D/g, "").slice(-10);
    const user = await prisma.user.findFirst({
      where: {
        OR: [
          { email: identifier },
          ...(mobileDigits.length === 10 ? [{ mobile: mobileDigits }] : []),
        ],
      },
    });

    if (!user || !user.passwordHash) {
      return NextResponse.json({ error: "Invalid credentials." }, { status: 401 });
    }

    if (user.isBlocked) {
      return NextResponse.json(
        { error: "Your account is blocked. Please contact THE VEGGIES support." },
        { status: 403 }
      );
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      return NextResponse.json({ error: "Invalid credentials." }, { status: 401 });
    }

    await setSessionCookie({
      userId: user.id,
      role: user.role,
      accountType: user.accountType,
    });

    return NextResponse.json({
      ok: true,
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
    console.error("Login error:", error);
    return NextResponse.json({ error: "Login failed." }, { status: 500 });
  }
}
