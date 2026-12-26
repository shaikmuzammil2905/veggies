import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { isS3Configured, listS3Media } from "@/lib/s3";
import {
  AIRTABLE_TABLES,
  isAirtableConfigured,
  runFullAirtableSync,
  testAirtableConnection,
  upsertAirtableRecords,
} from "@/lib/airtable";

export const dynamic = "force-dynamic";

const NO_CACHE = { "Cache-Control": "no-store, max-age=0" };

async function gatherIntegrationStatuses() {
  const nowIso = new Date().toISOString();

  // 1. Primary Database
  let dbConnected = false;
  let dbMsg = "Not checked";
  try {
    await prisma.user.count();
    dbConnected = true;
    dbMsg = "Connected (Prisma)";
  } catch (e) {
    dbMsg = e instanceof Error ? e.message : "Database unreachable";
  }

  // 2. AWS S3
  let s3Connected = false;
  let s3Msg = isS3Configured() ? "Configured" : "Missing AWS S3 credentials";
  if (isS3Configured()) {
    try {
      await listS3Media();
      s3Connected = true;
      s3Msg = `Connected (${process.env.AWS_S3_BUCKET})`;
    } catch (e) {
      s3Msg = e instanceof Error ? e.message : "S3 check failed";
    }
  }

  // 3. Airtable
  const airtableStatus = isAirtableConfigured()
    ? await testAirtableConnection()
    : { connected: false, message: "AIRTABLE_ACCESS_TOKEN / AIRTABLE_BASE_ID missing" };

  // 4. Mapbox
  const mapboxConfigured = Boolean(
    process.env.NEXT_PUBLIC_MAPBOX_TOKEN?.trim() ||
      process.env.MAPBOX_SERVER_TOKEN?.trim()
  );

  // 5. EC2 Backend
  const backendUrl = process.env.BACKEND_URL?.trim() || "";
  let ec2Connected = false;
  let ec2Msg = backendUrl ? "Configured" : "BACKEND_URL not set (running on current host)";
  if (backendUrl) {
    try {
      const res = await fetch(`${backendUrl.replace(/\/$/, "")}/api/health`, {
        cache: "no-store",
      });
      ec2Connected = res.ok;
      ec2Msg = res.ok ? `Healthy (${backendUrl})` : `HTTP ${res.status}`;
    } catch (e) {
      ec2Msg = e instanceof Error ? e.message : "EC2 health check failed";
    }
  }

  // 6. Real-Time Service
  const realtimeUrl = process.env.REALTIME_SERVICE_URL?.trim() || "";

  let logs: unknown[] = [];
  let pendingRetries = 0;
  try {
    logs = await prisma.integrationSyncLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 30,
    });
    pendingRetries = await prisma.integrationRetryJob.count({
      where: { status: "PENDING" },
    });
  } catch {
    // ignore
  }

  return {
    checkedAt: nowIso,
    airtableTables: AIRTABLE_TABLES,
    pendingRetries,
    logs,
    integrations: [
      {
        provider: "DATABASE",
        name: "Primary Database",
        connected: dbConnected,
        configured: Boolean(process.env.DATABASE_URL),
        message: dbMsg,
      },
      {
        provider: "AIRTABLE",
        name: "Airtable Operational Sync",
        connected: airtableStatus.connected,
        configured: isAirtableConfigured(),
        message: airtableStatus.message,
      },
      {
        provider: "AWS_S3",
        name: "AWS S3 Storage",
        connected: s3Connected,
        configured: isS3Configured(),
        message: s3Msg,
      },
      {
        provider: "AWS_EC2",
        name: "AWS EC2 Backend",
        connected: ec2Connected,
        configured: Boolean(backendUrl),
        message: ec2Msg,
      },
      {
        provider: "MAPBOX",
        name: "Mapbox Maps & Directions",
        connected: mapboxConfigured,
        configured: mapboxConfigured,
        message: mapboxConfigured
          ? "Token configured"
          : "NEXT_PUBLIC_MAPBOX_TOKEN / MAPBOX_SERVER_TOKEN missing",
      },
      {
        provider: "REALTIME",
        name: "Real-Time Polling & Sync",
        connected: true,
        configured: true,
        message: realtimeUrl
          ? `Connected (${realtimeUrl})`
          : "Active 5s Backend Polling Sync",
      },
    ],
  };
}

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const data = await gatherIntegrationStatuses();
  return NextResponse.json(data, { headers: NO_CACHE });
}

export async function POST(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await req.json();
  const action = String(body.action || "TEST_CONNECTION").toUpperCase();

  if (action === "SYNC_AIRTABLE") {
    const result = await runFullAirtableSync();
    return NextResponse.json({ ok: result.ok, result }, { headers: NO_CACHE });
  }

  if (action === "RETRY_JOBS") {
    let retried = 0;
    try {
      const jobs = await prisma.integrationRetryJob.findMany({
        where: { status: "PENDING" },
        take: 10,
      });
      for (const job of jobs) {
        const records = JSON.parse(job.payloadJson);
        const res = await upsertAirtableRecords(job.entityType, records);
        if (!res.error) {
          retried++;
          await prisma.integrationRetryJob.update({
            where: { id: job.id },
            data: { status: "COMPLETED", attempts: job.attempts + 1 },
          });
        } else {
          await prisma.integrationRetryJob.update({
            where: { id: job.id },
            data: {
              attempts: job.attempts + 1,
              lastError: res.error,
              status: job.attempts + 1 >= job.maxAttempts ? "FAILED" : "PENDING",
            },
          });
        }
      }
    } catch {
      // ignore
    }
    return NextResponse.json({ ok: true, retried }, { headers: NO_CACHE });
  }

  const data = await gatherIntegrationStatuses();
  return NextResponse.json(data, { headers: NO_CACHE });
}
