import { prisma } from "./prisma";
import { readS3Catalog } from "./s3-catalog";
import { readS3Orders } from "./s3-orders";
import { readS3Riders } from "./s3-riders";

export const AIRTABLE_TABLES = [
  "Products",
  "Product Categories",
  "B2B Hotels",
  "B2C Customers",
  "Admin Accounts",
  "Staff Accounts",
  "Delivery Partners",
  "Orders",
  "Order Items",
  "Delivery Assignments",
  "Delivery History",
  "Hotel Custom Pricing",
  "B2C Delivery Charges",
  "Billing Records",
  "Payment Records",
  "Inventory",
  "Notifications",
  "Operational Reports",
] as const;

export function isAirtableConfigured(): boolean {
  return Boolean(
    process.env.AIRTABLE_ACCESS_TOKEN?.trim() &&
      process.env.AIRTABLE_BASE_ID?.trim()
  );
}

function getAirtableHeaders() {
  return {
    Authorization: `Bearer ${process.env.AIRTABLE_ACCESS_TOKEN?.trim() || ""}`,
    "Content-Type": "application/json",
  };
}

export async function testAirtableConnection(): Promise<{
  connected: boolean;
  message: string;
  tablesFound?: number;
}> {
  if (!isAirtableConfigured()) {
    return {
      connected: false,
      message: "AIRTABLE_ACCESS_TOKEN or AIRTABLE_BASE_ID not configured.",
    };
  }
  const baseId = process.env.AIRTABLE_BASE_ID!.trim();
  try {
    const res = await fetch(
      `https://api.airtable.com/v0/meta/bases/${encodeURIComponent(baseId)}/tables`,
      { headers: getAirtableHeaders(), cache: "no-store" }
    );
    if (!res.ok) {
      const txt = await res.text();
      return {
        connected: false,
        message: `Airtable API error (${res.status}): ${txt.slice(0, 140)}`,
      };
    }
    const data = await res.json();
    return {
      connected: true,
      message: "Connected to Airtable Base",
      tablesFound: Array.isArray(data.tables) ? data.tables.length : 0,
    };
  } catch (err) {
    return {
      connected: false,
      message: err instanceof Error ? err.message : "Airtable connection failed",
    };
  }
}

export async function upsertAirtableRecords(
  tableName: string,
  records: Array<{ internalId: string; fields: Record<string, unknown> }>
): Promise<{ synced: number; error?: string }> {
  if (!isAirtableConfigured()) {
    return { synced: 0, error: "Airtable credentials not configured" };
  }
  const baseId = process.env.AIRTABLE_BASE_ID!.trim();
  const url = `https://api.airtable.com/v0/${encodeURIComponent(baseId)}/${encodeURIComponent(tableName)}`;

  let synced = 0;
  // Batch in chunks of 10 (Airtable API limit)
  for (let i = 0; i < records.length; i += 10) {
    const chunk = records.slice(i, i + 10);
    const payload = {
      performUpsert: {
        fieldsToMergeOn: ["InternalId"],
      },
      records: chunk.map((r) => ({
        fields: {
          InternalId: r.internalId,
          ...r.fields,
        },
      })),
    };

    let attempt = 0;
    let ok = false;
    let lastErr = "";
    while (attempt < 3 && !ok) {
      attempt++;
      const res = await fetch(url, {
        method: "PATCH",
        headers: getAirtableHeaders(),
        body: JSON.stringify(payload),
      });
      if (res.status === 429) {
        await new Promise((r) => setTimeout(r, 1200 * attempt));
        continue;
      }
      if (!res.ok) {
        lastErr = await res.text();
        break;
      }
      ok = true;
      synced += chunk.length;
    }

    if (!ok) {
      try {
        await prisma.integrationSyncLog.create({
          data: {
            provider: "AIRTABLE",
            entityType: tableName,
            entityId: chunk[0]?.internalId || "batch",
            status: "FAILED",
            message: lastErr.slice(0, 300),
          },
        });
        await prisma.integrationRetryJob.create({
          data: {
            provider: "AIRTABLE",
            entityType: tableName,
            entityId: chunk[0]?.internalId || "batch",
            payloadJson: JSON.stringify(chunk),
            lastError: lastErr.slice(0, 300),
            status: "PENDING",
          },
        });
      } catch {
        // ignore logging error
      }
      return { synced, error: lastErr.slice(0, 200) };
    }
  }

  try {
    await prisma.integrationSyncLog.create({
      data: {
        provider: "AIRTABLE",
        entityType: tableName,
        entityId: `batch-${synced}`,
        status: "SUCCESS",
        message: `Synced ${synced} record(s) to ${tableName}`,
      },
    });
  } catch {
    // ignore
  }

  return { synced };
}

export async function runFullAirtableSync(): Promise<{
  ok: boolean;
  summary: Record<string, number>;
  errors: string[];
}> {
  if (!isAirtableConfigured()) {
    return {
      ok: false,
      summary: {},
      errors: ["AIRTABLE_ACCESS_TOKEN and AIRTABLE_BASE_ID are not set."],
    };
  }

  const summary: Record<string, number> = {};
  const errors: string[] = [];

  const [catalog, orders, riders] = await Promise.all([
    readS3Catalog().catch(() => null),
    readS3Orders().catch(() => []),
    readS3Riders().catch(() => []),
  ]);

  if (catalog) {
    const catRes = await upsertAirtableRecords(
      "Product Categories",
      catalog.categories.map((c) => ({
        internalId: c.id,
        fields: { Name: c.name, Slug: c.slug, Active: c.isActive },
      }))
    );
    summary["Product Categories"] = catRes.synced;
    if (catRes.error) errors.push(`Product Categories: ${catRes.error}`);

    const prodRes = await upsertAirtableRecords(
      "Products",
      catalog.products.slice(0, 50).map((p) => ({
        internalId: p.id,
        fields: {
          Name: p.name,
          Category: p.category?.name || "",
          Unit: p.unit,
          B2CPrice: p.b2cPrice,
          B2BPrice: p.b2bPrice,
          Stock: p.stock,
          Available: p.isAvailable,
        },
      }))
    );
    summary["Products"] = prodRes.synced;
    if (prodRes.error) errors.push(`Products: ${prodRes.error}`);
  }

  if (orders.length > 0) {
    const ordRes = await upsertAirtableRecords(
      "Orders",
      orders.slice(0, 50).map((o) => ({
        internalId: o.id,
        fields: {
          OrderNumber: o.orderNumber,
          CustomerType: o.buyerAccountType,
          CustomerName: o.user?.name || "Customer",
          Status: o.status,
          TotalAmount: o.totalAmount,
          PaymentStatus: o.paymentStatus,
          DeliveryDate: o.deliveryDate,
          CreatedAt: o.createdAt,
        },
      }))
    );
    summary["Orders"] = ordRes.synced;
    if (ordRes.error) errors.push(`Orders: ${ordRes.error}`);
  }

  if (riders.length > 0) {
    const rRes = await upsertAirtableRecords(
      "Delivery Partners",
      riders.map((r) => ({
        internalId: r.id,
        fields: {
          PartnerCode: r.riderCode,
          Name: r.user.name,
          Mobile: r.user.mobile,
          VehicleNumber: r.vehicleNumber,
          Status: r.approvalStatus,
          Online: r.isOnline,
        },
      }))
    );
    summary["Delivery Partners"] = rRes.synced;
    if (rRes.error) errors.push(`Delivery Partners: ${rRes.error}`);
  }

  return { ok: errors.length === 0, summary, errors };
}
