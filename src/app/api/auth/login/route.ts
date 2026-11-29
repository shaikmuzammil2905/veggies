import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { DEMO_USERS, setSessionCookie } from "@/lib/auth";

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

    const demoPassMap: Record<string, string> = {
      "ravi@example.com": "Veggies@123",
      "9876543210": "Veggies@123",
      "hotel@spicegarden.in": "Veggies@123",
      "9876500001": "Veggies@123",
      "admin@theveggies.in": "Admin@Veggies2026",
      "9999999999": "Admin@Veggies2026",
      "vikram.rider@theveggies.in": "Veggies@123",
      "9876511111": "Veggies@123",
    };

    const tryDemoLogin = async () => {
      const expected = demoPassMap[identifier] || demoPassMap[mobileDigits];
      if (!expected || expected !== password) return null;
      const demo = DEMO_USERS.find(
        (d) => d.email === identifier || d.mobile === mobileDigits
      );
      if (!demo) return null;
      await setSessionCookie({
        userId: demo.id,
        role: demo.role,
        accountType: demo.accountType,
      });
      return NextResponse.json({
        ok: true,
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
    };

    try {
      const user = await prisma.user.findFirst({
        where: {
          OR: [
            { email: identifier },
            ...(mobileDigits.length === 10 ? [{ mobile: mobileDigits }] : []),
          ],
        },
      });

      if (!user || !user.passwordHash) {
        const demoRes = await tryDemoLogin();
        if (demoRes) return demoRes;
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
    } catch {
      const demoRes = await tryDemoLogin();
      if (demoRes) return demoRes;
      return NextResponse.json({ error: "Invalid credentials." }, { status: 401 });
    }
  } catch (error) {
    console.error("Login error:", error);
    return NextResponse.json({ error: "Login failed." }, { status: 500 });
  }
}
