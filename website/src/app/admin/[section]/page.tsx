import { notFound } from "next/navigation";
import { AdminModuleView, AdminSection } from "@/components/AdminModuleView";

const VALID_SECTIONS: AdminSection[] = [
  "dashboard",
  "purchases",
  "sales",
  "ledger",
  "orders",
  "products",
  "categories",
  "users",
  "accounts",
  "hotel-pricing",
  "b2c-charges",
  "integrations",
  "live-map",
  "riders",
  "invoices",
  "payments",
  "delivery",
  "reports",
  "notifications",
  "download-items",
  "purchase-planner",
  "activity",
  "media",
  "settings",
];

export default async function AdminSectionPage({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const { section } = await params;
  if (!VALID_SECTIONS.includes(section as AdminSection)) {
    notFound();
  }
  return <AdminModuleView section={section as AdminSection} />;
}
