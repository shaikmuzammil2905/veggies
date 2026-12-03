import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { getAdminActivities } from "@/lib/admin-activity";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const q = req.nextUrl.searchParams.get("q")?.trim().toLowerCase() || "";
  const action = req.nextUrl.searchParams.get("action") || "ALL";

  const items = getAdminActivities().filter((a) => {
    if (action !== "ALL" && a.action !== action) return false;
    if (
      q &&
      !a.summary.toLowerCase().includes(q) &&
      !a.recordId.toLowerCase().includes(q) &&
      !a.adminName.toLowerCase().includes(q)
    ) {
      return false;
    }
    return true;
  });

  return NextResponse.json({ activities: items });
}
