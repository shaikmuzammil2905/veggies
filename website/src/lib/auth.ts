import { SignJWT, jwtVerify } from "jose";
import { cookies, headers } from "next/headers";
import { prisma } from "./prisma";
import { getFallbackStore } from "./fallback-operations";
import { readS3Riders } from "./s3-riders";
import { readS3AddressesForUser } from "./s3-addresses";

export const SESSION_COOKIE_NAME = "veggies_session";

function getJwtSecret(): Uint8Array {
  const secret = process.env.JWT_SECRET || "the-veggies-fallback-dev-secret-2026";
  return new TextEncoder().encode(secret);
}

export interface SessionPayload {
  userId: string;
  role: string;
  accountType: string;
  email?: string | null;
  name?: string | null;
}

export const DEMO_USERS = [
  {
    id: "demo-b2c",
    name: "Ravi Kumar",
    email: "ravi@example.com",
    mobile: "9876543210",
    accountType: "B2C" as const,
    role: "CUSTOMER" as const,
    businessStatus: "NONE" as const,
    isBlocked: false,
    createdAt: new Date("2026-11-01T00:00:00Z"),
    businessProfile: null,
    addresses: [
      {
        id: "demo-addr-1",
        userId: "demo-b2c",
        label: "Home",
        fullName: "Ravi Kumar",
        mobile: "9876543210",
        houseNo: "Flat 302",
        street: "Sai Residency",
        area: "Miyapur",
        city: "Hyderabad",
        state: "Telangana",
        pincode: "500049",
        instructions: "Ring bell twice",
        isDefault: true,
        createdAt: new Date("2026-11-01T00:00:00Z"),
      },
    ],
  },
  {
    id: "demo-b2b",
    name: "Mohd Ibrahim Patel",
    email: "hotel@spicegarden.in",
    mobile: "9876500001",
    accountType: "B2B" as const,
    role: "CUSTOMER" as const,
    businessStatus: "APPROVED" as const,
    isBlocked: false,
    createdAt: new Date("2026-11-01T00:00:00Z"),
    businessProfile: {
      id: "demo-bp-1",
      userId: "demo-b2b",
      businessName: "Spice Garden Restaurant & Hotel",
      businessType: "Restaurant",
      contactPerson: "Mohd Ibrahim Patel",
      gstNumber: "36AABCS1429B1Z5",
      businessAddress: "Plot 45, Madhapur Main Road, Hyderabad - 500081",
      allowPayLater: true,
      createdAt: new Date("2026-11-01T00:00:00Z"),
      updatedAt: new Date("2026-11-01T00:00:00Z"),
    },
    addresses: [
      {
        id: "demo-addr-2",
        userId: "demo-b2b",
        label: "Kitchen Dock",
        fullName: "Mohd Ibrahim Patel",
        mobile: "9876500001",
        houseNo: "Plot 45",
        street: "Madhapur Main Road",
        area: "Madhapur",
        city: "Hyderabad",
        state: "Telangana",
        pincode: "500081",
        instructions: "Deliver at kitchen back gate before 8 AM",
        isDefault: true,
        createdAt: new Date("2026-11-01T00:00:00Z"),
      },
    ],
  },
  {
    id: "demo-admin",
    name: "THE VEGGIES Admin",
    email: "admin@theveggies.in",
    mobile: "9999999999",
    accountType: "B2C" as const,
    role: "ADMIN" as const,
    businessStatus: "NONE" as const,
    isBlocked: false,
    createdAt: new Date("2026-11-01T00:00:00Z"),
    businessProfile: null,
    addresses: [],
  },
  {
    id: "demo-staff",
    name: "Billing Staff",
    email: "staff@theveggies.in",
    mobile: "8888888888",
    accountType: "B2C" as const,
    role: "STAFF" as const,
    businessStatus: "NONE" as const,
    isBlocked: false,
    createdAt: new Date("2026-11-01T00:00:00Z"),
    businessProfile: null,
    addresses: [],
  },
  {
    id: "demo-rider",
    name: "Vikram Singh",
    email: "vikram.rider@theveggies.in",
    mobile: "9876511111",
    accountType: "B2C" as const,
    role: "RIDER" as const,
    businessStatus: "NONE" as const,
    isBlocked: false,
    createdAt: new Date("2026-11-01T00:00:00Z"),
    businessProfile: null,
    addresses: [],
    riderProfile: {
      id: "demo-rider-prof",
      userId: "demo-rider",
      riderCode: "RDR-101",
      approvalStatus: "APPROVED",
      isOnline: true,
      vehicleType: "Electric Scooter",
      vehicleNumber: "TS09EV4421",
      vehicleModel: "Ather 450X",
      aadhaarNumber: "XXXX-XXXX-4512",
      licenseNumber: "TS0920220045123",
      bankAccountName: "Vikram Singh",
      bankAccountNo: "XXXXXX4421",
      ifscCode: "HDFC0001234",
      upiId: "vikram@upi",
      currentLat: 17.4948,
      currentLng: 78.3996,
      lastLocationAt: new Date(),
    },
  },
];

export async function signSessionToken(payload: SessionPayload): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("30d")
    .sign(getJwtSecret());
}

export async function verifySessionToken(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecret());
    if (typeof payload.userId !== "string") return null;
    return {
      userId: payload.userId,
      role: String(payload.role || "CUSTOMER"),
      accountType: String(payload.accountType || "B2C"),
      email: typeof payload.email === "string" ? payload.email : null,
      name: typeof payload.name === "string" ? payload.name : null,
    };
  } catch {
    return null;
  }
}

export async function setSessionCookie(payload: SessionPayload): Promise<string> {
  const token = await signSessionToken(payload);
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.FORCE_SECURE_COOKIE === "true",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  return token;
}

export async function clearSessionCookie() {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}

export async function getCurrentUser() {
  const headerStore = await headers();
  const authHeader = headerStore.get("authorization") || headerStore.get("Authorization");
  const bearerToken =
    authHeader && authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : null;

  const cookieStore = await cookies();
  const token = bearerToken || cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;

  const session = await verifySessionToken(token);
  if (!session) return null;

  const s3SavedAddresses = await readS3AddressesForUser(session.userId).catch(() => []);

  try {
    const user = await prisma.user.findUnique({
      where: { id: session.userId },
      select: {
        id: true,
        name: true,
        email: true,
        mobile: true,
        accountType: true,
        role: true,
        businessStatus: true,
        isBlocked: true,
        createdAt: true,
        businessProfile: true,
        riderProfile: true,
        addresses: {
          orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }],
        },
      },
    });

    if (user && !user.isBlocked) {
      if (s3SavedAddresses.length > 0) {
        const seen = new Set(s3SavedAddresses.map((a) => a.id));
        return {
          ...user,
          addresses: [
            ...(s3SavedAddresses as unknown as typeof user.addresses),
            ...user.addresses.filter((a) => !seen.has(a.id)),
          ],
        };
      }
      return user;
    }
  } catch {
    // Fallback to signed demo session when DB is unavailable
  }

  const demo = DEMO_USERS.find((d) => d.id === session.userId) || null;
  if (demo && demo.role === "RIDER" && "riderProfile" in demo && demo.riderProfile) {
    const liveRider = getFallbackStore().riders.find(
      (r) => r.userId === demo.id || r.riderCode === demo.riderProfile?.riderCode
    );
    if (liveRider) {
      return {
        ...demo,
        riderProfile: {
          ...demo.riderProfile,
          approvalStatus: liveRider.approvalStatus,
          isOnline: liveRider.isOnline,
          currentLat: liveRider.currentLat,
          currentLng: liveRider.currentLng,
        },
      };
    }
  }
  if (demo) {
    return s3SavedAddresses.length > 0
      ? {
          ...demo,
          addresses: s3SavedAddresses as unknown as typeof demo.addresses,
        }
      : demo;
  }

  // Stateless Email OTP / Google OAuth session fallback when DB is read-only (e.g. Vercel serverless)
  if (session.userId.startsWith("email-") || session.userId.startsWith("google-") || session.email) {
    const fallbackEmail = session.email || session.userId.replace(/^(email-|google-)/, "");
    return {
      id: session.userId,
      name: session.name || (fallbackEmail ? fallbackEmail.split("@")[0] : "Customer"),
      email: fallbackEmail || null,
      mobile: null,
      accountType: session.accountType === "B2B" ? ("B2B" as const) : ("B2C" as const),
      role: (session.role as "CUSTOMER" | "ADMIN" | "RIDER") || ("CUSTOMER" as const),
      businessStatus: session.accountType === "B2B" ? ("APPROVED" as const) : ("NONE" as const),
      isBlocked: false,
      createdAt: new Date(),
      businessProfile: null,
      riderProfile: null,
      addresses: s3SavedAddresses as unknown as typeof DEMO_USERS[0]["addresses"],
    };
  }

  try {
    const s3Riders = await readS3Riders();
    const s3Partner = s3Riders.find((r) => r.userId === session.userId || r.id === session.userId);
    if (s3Partner) {
      return {
        id: s3Partner.userId,
        name: s3Partner.user.name,
        email: s3Partner.user.email || "",
        mobile: s3Partner.user.mobile,
        accountType: "B2C" as const,
        role: "RIDER" as const,
        businessStatus: "NONE" as const,
        isBlocked: s3Partner.user.isBlocked,
        createdAt: new Date(s3Partner.createdAt),
        businessProfile: null,
        addresses: [],
        riderProfile: {
          id: s3Partner.id,
          userId: s3Partner.userId,
          riderCode: s3Partner.riderCode,
          vehicleType: s3Partner.vehicleType,
          vehicleNumber: s3Partner.vehicleNumber,
          licenseNumber: s3Partner.licenseNumber ?? null,
          aadhaarNumber: s3Partner.idNumberRef ?? null,
          city: "Hyderabad",
          hub: "Miyapur Hub",
          isOnline: s3Partner.isOnline,
          isAvailable: true,
          approvalStatus: s3Partner.approvalStatus,
          rating: 5.0,
          totalDeliveries: 0,
          currentLat: s3Partner.currentLat ?? null,
          currentLng: s3Partner.currentLng ?? null,
          lastLocationAt: null,
          createdAt: new Date(s3Partner.createdAt),
          updatedAt: new Date(s3Partner.createdAt),
        },
      };
    }
  } catch {
    // ignore S3 read error and fall back to memory store
  }

  const fallbackPartner = getFallbackStore().riders.find((r) => r.userId === session.userId);
  if (fallbackPartner) {
    return {
      id: fallbackPartner.userId,
      name: fallbackPartner.user.name,
      email: fallbackPartner.user.email || "",
      mobile: fallbackPartner.user.mobile,
      accountType: "B2C" as const,
      role: "RIDER" as const,
      businessStatus: "NONE" as const,
      isBlocked: fallbackPartner.user.isBlocked,
      createdAt: new Date(),
      businessProfile: null,
      addresses: [],
      riderProfile: {
        id: fallbackPartner.id,
        userId: fallbackPartner.userId,
        riderCode: fallbackPartner.riderCode,
        approvalStatus: fallbackPartner.approvalStatus,
        isOnline: fallbackPartner.isOnline,
        vehicleType: fallbackPartner.vehicleType,
        vehicleNumber: fallbackPartner.vehicleNumber,
        vehicleModel: fallbackPartner.vehicleModel,
        aadhaarNumber: null,
        licenseNumber: fallbackPartner.licenseNumber,
        bankAccountName: null,
        bankAccountNo: null,
        ifscCode: null,
        upiId: fallbackPartner.upiId,
        currentLat: fallbackPartner.currentLat,
        currentLng: fallbackPartner.currentLng,
        lastLocationAt: fallbackPartner.lastLocationAt
          ? new Date(fallbackPartner.lastLocationAt)
          : null,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    };
  }
  return null;
}

export async function requireAdmin() {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return null;
  }
  return user;
}

export async function requireAdminOrStaff() {
  const user = await getCurrentUser();
  if (!user || (user.role !== "ADMIN" && user.role !== "STAFF")) {
    return null;
  }
  return user;
}

export async function requireRider() {
  const user = await getCurrentUser();
  if (!user || user.role !== "RIDER") {
    return null;
  }
  return user;
}
