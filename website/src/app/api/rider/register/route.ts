import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { setSessionCookie } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const name = String(body.fullName || body.name || "").trim();
    const mobile = String(body.mobile || "").replace(/\D/g, "").slice(-10);
    const email = body.email ? String(body.email).trim().toLowerCase() : null;
    const password = String(body.password || "");
    const vehicleNumber = String(body.vehicleNumber || "").trim().toUpperCase();

    if (!name || !/^[6-9]\d{9}$/.test(mobile) || password.length < 6 || !vehicleNumber) {
      return NextResponse.json(
        { error: "Full name, valid 10-digit mobile, 6+ char password, and vehicle number are required." },
        { status: 400 }
      );
    }

    const existing = await prisma.user.findFirst({
      where: { OR: [{ mobile }, ...(email ? [{ email }] : [])] },
    });
    if (existing) {
      return NextResponse.json(
        { error: "A user with this mobile or email already exists." },
        { status: 409 }
      );
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const riderCode = `RDR-${Math.floor(100 + Math.random() * 900)}`;

    const user = await prisma.user.create({
      data: {
        name,
        email,
        mobile,
        passwordHash,
        accountType: "B2C",
        role: "RIDER",
        businessStatus: "NONE",
        riderProfile: {
          create: {
            riderCode,
            approvalStatus: "PENDING",
            isOnline: false,
            vehicleType: String(body.vehicleType || "Bike"),
            vehicleNumber,
            vehicleModel: body.vehicleModel ? String(body.vehicleModel) : null,
            aadhaarNumber: body.aadhaarNumber ? String(body.aadhaarNumber) : null,
            licenseNumber: body.licenseNumber ? String(body.licenseNumber) : null,
            bankAccountName: body.bankAccountName ? String(body.bankAccountName) : null,
            bankAccountNo: body.bankAccountNo ? String(body.bankAccountNo) : null,
            ifscCode: body.ifscCode ? String(body.ifscCode).toUpperCase() : null,
            upiId: body.upiId ? String(body.upiId) : null,
          },
        },
      },
      include: { riderProfile: true },
    });

    await prisma.notification.create({
      data: {
        forAdmin: true,
        type: "BUSINESS",
        title: `New Rider Application: ${name}`,
        message: `${name} (${mobile}, ${vehicleNumber}) applied as a delivery rider and awaits approval.`,
        link: "/admin/riders",
      },
    });

    await setSessionCookie({
      userId: user.id,
      role: "RIDER",
      accountType: "B2C",
    });

    return NextResponse.json({ ok: true, user });
  } catch (error) {
    console.error("Rider register error:", error);
    return NextResponse.json({ error: "Rider registration failed." }, { status: 500 });
  }
}
