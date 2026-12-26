import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isS3Configured } from "@/lib/s3";
import { isAirtableConfigured } from "@/lib/airtable";

export const dynamic = "force-dynamic";

export async function GET() {
  let dbOk = false;
  try {
    await prisma.user.count();
    dbOk = true;
  } catch {
    dbOk = false;
  }

  return NextResponse.json(
    {
      ok: true,
      service: "the-veggies-backend",
      timestamp: new Date().toISOString(),
      uptimeSeconds: Math.round(process.uptime()),
      checks: {
        database: dbOk ? "UP" : "DOWN",
        s3Configured: isS3Configured(),
        airtableConfigured: isAirtableConfigured(),
        mapboxConfigured: Boolean(
          process.env.NEXT_PUBLIC_MAPBOX_TOKEN || process.env.MAPBOX_SERVER_TOKEN
        ),
      },
    },
    { headers: { "Cache-Control": "no-store, max-age=0" } }
  );
}
