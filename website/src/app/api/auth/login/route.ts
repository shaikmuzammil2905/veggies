import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { DEMO_USERS, setSessionCookie } from "@/lib/auth";
import { getFallbackStore } from "@/lib/fallback-operations";
import { findS3RiderByIdentifier } from "@/lib/s3-riders";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const rawIdentifier = String(body.identifier || body.username || body.email || "").trim();
    const identifier = rawIdentifier.toLowerCase();
    const password = String(body.password || "");

    if (!identifier || !password) {
      return NextResponse.json(
        { error: "Username/mobile and password are required." },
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
      "staff@theveggies.in": "Staff@Veggies2026",
      "8888888888": "Staff@Veggies2026",
      "vikram.rider@theveggies.in": "Veggies@123",
      "9876511111": "Veggies@123",
      "rdr-101": "Veggies@123",
      "vikram": "Veggies@123",
    };

    const tryFallbackLogin = async () => {
      // 1. Check dynamic Admin-created Partners in AWS S3 + fallback store
      const s3Matched = await findS3RiderByIdentifier(rawIdentifier).catch(() => null);
      const store = getFallbackStore();
      const matchedRider =
        s3Matched ||
        store.riders.find(
          (r) =>
            r.riderCode.toLowerCase() === identifier ||
            r.user.mobile === mobileDigits ||
            (r.user.email && r.user.email.toLowerCase() === identifier) ||
            (r.username && r.username.toLowerCase() === identifier)
        );

      if (matchedRider && matchedRider.passwordPlain && matchedRider.passwordPlain === password) {
        if (matchedRider.approvalStatus !== "APPROVED" || matchedRider.user.isBlocked) {
          return NextResponse.json(
            { error: "Your Partner account is inactive. Please contact THE VEGGIES Admin." },
            { status: 403 }
          );
        }
        const token = await setSessionCookie({
          userId: matchedRider.userId,
          role: "RIDER",
          accountType: "B2C",
        });
        return NextResponse.json({
          ok: true,
          token,
          user: {
            id: matchedRider.userId,
            name: matchedRider.user.name,
            email: matchedRider.user.email,
            mobile: matchedRider.user.mobile,
            accountType: "B2C",
            role: "RIDER",
            businessStatus: "NONE",
          },
        });
      }

      // 2. Check static DEMO_USERS
      const expected = demoPassMap[identifier] || demoPassMap[mobileDigits];
      if (!expected || expected !== password) return null;
      const demo = DEMO_USERS.find(
        (d) =>
          d.email === identifier ||
          d.mobile === mobileDigits ||
          (d.role === "RIDER" &&
            "riderProfile" in d &&
            d.riderProfile &&
            (d.riderProfile.riderCode.toLowerCase() === identifier ||
              identifier === "vikram"))
      );
      if (!demo) return null;
      const token = await setSessionCookie({
        userId: demo.id,
        role: demo.role,
        accountType: demo.accountType,
      });
      return NextResponse.json({
        ok: true,
        token,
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
            { riderProfile: { is: { riderCode: rawIdentifier.toUpperCase() } } },
            { riderProfile: { is: { riderCode: rawIdentifier } } },
          ],
        },
        include: { riderProfile: true },
      });

      if (!user || !user.passwordHash) {
        const fb = await tryFallbackLogin();
        if (fb) return fb;
        return NextResponse.json({ error: "Invalid credentials." }, { status: 401 });
      }

      if (user.isBlocked) {
        return NextResponse.json(
          { error: "Your account is blocked. Please contact THE VEGGIES support." },
          { status: 403 }
        );
      }

      if (user.role === "RIDER" && user.riderProfile && user.riderProfile.approvalStatus !== "APPROVED") {
        return NextResponse.json(
          { error: "Your Partner account is inactive or pending Admin approval." },
          { status: 403 }
        );
      }

      const valid = await bcrypt.compare(password, user.passwordHash);
      if (!valid) {
        return NextResponse.json({ error: "Invalid credentials." }, { status: 401 });
      }

      const token = await setSessionCookie({
        userId: user.id,
        role: user.role,
        accountType: user.accountType,
      });

      return NextResponse.json({
        ok: true,
        token,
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
      const fb = await tryFallbackLogin();
      if (fb) return fb;
      return NextResponse.json({ error: "Invalid credentials." }, { status: 401 });
    }
  } catch (error) {
    console.error("POST /api/auth/login error:", error);
    return NextResponse.json({ error: "Failed to sign in." }, { status: 500 });
  }
}
