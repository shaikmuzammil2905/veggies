import { GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { isS3Configured } from "./s3";

const ORDERS_KEY = "orders/store.json";

export interface S3OrderItem {
  id: string;
  productId: string;
  productName: string;
  unit: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  totalPrice?: number;
  image?: string;
  slug?: string;
}

export interface S3OrderRecord {
  id: string;
  orderNumber: string;
  userId: string;
  buyerAccountType: string;
  status: string;
  paymentMethod: string;
  paymentStatus: string;
  subtotal: number;
  discount: number;
  deliveryCharge: number;
  taxAmount: number;
  totalAmount: number;
  addressSnapshot: string;
  deliveryDate: string;
  deliverySlotLabel: string;
  expectedDeliveryTime?: string | null;
  deliveryNotes?: string | null;
  placementLat?: number | null;
  placementLng?: number | null;
  deliveryLat?: number | null;
  deliveryLng?: number | null;
  acceptedAt?: string | null;
  billingMethod?: string | null;
  billingStatus?: string | null;
  createdAt: string;
  items: S3OrderItem[];
  statusHistory: Array<{
    id: string;
    status: string;
    note?: string | null;
    updatedBy?: string | null;
    createdAt: string;
  }>;
  user: {
    id: string;
    name: string;
    mobile: string;
    email?: string | null;
    accountType: string;
    businessProfile?: {
      businessName: string;
    } | null;
  };
  payment?: {
    id: string;
    gateway: string;
    gatewayOrderId?: string | null;
    gatewayPaymentId?: string | null;
    amount: number;
    status: string;
    createdAt: string;
  } | null;
  invoice?: {
    invoiceNumber: string;
  } | null;
  driverPartnerId?: string | null;
  assignedDriverName?: string | null;
  assignedDriverPhone?: string | null;
  assignedVehicleNumber?: string | null;
  assignedIdRef?: string | null;
  assignmentStatus?: string | null;
  assignedAt?: string | null;
  riderAssignment?: {
    id?: string;
    orderId?: string;
    riderId?: string;
    status: string;
    pickupLocation?: string;
    deliveryOtp?: string | null;
    assignedAt?: string;
    pickedUpAt?: string | null;
    deliveredAt?: string | null;
    rider?: {
      id: string;
      riderCode: string;
      vehicleNumber?: string;
      user: { name: string; mobile: string };
    } | null;
  } | null;
}

function getClient(): S3Client {
  return new S3Client({
    region: process.env.AWS_REGION || "ap-south-2",
    credentials: {
      accessKeyId: process.env.AWS_ACCESS_KEY_ID || "",
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || "",
    },
  });
}

export async function readS3Orders(): Promise<S3OrderRecord[]> {
  if (!isS3Configured()) return [];
  const bucket = process.env.AWS_S3_BUCKET!;
  const client = getClient();

  try {
    const res = await client.send(
      new GetObjectCommand({ Bucket: bucket, Key: ORDERS_KEY })
    );
    const raw = await res.Body?.transformToString("utf-8");
    if (!raw) return [];
    const parsed = JSON.parse(raw) as { orders?: S3OrderRecord[] };
    return Array.isArray(parsed.orders) ? parsed.orders : [];
  } catch (error: unknown) {
    const errName =
      typeof error === "object" && error && "name" in error
        ? String((error as { name?: string }).name)
        : "";
    const statusCode =
      typeof error === "object" &&
      error &&
      "$metadata" in error &&
      typeof (error as { $metadata?: { httpStatusCode?: number } }).$metadata?.httpStatusCode ===
        "number"
        ? (error as { $metadata: { httpStatusCode: number } }).$metadata.httpStatusCode
        : 0;
    if (errName === "NoSuchKey" || statusCode === 404) {
      return [];
    }
    return [];
  }
}

export async function writeS3Orders(orders: S3OrderRecord[]): Promise<void> {
  if (!isS3Configured()) return;
  const bucket = process.env.AWS_S3_BUCKET!;
  const client = getClient();
  await client.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: ORDERS_KEY,
      Body: JSON.stringify({ orders, updatedAt: new Date().toISOString() }),
      ContentType: "application/json",
      CacheControl: "no-store, max-age=0",
    })
  );
}

export async function appendS3Order(order: S3OrderRecord): Promise<void> {
  const current = await readS3Orders();
  const next = [
    order,
    ...current.filter(
      (o) => o.orderNumber !== order.orderNumber && o.id !== order.id
    ),
  ];
  await writeS3Orders(next);
}

export async function updateS3Order(
  idOrOrderNumber: string,
  updater: (o: S3OrderRecord) => S3OrderRecord
): Promise<S3OrderRecord | null> {
  const cleanKey = idOrOrderNumber.replace(/^#/, "").trim();
  const current = await readS3Orders();
  let updatedOrder: S3OrderRecord | null = null;
  const next = current.map((o) => {
    if (
      o.id === cleanKey ||
      o.orderNumber === cleanKey ||
      o.payment?.gatewayOrderId === cleanKey
    ) {
      updatedOrder = updater(o);
      return updatedOrder;
    }
    return o;
  });
  if (updatedOrder) {
    await writeS3Orders(next);
  }
  return updatedOrder;
}
