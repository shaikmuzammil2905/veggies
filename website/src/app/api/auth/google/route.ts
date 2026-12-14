import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { setSessionCookie } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const accessToken = body.accessToken ? String(body.accessToken) : null;
    const idToken = body.idToken ? String(body.idToken) : null;

    let email = body.email ? String(body.email).trim().toLowerCase() : "";
    let name = body.name ? String(body.name).trim() : "";
    let avatar = body.picture ? String(body.picture) : null;
    let googleId = body.googleId ? String(body.googleId) : null;

    if (accessToken) {
      const googleRes = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (!googleRes.ok) {
        return NextResponse.json({ error: "Invalid Google access token." }, { status: 401 });
      }
      const profile = await googleRes.json();
      email = String(profile.email || "").trim().toLowerCase();
      name = String(profile.name || "").trim();
      avatar = profile.picture || null;
      googleId = profile.sub || null;
    } else if (idToken) {
      const tokenRes = await fetch(
        `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`
      );
      if (!tokenRes.ok) {
        return NextResponse.json({ error: "Invalid Google ID token." }, { status: 401 });
      }
      const profile = await tokenRes.json();
      email = String(profile.email || "").trim().toLowerCase();
      name = String(profile.name || "").trim();
      avatar = profile.picture || null;
      googleId = profile.sub || null;
    }

    if (!email) {
      return NextResponse.json(
        { error: "Google account email not found." },
        { status: 400 }
      );
    }

    let finalUser: {
      id: string;
      name: string;
      email: string | null;
      mobile: string | null;
      avatar: string | null;
      accountType: string;
      role: string;
      businessStatus: string;
    } = {
      id: googleId || `google-${email}`,
      name: name || email.split("@")[0],
      email,
      mobile: null,
      avatar,
      accountType: "B2C",
      role: "CUSTOMER",
      businessStatus: "NONE",
    };

    try {
      const user = await prisma.user.upsert({
        where: { email },
        update: {
          ...(name ? { name } : {}),
          ...(avatar ? { avatar } : {}),
          ...(googleId ? { googleId } : {}),
          emailVerified: true,
        },
        create: {
          email,
          name: name || email.split("@")[0],
          avatar,
          googleId,
          emailVerified: true,
        },
      });

      if (user.isBlocked) {
        return NextResponse.json(
          { error: "Your account is blocked. Please contact support." },
          { status: 403 }
        );
      }

      finalUser = {
        id: user.id,
        name: user.name,
        email: user.email,
        mobile: user.mobile,
        avatar: user.avatar,
        accountType: user.accountType,
        role: user.role,
        businessStatus: user.businessStatus,
      };
    } catch (dbErr) {
      console.warn("google auth Prisma fallback:", dbErr);
    }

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
    console.error("POST /api/auth/google error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Google login failed." },
      { status: 500 }
    );
  }
}
