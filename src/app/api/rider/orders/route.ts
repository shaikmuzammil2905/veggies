import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRider } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const user = await requireRider();
  if (!user || !user.riderProfile) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const filter = req.nextUrl.searchParams.get("filter") || "ALL";
  const assignments = await prisma.riderAssignment.findMany({
    where: { riderId: user.riderProfile.id },
    include: {
      order: {
        include: {
          items: true,
          user: { select: { name: true, mobile: true, accountType: true } },
        },
      },
    },
    orderBy: { assignedAt: "desc" },
  });

  const filtered = assignments.filter((a) => {
    if (filter === "NEW") return a.status === "ASSIGNED";
    if (filter === "ONGOING")
      return ["REACHED_PICKUP", "PICKED_UP", "ON_THE_WAY"].includes(a.status);
    if (filter === "COMPLETED") return a.status === "DELIVERED";
    if (filter === "CANCELLED") return a.status === "FAILED";
    return true;
  });

  return NextResponse.json({ assignments: filtered });
}
