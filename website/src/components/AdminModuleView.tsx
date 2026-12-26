"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import {
  ArrowRight,
  BarChart3,
  Bell,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Coins,
  Download,
  Eye,
  FileSpreadsheet,
  FileText,
  ImageIcon,
  Plus,
  Printer,
  Settings,
  ShoppingBag,
  ShoppingCart,
  Trash2,
  Truck,
  Upload,
  Users,
  Wallet,
  X,
  XCircle,
} from "lucide-react";
import { AdminShell } from "./AdminShell";
import { AdminRidersTab } from "./AdminRidersTab";
import { AdminPurchasePlanner } from "./AdminPurchasePlanner";
import { AdminInventoryDashboard } from "./AdminInventoryDashboard";
import { AdminPurchaseEntry } from "./AdminPurchaseEntry";
import { AdminSalesEntry } from "./AdminSalesEntry";
import { AdminInventoryLedger } from "./AdminInventoryLedger";
import { AdminHotelPricingTab } from "./AdminHotelPricingTab";
import { AdminB2CDeliveryChargesTab } from "./AdminB2CDeliveryChargesTab";
import { AdminIntegrationsTab } from "./AdminIntegrationsTab";
import { AdminAccountAnalyticsTab } from "./AdminAccountAnalyticsTab";
import { MapboxLiveOpsMap } from "./MapboxLiveOpsMap";
import { formatUnitLabel } from "@/lib/pricing";
import { notifyInventoryUpdated } from "@/lib/inventory-sync";
import { useApp } from "./AppProvider";
import {
  downloadOrderInvoicePdf,
  downloadPackingSlipPdf,
  getOrderInvoiceBlobUrl,
  getPackingSlipBlobUrl,
  InvoiceOrderData,
  printOrderInvoicePdf,
  printPackingSlipPdf,
} from "@/lib/invoice-pdf";

export type AdminSection =
  | "dashboard"
  | "purchases"
  | "sales"
  | "ledger"
  | "orders"
  | "products"
  | "categories"
  | "users"
  | "accounts"
  | "hotel-pricing"
  | "b2c-charges"
  | "integrations"
  | "live-map"
  | "riders"
  | "invoices"
  | "payments"
  | "delivery"
  | "reports"
  | "notifications"
  | "download-items"
  | "purchase-planner"
  | "activity"
  | "media"
  | "settings";

interface DashboardStats {
  totalOrders: number;
  todayOrders: number;
  totalRevenue: number;
  b2bRevenue: number;
  b2cRevenue: number;
  totalUsers: number;
  b2bUsers: number;
  b2cUsers: number;
  pendingDeliveries: number;
  pendingApprovals: number;
}

interface AdminProduct {
  id: string;
  name: string;
  slug: string;
  categoryId: string;
  description: string;
  unit: string;
  purchaseUnit?: string;
  salesUnit?: string;
  conversionQty?: number;
  purchasePrice?: number;
  minStockAlert?: number;
  b2cPrice: number;
  b2bPrice: number;
  stock: number;
  isAvailable: boolean;
  isFeatured: boolean;
  category: { name: string };
  images: { url: string }[];
}

interface AdminCategory {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  imageUrl: string;
  displayOrder: number;
  isActive: boolean;
  _count: { products: number };
}

interface AdminOrder extends InvoiceOrderData {
  id: string;
  status: string;
  expectedDeliveryTime?: string | null;
  deliveryNotes?: string | null;
}

interface AdminUser {
  id: string;
  name: string;
  email?: string | null;
  mobile: string;
  accountType: string;
  businessStatus: string;
  isBlocked: boolean;
  businessProfile?: {
    businessName: string;
    businessType: string;
    gstNumber?: string | null;
    allowPayLater: boolean;
  } | null;
  _count: { orders: number };
}

interface ProcurementItem {
  productName: string;
  unit: string;
  totalQuantity: number;
  orderCount: number;
  orderNumbers: string[];
}

export function AdminModuleView({ section }: { section: AdminSection }) {
  const { user, showToast } = useApp();

  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [payments, setPayments] = useState<
    {
      id: string;
      gateway: string;
      gatewayPaymentId?: string | null;
      amount: number;
      status: string;
      method?: string | null;
      createdAt: string;
      order: { orderNumber: string; buyerAccountType: string };
    }[]
  >([]);
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [procurement, setProcurement] = useState<ProcurementItem[]>([]);
  const [notifications, setNotifications] = useState<
    { id: string; title: string; message: string; isRead: boolean; createdAt: string; type: string }[]
  >([]);
  const [settings, setSettings] = useState<{
    cutoffTime: string;
    nextDayEnabled: boolean;
    taxRatePercent: number;
    b2bOrderBeforeApproval: boolean;
    heroTitle: string;
    heroSubtitle: string;
  } | null>(null);
  const [slots, setSlots] = useState<
    {
      id: string;
      label: string;
      startTime: string;
      endTime: string;
      deliveryCharge: number;
      freeDeliveryAbove: number;
      isActive: boolean;
    }[]
  >([]);

  const [editingProduct, setEditingProduct] = useState<AdminProduct | null>(null);
  const [prodForm, setProdForm] = useState({
    name: "",
    categoryId: "",
    unit: "KG",
    purchaseUnit: "Box",
    salesUnit: "KG",
    conversionQty: "25",
    purchasePrice: "0",
    minStockAlert: "10",
    b2cPrice: "",
    b2bPrice: "",
    stock: "0",
    description: "",
    imageUrl: "",
    imageUrl2: "",
    imageUrl3: "",
    isFeatured: true,
    isAvailable: true,
  });
  const [savingProduct, setSavingProduct] = useState(false);
  const [deletingProductId, setDeletingProductId] = useState<string | null>(null);
  const [productFormError, setProductFormError] = useState("");
  const [uploadingSlot, setUploadingSlot] = useState<
    null | "imageUrl" | "imageUrl2" | "imageUrl3" | "media"
  >(null);

  const [catForm, setCatForm] = useState({
    name: "",
    description: "",
    imageUrl: "/images/categories/leafy.jpg",
    displayOrder: "1",
  });

  const [orderSearch, setOrderSearch] = useState("");
  const [orderStatusFilter, setOrderStatusFilter] = useState("ALL");
  const [orderDriverFilter, setOrderDriverFilter] = useState("ALL");
  const [orderDateFilter, setOrderDateFilter] = useState("");
  const [activeDrivers, setActiveDrivers] = useState<
    Array<{ id: string; riderCode: string; approvalStatus: string; vehicleNumber?: string; user: { name: string; mobile?: string } }>
  >([]);
  const [detailOrder, setDetailOrder] = useState<AdminOrder | null>(null);
  const [assignDriverId, setAssignDriverId] = useState("");
  const [assigningDriver, setAssigningDriver] = useState(false);
  const [pdfPreview, setPdfPreview] = useState<{ title: string; url: string } | null>(null);
  const [editingOrder, setEditingOrder] = useState<AdminOrder | null>(null);
  const [orderUpdateForm, setOrderUpdateForm] = useState({
    status: "CONFIRMED",
    deliveryDate: "",
    expectedDeliveryTime: "",
    deliveryNotes: "",
  });

  const loadAll = useCallback(async () => {
    const isStaff = user?.role === "STAFF";
    const results = await Promise.allSettled([
      fetch("/api/admin/dashboard", { cache: "no-store" }),
      isStaff ? Promise.resolve(null) : fetch("/api/admin/products", { cache: "no-store" }),
      isStaff ? Promise.resolve(null) : fetch("/api/admin/categories", { cache: "no-store" }),
      fetch("/api/admin/orders", { cache: "no-store" }),
      isStaff ? Promise.resolve(null) : fetch("/api/admin/users", { cache: "no-store" }),
      isStaff ? Promise.resolve(null) : fetch("/api/admin/procurement", { cache: "no-store" }),
      isStaff ? Promise.resolve(null) : fetch("/api/admin/settings", { cache: "no-store" }),
      fetch("/api/notifications", { cache: "no-store" }),
      fetch("/api/admin/riders", { cache: "no-store" }),
    ]);

    const dRes = results[0].status === "fulfilled" ? results[0].value : null;
    const pRes = results[1].status === "fulfilled" ? results[1].value : null;
    const cRes = results[2].status === "fulfilled" ? results[2].value : null;
    const oRes = results[3].status === "fulfilled" ? results[3].value : null;
    const uRes = results[4].status === "fulfilled" ? results[4].value : null;
    const prRes = results[5].status === "fulfilled" ? results[5].value : null;
    const sRes = results[6].status === "fulfilled" ? results[6].value : null;
    const nRes = results[7].status === "fulfilled" ? results[7].value : null;
    const rRes = results[8].status === "fulfilled" ? results[8].value : null;

    if (dRes && dRes.ok) {
      const d = await dRes.json();
      setStats(d.stats);
      setPayments(d.payments || []);
    }
    if (pRes && pRes.ok) {
      const p = await pRes.json();
      setProducts(p.products || []);
    } else if (pRes) {
      const err = await pRes.json().catch(() => ({}));
      showToast(err.error || "Failed to load products from database.", "error");
    }
    if (cRes && cRes.ok) {
      const c = await cRes.json();
      setCategories(c.categories || []);
      if (c.categories?.length > 0 && !prodForm.categoryId) {
        setProdForm((prev) => ({ ...prev, categoryId: c.categories[0].id }));
      }
    }
    if (oRes && oRes.ok) {
      const o = await oRes.json();
      setOrders(o.orders || []);
    }
    if (uRes && uRes.ok) {
      const u = await uRes.json();
      setUsers(u.users || []);
    }
    if (prRes && prRes.ok) {
      const pr = await prRes.json();
      setProcurement(pr.items || []);
    }
    if (sRes && sRes.ok) {
      const s = await sRes.json();
      setSettings(s.settings);
      setSlots(s.slots || []);
    } else {
      fetch("/api/store/config", { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .then((cfg) => {
          if (cfg?.slots) setSlots(cfg.slots);
        })
        .catch(() => {});
    }
    if (nRes && nRes.ok) {
      const n = await nRes.json();
      setNotifications(n.notifications || []);
    }
    if (rRes && rRes.ok) {
      const r = await rRes.json();
      const drivers = (r.riders || []).filter(
        (drv: { approvalStatus: string }) => drv.approvalStatus === "APPROVED"
      );
      setActiveDrivers(drivers);
    }
  }, [prodForm.categoryId, user?.role]);

  const [uploadingImage, setUploadingImage] = useState(false);
  const [s3Files, setS3Files] = useState<
    Array<{ key: string; url: string; size: number; lastModified: string | null }>
  >([]);
  const [s3Configured, setS3Configured] = useState(true);
  const [activities, setActivities] = useState<
    Array<{
      id: string;
      adminName: string;
      action: string;
      recordId: string;
      summary: string;
      previousValue?: string | null;
      newValue?: string | null;
      createdAt: string;
    }>
  >([]);
  const [activityFilter, setActivityFilter] = useState("ALL");

  const loadActivities = useCallback(async () => {
    const res = await fetch("/api/admin/activity");
    if (res.ok) {
      const data = await res.json();
      setActivities(data.activities || []);
    }
  }, []);

  const loadS3Media = useCallback(async () => {
    const res = await fetch("/api/admin/upload");
    if (res.ok) {
      const data = await res.json();
      setS3Configured(Boolean(data.configured));
      setS3Files(data.files || []);
    }
  }, []);

  const resetProdForm = (defaultCategoryId = categories[0]?.id || "") => {
    setProdForm({
      name: "",
      categoryId: defaultCategoryId,
      unit: "KG",
      purchaseUnit: "Box",
      salesUnit: "KG",
      conversionQty: "25",
      purchasePrice: "0",
      minStockAlert: "10",
      b2cPrice: "",
      b2bPrice: "",
      stock: "0",
      description: "",
      imageUrl: "",
      imageUrl2: "",
      imageUrl3: "",
      isFeatured: true,
      isAvailable: true,
    });
    setProductFormError("");
  };

  const uploadToS3Handler = async (
    file: File,
    folder = "products",
    slot: "imageUrl" | "imageUrl2" | "imageUrl3" | "media" = "imageUrl"
  ): Promise<string | null> => {
    const allowedMime = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
    const hasAllowedExt = /\.(jpe?g|png|webp)$/i.test(file.name);
    if (!allowedMime.includes(file.type.toLowerCase()) && !hasAllowedExt) {
      const msg = "Please select a valid JPG, PNG or WEBP image.";
      setProductFormError(msg);
      showToast(msg, "error");
      return null;
    }
    if (file.size > 5 * 1024 * 1024) {
      const msg = "Image must be 5 MB or smaller.";
      setProductFormError(msg);
      showToast(msg, "error");
      return null;
    }

    setUploadingImage(true);
    setUploadingSlot(slot);
    setProductFormError("");
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("folder", folder);
      const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.url) {
        const msg = data.error || "Image upload failed. Product was not created.";
        setProductFormError(msg);
        showToast(msg, "error");
        return null;
      }
      showToast(data.storage === "s3" ? "Image uploaded!" : "Image selected!");
      if (section === "media") void loadS3Media();
      return data.url as string;
    } catch {
      const msg = "Image upload failed. Product was not created.";
      setProductFormError(msg);
      showToast(msg, "error");
      return null;
    } finally {
      setUploadingImage(false);
      setUploadingSlot(null);
    }
  };

  const handleProductImageSelect = async (
    file: File | undefined,
    slot: "imageUrl" | "imageUrl2" | "imageUrl3"
  ) => {
    if (!file) return;
    const url = await uploadToS3Handler(file, "products", slot);
    if (url) {
      setProdForm((prev) => ({ ...prev, [slot]: url }));
    }
  };

  const handleAssignDriver = async (orderId: string, riderId: string) => {
    if (!riderId) return;
    setAssigningDriver(true);
    try {
      const drv = activeDrivers.find((d) => d.id === riderId);
      const cleanId = orderId.replace(/^#/, "").trim();
      const res = await fetch(`/api/admin/orders/${encodeURIComponent(cleanId)}/assign`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
        body: JSON.stringify({
          partnerId: riderId,
          partnerName: drv?.user?.name || "",
          partnerPhone: drv?.user?.mobile || "",
          vehicleNumber: drv?.vehicleNumber || "",
        }),
      });
      const data = await res.json();
      if (res.ok) {
        showToast("Driver Partner assigned to order!");
        await loadAll();
        setDetailOrder((prev) => {
          if (!prev) return null;
          return {
            ...prev,
            status: data.order?.status || prev.status,
            riderAssignment: drv
              ? {
                  status: "ASSIGNED",
                  rider: {
                    riderCode: drv.riderCode,
                    vehicleNumber: drv.vehicleNumber,
                    user: drv.user,
                  },
                }
              : data.order?.riderAssignment || prev.riderAssignment,
          };
        });
      } else {
        showToast(data.error || "Failed to assign driver", "error");
      }
    } finally {
      setAssigningDriver(false);
    }
  };

  useEffect(() => {
    if (user?.role === "ADMIN" || user?.role === "STAFF") {
      const t = setTimeout(() => {
        void loadAll();
        if (section === "media") void loadS3Media();
        if (section === "activity") void loadActivities();
      }, 0);
      const poll = setInterval(() => {
        void loadAll();
      }, 5000);
      return () => {
        clearTimeout(t);
        clearInterval(poll);
      };
    }
  }, [user, loadAll, section, loadS3Media, loadActivities]);

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingProduct || uploadingImage) return;

    if (!prodForm.name.trim() || !prodForm.b2cPrice || !prodForm.b2bPrice) {
      const msg = "Please complete all required fields.";
      setProductFormError(msg);
      showToast(msg, "error");
      return;
    }

    const b2cNum = Number(prodForm.b2cPrice);
    const b2bNum = Number(prodForm.b2bPrice);
    const stockNum = Number(prodForm.stock === "" ? 0 : prodForm.stock);
    if (
      !Number.isFinite(b2cNum) ||
      b2cNum < 0 ||
      !Number.isFinite(b2bNum) ||
      b2bNum < 0 ||
      !Number.isFinite(stockNum) ||
      stockNum < 0
    ) {
      const msg = "Prices and stock must be valid non-negative numbers.";
      setProductFormError(msg);
      showToast(msg, "error");
      return;
    }

    if (!prodForm.imageUrl.trim()) {
      const msg = "Please upload a product image.";
      setProductFormError(msg);
      showToast(msg, "error");
      return;
    }

    const images = [prodForm.imageUrl, prodForm.imageUrl2, prodForm.imageUrl3]
      .map((u) => u.trim())
      .filter(Boolean);
    const method = editingProduct ? "PATCH" : "POST";

    setSavingProduct(true);
    setProductFormError("");
    try {
      const res = await fetch("/api/admin/products", {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(editingProduct ? { id: editingProduct.id } : {}),
          ...prodForm,
          images,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        showToast(
          editingProduct
            ? "Product updated successfully"
            : "Product added successfully"
        );
        setEditingProduct(null);
        resetProdForm();
        notifyInventoryUpdated();
        await loadAll();
      } else {
        const msg =
          data.error ||
          (editingProduct
            ? "Failed to update product. Please try again."
            : "Product could not be added. Please try again.");
        setProductFormError(msg);
        showToast(msg, "error");
      }
    } catch {
      const msg = editingProduct
        ? "Failed to update product."
        : "Product could not be added. Please try again.";
      setProductFormError(msg);
      showToast(msg, "error");
    } finally {
      setSavingProduct(false);
    }
  };

  const handleDeleteProduct = async (id: string) => {
    if (deletingProductId) return;
    if (!confirm("Delete this product?")) return;
    setDeletingProductId(id);
    try {
      const res = await fetch(`/api/admin/products?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        showToast("Product deleted successfully");
        await loadAll();
      } else {
        showToast(data.error || "Failed to delete product.", "error");
      }
    } catch {
      showToast("Failed to delete product.", "error");
    } finally {
      setDeletingProductId(null);
    }
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(catForm),
    });
    if (res.ok) {
      showToast("Category created!");
      setCatForm({
        name: "",
        description: "",
        imageUrl: "/images/categories/leafy.jpg",
        displayOrder: "1",
      });
      loadAll();
    }
  };

  const toggleCategoryActive = async (c: AdminCategory) => {
    await fetch("/api/admin/categories", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: c.id, isActive: !c.isActive }),
    });
    loadAll();
  };

  const handleUpdateOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingOrder) return;
    const res = await fetch("/api/admin/orders", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        orderId: editingOrder.id,
        ...orderUpdateForm,
        note: orderUpdateForm.deliveryNotes,
      }),
    });
    if (res.ok) {
      showToast(`Order ${editingOrder.orderNumber} updated!`);
      setEditingOrder(null);
      loadAll();
    }
  };

  const handleUserAction = async (
    userId: string,
    patch: { businessStatus?: string; isBlocked?: boolean; allowPayLater?: boolean }
  ) => {
    const res = await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, ...patch }),
    });
    if (res.ok) {
      showToast("User updated");
      loadAll();
    }
  };

  const exportProcurementExcel = () => {
    const ws = XLSX.utils.json_to_sheet(
      procurement.map((p) => ({
        Product: p.productName,
        "Total Qty Required": p.totalQuantity,
        Unit: p.unit,
        "Order Count": p.orderCount,
        "Order IDs": p.orderNumbers.join(", "),
      }))
    );
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Procurement List");
    XLSX.writeFile(wb, `THE_VEGGIES_Procurement_${new Date().toISOString().slice(0, 10)}.xlsx`);
  };

  const exportProcurementPdf = () => {
    const doc = new jsPDF();
    doc.setFontSize(16);
    doc.text("THE VEGGIES - Next-Day Procurement List", 14, 18);
    doc.setFontSize(10);
    doc.text(`Generated: ${new Date().toLocaleString("en-IN")}`, 14, 25);
    autoTable(doc, {
      startY: 32,
      head: [["Product", "Total Qty", "Unit", "Orders", "Order IDs"]],
      body: procurement.map((p) => [
        p.productName,
        String(p.totalQuantity),
        p.unit,
        String(p.orderCount),
        p.orderNumbers.join(", "),
      ]),
      headStyles: { fillColor: [71, 141, 25] },
    });
    doc.save(`THE_VEGGIES_Procurement_${new Date().toISOString().slice(0, 10)}.pdf`);
  };

  const exportSalesExcel = () => {
    const ws = XLSX.utils.json_to_sheet(
      orders.map((o) => ({
        OrderID: o.orderNumber,
        Type: o.buyerAccountType,
        Status: o.status,
        PaymentMethod: o.paymentMethod,
        PaymentStatus: o.paymentStatus,
        TotalINR: o.totalAmount,
        DeliveryDate: o.deliveryDate,
      }))
    );
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Sales Report");
    XLSX.writeFile(wb, `THE_VEGGIES_Sales_${new Date().toISOString().slice(0, 10)}.xlsx`);
  };

  const filteredOrders = orders.filter((o) => {
    if (orderStatusFilter !== "ALL") {
      const asgStatus = o.riderAssignment?.status;
      if (orderStatusFilter !== o.status && orderStatusFilter !== asgStatus) return false;
    }
    if (orderDriverFilter !== "ALL") {
      if (orderDriverFilter === "UNASSIGNED" && o.riderAssignment) return false;
      if (
        orderDriverFilter !== "UNASSIGNED" &&
        o.riderAssignment?.rider?.riderCode !== orderDriverFilter
      ) {
        return false;
      }
    }
    if (orderDateFilter && o.deliveryDate !== orderDateFilter) {
      return false;
    }
    if (
      orderSearch &&
      !o.orderNumber.toLowerCase().includes(orderSearch.toLowerCase()) &&
      !(o.user?.name || "").toLowerCase().includes(orderSearch.toLowerCase())
    ) {
      return false;
    }
    return true;
  });

  const quickCards = [
    {
      href: "/admin/products",
      title: "Products",
      sub: "Manage Products",
      icon: ShoppingBag,
      color: "text-[#3D8B16]",
      bg: "bg-[#F4FAED]",
    },
    {
      href: "/admin/orders",
      title: "Orders",
      sub: "View & Update Orders",
      icon: ClipboardList,
      color: "text-[#E78A2D]",
      bg: "bg-[#FFF6EB]",
    },
    {
      href: "/admin/purchase-planner",
      title: "Purchase Planner",
      sub: "Consolidated Buy List",
      icon: ShoppingCart,
      color: "text-[#1E7A28]",
      bg: "bg-[#ECF9E8]",
    },
    {
      href: "/admin/users",
      title: "Users",
      sub: "Customers & B2B Users",
      icon: Users,
      color: "text-[#793D82]",
      bg: "bg-[#F8F1FA]",
    },
    {
      href: "/admin/invoices",
      title: "Invoices",
      sub: "View & Download",
      icon: FileText,
      color: "text-[#2563EB]",
      bg: "bg-[#EFF6FF]",
    },
    {
      href: "/admin/payments",
      title: "Payments",
      sub: "Transactions & Refunds",
      icon: Wallet,
      color: "text-[#E11D48]",
      bg: "bg-[#FFF1F2]",
    },
    {
      href: "/admin/delivery",
      title: "Delivery",
      sub: "Slots, Charges & Cut-off",
      icon: Truck,
      color: "text-[#478D19]",
      bg: "bg-[#F2FBE4]",
    },
    {
      href: "/admin/reports",
      title: "Reports",
      sub: "Sales & Product Reports",
      icon: BarChart3,
      color: "text-[#7C3AED]",
      bg: "bg-[#F5F3FF]",
    },
    {
      href: "/admin/notifications",
      title: "Notifications",
      sub: "Order Alerts & Updates",
      icon: Bell,
      color: "text-[#F59E0B]",
      bg: "bg-[#FFFBEB]",
    },
    {
      href: "/admin/download-items",
      title: "Download Items",
      sub: "Next-Day Order List (Excel/PDF)",
      icon: Download,
      color: "text-[#0284C7]",
      bg: "bg-[#F0F9FF]",
    },
  ];

  const todayStr = new Date().toDateString();
  const liveTotalOrders = Math.max(stats?.totalOrders ?? 0, orders.length);
  const liveTodayOrders = Math.max(
    stats?.todayOrders ?? 0,
    orders.filter((o) => new Date(o.createdAt).toDateString() === todayStr).length
  );
  const livePaidRevenue = orders
    .filter((o) => o.paymentStatus === "PAID")
    .reduce((sum, o) => sum + Number(o.totalAmount || 0), 0);
  const liveTotalRevenue = Math.max(stats?.totalRevenue ?? 0, livePaidRevenue);
  const livePendingDeliveries = Math.max(
    stats?.pendingDeliveries ?? 0,
    orders.filter((o) =>
      ["PLACED", "CONFIRMED", "PACKED", "OUT_FOR_DELIVERY"].includes(o.status)
    ).length
  );

  return (
    <AdminShell>
      {section === "purchases" && <AdminPurchaseEntry />}
      {section === "sales" && <AdminSalesEntry />}
      {section === "ledger" && <AdminInventoryLedger />}
      {section === "hotel-pricing" && <AdminHotelPricingTab />}
      {section === "b2c-charges" && <AdminB2CDeliveryChargesTab />}
      {section === "integrations" && <AdminIntegrationsTab />}
      {section === "live-map" && <MapboxLiveOpsMap />}
      {section === "accounts" && <AdminAccountAnalyticsTab />}

      {/* DASHBOARD */}
      {section === "dashboard" && (
        <div className="space-y-5 animate-fade-up">
          <AdminInventoryDashboard />
          {/* Green Welcome Banner with Fresh Produce Background */}
          <div className="relative rounded-3xl border border-[#C6E8C5] min-h-[140px] sm:min-h-[168px] p-5 md:p-7 overflow-hidden shadow-md flex items-center justify-between gap-4">
            <img
              src="/images/admin-hero-bg.png"
              alt="Fresh Vegetables"
              className="absolute inset-0 w-full h-full object-cover object-right"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#EBF8E8]/95 via-[#EBF8E8]/85 to-transparent" />
            <div className="relative z-10 max-w-[70%] sm:max-w-md">
              <h1 className="text-xl sm:text-2xl md:text-3xl font-black text-[#075B20]">
                Welcome Admin 👋
              </h1>
              <p className="text-xs sm:text-sm font-semibold text-[#196E30] mt-1.5 leading-relaxed">
                Manage orders, products, users and deliveries efficiently.
              </p>
            </div>
          </div>

          {/* 5 Pastel Stat Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div className="rounded-2xl bg-[#EEF9E6] border border-[#D8ECC8] p-4 flex items-center gap-3 shadow-2xs">
              <div className="w-11 h-11 rounded-full bg-white text-[#3D8B16] flex items-center justify-center shrink-0">
                <ShoppingCart className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-semibold text-gray-600">Total Orders</p>
                <p className="text-xl md:text-2xl font-black text-[#1B2418]">
                  {stats ? liveTotalOrders : <span className="inline-block w-10 h-6 bg-[#D8ECC8] rounded animate-pulse align-middle" />}
                </p>
              </div>
            </div>

            <div className="rounded-2xl bg-[#FFF3E0] border border-[#F5DEC0] p-4 flex items-center gap-3 shadow-2xs">
              <div className="w-11 h-11 rounded-full bg-white text-[#E78A2D] flex items-center justify-center shrink-0">
                <Calendar className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-semibold text-gray-600">Today&apos;s Orders</p>
                <p className="text-xl md:text-2xl font-black text-[#1B2418]">
                  {stats ? liveTodayOrders : <span className="inline-block w-10 h-6 bg-[#F5DEC0] rounded animate-pulse align-middle" />}
                </p>
              </div>
            </div>

            <div className="rounded-2xl bg-[#F3ECF9] border border-[#E3D4F3] p-4 flex items-center gap-3 shadow-2xs">
              <div className="w-11 h-11 rounded-full bg-white text-[#793D82] flex items-center justify-center shrink-0">
                <Coins className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-semibold text-gray-600">Revenue</p>
                <p className="text-xl md:text-2xl font-black text-[#1B2418]">
                  {stats ? `₹${liveTotalRevenue}` : <span className="inline-block w-14 h-6 bg-[#E3D4F3] rounded animate-pulse align-middle" />}
                </p>
              </div>
            </div>

            <div className="rounded-2xl bg-[#E8F2FE] border border-[#CFE2FA] p-4 flex items-center gap-3 shadow-2xs">
              <div className="w-11 h-11 rounded-full bg-white text-[#2563EB] flex items-center justify-center shrink-0">
                <Users className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-semibold text-gray-600">New Users</p>
                <p className="text-xl md:text-2xl font-black text-[#1B2418]">
                  {stats ? stats.totalUsers : <span className="inline-block w-10 h-6 bg-[#CFE2FA] rounded animate-pulse align-middle" />}
                </p>
              </div>
            </div>
          </div>

          {/* Pending Deliveries Full-Width Card */}
          <div className="rounded-2xl bg-[#FDECEC] border border-[#F7D2D2] p-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-full bg-white text-[#B91C1C] flex items-center justify-center shrink-0">
                <Truck className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-semibold text-gray-700">Pending Deliveries</p>
                <p className="text-2xl font-black text-[#1B2418]">
                  {livePendingDeliveries}
                </p>
              </div>
            </div>
            <Link
              href="/admin/orders"
              className="px-4 py-2 rounded-full bg-white border border-[#478D19] text-xs font-bold text-[#1E5C0A] hover:bg-[#EFF8E5] flex items-center gap-1"
            >
              <span>View Orders</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {/* 9 Quick Access Cards */}
          <div className="grid grid-cols-3 lg:grid-cols-3 gap-3">
            {quickCards.map((c) => {
              const Icon = c.icon;
              return (
                <Link
                  key={c.href}
                  href={c.href}
                  className={`${c.bg} rounded-2xl border border-[#E5EEDB] p-3.5 hover:shadow-md transition flex flex-col justify-between gap-2`}
                >
                  <div className="flex items-center justify-between">
                    <Icon className={`w-6 h-6 ${c.color}`} />
                    <ArrowRight className="w-3.5 h-3.5 text-gray-400" />
                  </div>
                  <div>
                    <p className="font-extrabold text-xs sm:text-sm text-[#1B2418]">{c.title}</p>
                    <p className="text-[10px] sm:text-xs text-gray-600 line-clamp-2 mt-0.5">
                      {c.sub}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>

          {/* Download Order Items List Banner */}
          <div className="rounded-2xl bg-[#EEF9E6] border border-[#CDE7AB] p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-[#16A34A] text-white flex items-center justify-center shrink-0">
                <FileSpreadsheet className="w-6 h-6" />
              </div>
              <div>
                <h2 className="font-extrabold text-sm md:text-base text-[#1B2418]">
                  Download Order Items List
                </h2>
                <p className="text-xs text-gray-600">
                  Get next-day delivery items with total quantities.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={exportProcurementExcel}
              className="px-4 py-2 rounded-full bg-white border border-[#478D19] text-xs font-bold text-[#1E5C0A] hover:bg-[#EFF8E5] flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-4 h-4" /> Download
            </button>
          </div>
        </div>
      )}

      {/* PRODUCTS */}
      {section === "products" && (
        <div className="space-y-6">
          <h1 className="text-2xl font-extrabold text-[#1B2418]">Product Management</h1>
          <form
            onSubmit={handleSaveProduct}
            className="bg-white rounded-2xl border border-[#E5EEDB] p-5 space-y-3 shadow-xs"
          >
            <h2 className="font-bold text-sm text-[#28630E]">
              {editingProduct
                ? `Edit Product: ${editingProduct.name}`
                : "Add New Vegetable / Product"}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                required
                placeholder="Product Name"
                value={prodForm.name}
                onChange={(e) => setProdForm({ ...prodForm, name: e.target.value })}
                className="px-3 py-2 rounded-xl border border-[#DCE8CF] text-sm"
              />
              <select
                value={prodForm.categoryId}
                onChange={(e) => setProdForm({ ...prodForm, categoryId: e.target.value })}
                className="px-3 py-2 rounded-xl border border-[#DCE8CF] text-sm"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              {/* Purchase Unit + Sales Unit + Conversion Qty in a single combined row */}
              <div className="flex rounded-xl border border-[#DCE8CF] bg-[#FAFCF7] overflow-hidden sm:col-span-2">
                <select
                  value={prodForm.purchaseUnit}
                  onChange={(e) => {
                    const pu = e.target.value;
                    const su = pu === "Dozen" || pu === "Piece" ? "Piece" : "KG";
                    const conv = pu === "Box" ? "25" : pu === "Dozen" ? "12" : "1";
                    setProdForm({
                      ...prodForm,
                      purchaseUnit: pu,
                      salesUnit: su,
                      unit: su,
                      conversionQty: conv,
                    });
                  }}
                  className="w-1/3 px-2.5 py-2 text-xs font-bold text-[#28630E] bg-[#EFF8E5] outline-none"
                >
                  <option value="Box">Buy: Box</option>
                  <option value="Dozen">Buy: Dozen</option>
                  <option value="KG">Buy: KG</option>
                  <option value="Piece">Buy: Piece</option>
                </select>
                <select
                  value={prodForm.salesUnit}
                  onChange={(e) =>
                    setProdForm({ ...prodForm, salesUnit: e.target.value, unit: e.target.value })
                  }
                  className="w-1/3 border-l border-[#DCE8CF] px-2.5 py-2 text-xs font-semibold outline-none bg-transparent"
                >
                  <option value="KG">Sell: KG</option>
                  <option value="Piece">Sell: Piece</option>
                </select>
                <input
                  type="number"
                  step="0.001"
                  min="0.001"
                  placeholder={`1 ${prodForm.purchaseUnit} = ? ${prodForm.salesUnit}`}
                  value={prodForm.conversionQty}
                  onChange={(e) => setProdForm({ ...prodForm, conversionQty: e.target.value })}
                  className="w-1/3 border-l border-[#DCE8CF] px-2.5 py-2 text-xs outline-none bg-transparent"
                />
              </div>
              <input
                type="number"
                step="0.01"
                placeholder="Purchase Price (₹)"
                value={prodForm.purchasePrice}
                onChange={(e) => setProdForm({ ...prodForm, purchasePrice: e.target.value })}
                className="px-3 py-2 rounded-xl border border-[#DCE8CF] text-sm"
              />
              <input
                required
                type="number"
                step="0.01"
                placeholder="Sales Price / B2C (₹)"
                value={prodForm.b2cPrice}
                onChange={(e) => setProdForm({ ...prodForm, b2cPrice: e.target.value })}
                className="px-3 py-2 rounded-xl border border-[#DCE8CF] text-sm"
              />
              <input
                required
                type="number"
                step="0.01"
                placeholder="B2B Business Price (₹)"
                value={prodForm.b2bPrice}
                onChange={(e) => setProdForm({ ...prodForm, b2bPrice: e.target.value })}
                className="px-3 py-2 rounded-xl border border-[#DCE8CF] text-sm"
              />
              <input
                type="number"
                step="0.001"
                placeholder="Min Stock Alert"
                value={prodForm.minStockAlert}
                onChange={(e) => setProdForm({ ...prodForm, minStockAlert: e.target.value })}
                className="px-3 py-2 rounded-xl border border-[#DCE8CF] text-sm"
              />
              <input
                required
                type="number"
                step="0.001"
                placeholder="Initial Stock (0)"
                value={prodForm.stock}
                onChange={(e) => setProdForm({ ...prodForm, stock: e.target.value })}
                className="px-3 py-2 rounded-xl border border-[#DCE8CF] text-sm"
              />
            </div>
            <div className="space-y-2">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {(
                  [
                    { slot: "imageUrl", label: "Product Image", required: true },
                    { slot: "imageUrl2", label: "Additional Image 2 (Optional)", required: false },
                    { slot: "imageUrl3", label: "Additional Image 3 (Optional)", required: false },
                  ] as const
                ).map(({ slot, label, required }) => {
                  const previewUrl = prodForm[slot];
                  const isSlotUploading = uploadingSlot === slot;
                  return (
                    <div
                      key={slot}
                      className="rounded-xl border border-dashed border-[#CBE0B5] bg-[#FAFCF7] p-3 flex flex-col justify-between gap-2"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold text-[#1E5C0A]">
                          {label}
                          {required && <span className="text-red-500 ml-0.5">*</span>}
                        </span>
                        {previewUrl && !isSlotUploading && (
                          <span className="text-[10px] font-bold text-[#2F7A11] bg-[#E8F5DF] px-2 py-0.5 rounded-full">
                            ✓ Image selected
                          </span>
                        )}
                      </div>

                      {previewUrl ? (
                        <div className="flex items-center gap-2.5">
                          <img
                            src={previewUrl}
                            alt={label}
                            className="w-12 h-12 rounded-xl object-cover border border-[#DCE8CF] bg-white shrink-0"
                          />
                          <div className="flex flex-wrap items-center gap-1.5">
                            <label className="px-2.5 py-1.5 rounded-lg bg-[#EFF8E5] text-[#28630E] text-[11px] font-bold cursor-pointer hover:bg-[#E2F2D1] transition-colors">
                              {isSlotUploading ? "Uploading image..." : "Change Image"}
                              <input
                                type="file"
                                accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
                                disabled={uploadingImage || savingProduct}
                                className="hidden"
                                onChange={async (e) => {
                                  const file = e.target.files?.[0];
                                  e.target.value = "";
                                  await handleProductImageSelect(file, slot);
                                }}
                              />
                            </label>
                            <button
                              type="button"
                              disabled={uploadingImage || savingProduct}
                              onClick={() => setProdForm((prev) => ({ ...prev, [slot]: "" }))}
                              className="px-2.5 py-1.5 rounded-lg border border-red-200 text-red-600 text-[11px] font-bold hover:bg-red-50 cursor-pointer disabled:opacity-50"
                            >
                              Remove
                            </button>
                          </div>
                        </div>
                      ) : (
                        <label className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-white border border-[#DCE8CF] text-[#28630E] text-xs font-bold cursor-pointer hover:bg-[#EFF8E5] transition-colors">
                          {isSlotUploading ? (
                            <span>Uploading image...</span>
                          ) : (
                            <>
                              <Upload className="w-3.5 h-3.5 shrink-0" />
                              <span>Upload Image</span>
                            </>
                          )}
                          <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
                            disabled={uploadingImage || savingProduct}
                            className="hidden"
                            onChange={async (e) => {
                              const file = e.target.files?.[0];
                              e.target.value = "";
                              await handleProductImageSelect(file, slot);
                            }}
                          />
                        </label>
                      )}
                      {!previewUrl && (
                        <p className="text-[10px] text-gray-400 flex items-center gap-1">
                          <ImageIcon className="w-3 h-3" /> JPG, PNG, WEBP up to 5 MB
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
              {productFormError && !editingProduct && (
                <p className="text-xs font-semibold text-red-600">{productFormError}</p>
              )}
            </div>
            <input
              placeholder="Product Description"
              value={prodForm.description}
              onChange={(e) => setProdForm({ ...prodForm, description: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#DCE8CF] text-sm"
            />
            <div className="flex items-center gap-4 text-xs font-semibold">
              <label className="flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={prodForm.isFeatured}
                  onChange={(e) => setProdForm({ ...prodForm, isFeatured: e.target.checked })}
                />
                Featured
              </label>
              <label className="flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={prodForm.isAvailable}
                  onChange={(e) => setProdForm({ ...prodForm, isAvailable: e.target.checked })}
                />
                Available
              </label>
              <button
                type="submit"
                disabled={savingProduct || uploadingImage}
                className="ml-auto px-5 py-2 rounded-xl bg-[#478D19] text-white font-bold flex items-center gap-1 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
              >
                <Plus className="w-4 h-4" />{" "}
                {uploadingImage
                  ? "Uploading Image..."
                  : savingProduct
                  ? editingProduct
                    ? "Saving Changes..."
                    : "Adding Product..."
                  : editingProduct
                  ? "Update Product"
                  : "Add Product"}
              </button>
            </div>
          </form>

          {/* Mobile Product Cards */}
          <div className="md:hidden space-y-3">
            {products.map((p) => (
              <div
                key={p.id}
                className="bg-white rounded-2xl border border-[#E5EEDB] p-4 shadow-xs space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <img
                      src={p.images?.[0]?.url || "/images/products/tomato.jpg"}
                      alt={p.name}
                      className="w-11 h-11 rounded-xl object-cover border border-[#E5EEDB] shrink-0 bg-[#FAFCF7]"
                    />
                    <div className="min-w-0">
                      <p className="font-extrabold text-sm text-[#1B2418] truncate">{p.name}</p>
                      <p className="text-[11px] text-gray-500 truncate">{p.category?.name}</p>
                    </div>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full bg-[#EFF8E5] text-[#28630E] text-[11px] font-bold whitespace-nowrap shrink-0">
                    Stock: {p.stock}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs bg-[#FAFCF7] p-2.5 rounded-xl border border-[#E5EEDB]">
                  <div>
                    <span className="text-gray-500">B2C:</span>{" "}
                    <b className="text-[#1B2418]">
                      ₹{p.b2cPrice}/{p.unit}
                    </b>
                  </div>
                  <div>
                    <span className="text-gray-500">B2B:</span>{" "}
                    <b className="text-[#E78A2D]">
                      ₹{p.b2bPrice}/{p.unit}
                    </b>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingProduct(p);
                      setProdForm({
                        name: p.name,
                        categoryId: p.categoryId,
                        unit: p.unit,
                        purchaseUnit: p.purchaseUnit || "Box",
                        salesUnit: p.salesUnit || p.unit || "KG",
                        conversionQty: String(p.conversionQty ?? 25),
                        purchasePrice: String(p.purchasePrice ?? 0),
                        minStockAlert: String(p.minStockAlert ?? 10),
                        b2cPrice: String(p.b2cPrice),
                        b2bPrice: String(p.b2bPrice),
                        stock: String(p.stock),
                        description: p.description,
                        imageUrl: p.images?.[0]?.url || "",
                        imageUrl2: p.images?.[1]?.url || "",
                        imageUrl3: p.images?.[2]?.url || "",
                        isFeatured: p.isFeatured,
                        isAvailable: p.isAvailable,
                      });
                    }}
                    className="flex-1 py-2 rounded-xl bg-[#478D19] text-white text-xs font-bold cursor-pointer"
                  >
                    Edit Product
                  </button>
                  <button
                    type="button"
                    disabled={deletingProductId === p.id}
                    onClick={() => handleDeleteProduct(p.id)}
                    className="px-3.5 py-2 rounded-xl border border-red-200 text-red-600 text-xs font-bold flex items-center gap-1 cursor-pointer disabled:opacity-60"
                  >
                    <Trash2 className="w-3.5 h-3.5" />{" "}
                    {deletingProductId === p.id ? "Deleting Product..." : "Delete"}
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="hidden md:block bg-white rounded-2xl border border-[#E5EEDB] overflow-x-auto shadow-xs">
            <table className="w-full text-xs text-left">
              <thead className="bg-[#FAFCF7] text-gray-600">
                <tr>
                  <th className="p-3">Product</th>
                  <th className="p-3">Category</th>
                  <th className="p-3">B2C Price</th>
                  <th className="p-3">B2B Price</th>
                  <th className="p-3">Stock</th>
                  <th className="p-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5EEDB]">
                {products.map((p) => (
                  <tr key={p.id}>
                    <td className="p-3 font-bold">
                      <div className="flex items-center gap-2.5">
                        <img
                          src={p.images?.[0]?.url || "/images/products/tomato.jpg"}
                          alt={p.name}
                          className="w-9 h-9 rounded-lg object-cover border border-[#E5EEDB] shrink-0 bg-[#FAFCF7]"
                        />
                        <span>{p.name}</span>
                      </div>
                    </td>
                    <td className="p-3">{p.category?.name}</td>
                    <td className="p-3">
                      ₹{p.b2cPrice} / {formatUnitLabel(p.unit)}
                    </td>
                    <td className="p-3 text-[#E78A2D] font-bold">
                      ₹{p.b2bPrice} / {formatUnitLabel(p.unit)}
                    </td>
                    <td className="p-3">{p.stock}</td>
                    <td className="p-3 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={async () => {
                          const res = await fetch("/api/admin/products", {
                            method: "PATCH",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({
                              id: p.id,
                              isAvailable: !p.isAvailable,
                            }),
                          });
                          if (res.ok) {
                            showToast(
                              !p.isAvailable
                                ? `${p.name} is now VISIBLE (In Season)`
                                : `${p.name} is now HIDDEN (Off Season)`
                            );
                            void loadAll();
                          }
                        }}
                        className={`px-2 py-1 rounded-lg text-[10px] font-bold cursor-pointer ${
                          p.isAvailable
                            ? "bg-green-100 text-green-800"
                            : "bg-gray-200 text-gray-600"
                        }`}
                        title="Toggle Seasonal Visibility (B2B & B2C)"
                      >
                        {p.isAvailable ? "Shown" : "Hidden"}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingProduct(p);
                          setProdForm({
                            name: p.name,
                            categoryId: p.categoryId,
                            unit: p.unit,
                            purchaseUnit: p.purchaseUnit || "Box",
                            salesUnit: p.salesUnit || p.unit || "KG",
                            conversionQty: String(p.conversionQty ?? 25),
                            purchasePrice: String(p.purchasePrice ?? 0),
                            minStockAlert: String(p.minStockAlert ?? 10),
                            b2cPrice: String(p.b2cPrice),
                            b2bPrice: String(p.b2bPrice),
                            stock: String(p.stock),
                            description: p.description,
                            imageUrl: p.images?.[0]?.url || "",
                            imageUrl2: p.images?.[1]?.url || "",
                            imageUrl3: p.images?.[2]?.url || "",
                            isFeatured: p.isFeatured,
                            isAvailable: p.isAvailable,
                          });
                        }}
                        className="text-[#478D19] font-bold hover:underline cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteProduct(p.id)}
                        className="text-red-500 p-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Edit Product Popup Modal */}
          {editingProduct && (
            <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
              <form
                onSubmit={handleSaveProduct}
                className="bg-white rounded-3xl border border-[#E5EEDB] p-5 sm:p-6 max-w-xl w-full max-h-[90vh] overflow-y-auto space-y-3.5 shadow-2xl"
              >
                <div className="flex items-center justify-between pb-2 border-b border-[#E5EEDB]">
                  <h3 className="font-extrabold text-base text-[#1E5C0A]">
                    Edit Product: {editingProduct.name}
                  </h3>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingProduct(null);
                      resetProdForm();
                    }}
                    className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500 cursor-pointer"
                  >
                    ✕
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-gray-600 mb-1">
                      Product Name
                    </label>
                    <input
                      required
                      value={prodForm.name}
                      onChange={(e) => setProdForm({ ...prodForm, name: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-[#DCE8CF] text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-gray-600 mb-1">
                      Category
                    </label>
                    <select
                      value={prodForm.categoryId}
                      onChange={(e) => setProdForm({ ...prodForm, categoryId: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-[#DCE8CF] text-sm bg-white"
                    >
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-gray-600 mb-1">
                      Unit
                    </label>
                    <select
                      value={prodForm.unit}
                      onChange={(e) => setProdForm({ ...prodForm, unit: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-[#DCE8CF] text-sm bg-white"
                    >
                      <option value="kg">kg</option>
                      <option value="bunch">bunch</option>
                      <option value="piece">piece</option>
                      <option value="pack">pack</option>
                      <option value="dozen">dozen</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-gray-600 mb-1">
                      Stock Quantity
                    </label>
                    <input
                      required
                      type="number"
                      value={prodForm.stock}
                      onChange={(e) => setProdForm({ ...prodForm, stock: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-[#DCE8CF] text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-gray-600 mb-1">
                      B2C Retail Price (₹)
                    </label>
                    <input
                      required
                      type="number"
                      value={prodForm.b2cPrice}
                      onChange={(e) => setProdForm({ ...prodForm, b2cPrice: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-[#DCE8CF] text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-gray-600 mb-1">
                      B2B Business Price (₹)
                    </label>
                    <input
                      required
                      type="number"
                      value={prodForm.b2bPrice}
                      onChange={(e) => setProdForm({ ...prodForm, b2bPrice: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-[#DCE8CF] text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-gray-600 mb-1">
                    Product Image <span className="text-red-500">*</span>
                  </label>
                  <div className="rounded-xl border border-dashed border-[#CBE0B5] bg-[#FAFCF7] p-3 space-y-2">
                    {prodForm.imageUrl ? (
                      <div className="flex items-center gap-3">
                        <img
                          src={prodForm.imageUrl}
                          alt="Product Preview"
                          className="w-14 h-14 rounded-xl object-cover border border-[#DCE8CF] bg-white shrink-0"
                        />
                        <div className="flex-1 min-w-0 space-y-1.5">
                          <div className="text-[11px] font-bold text-[#2F7A11]">
                            {uploadingSlot === "imageUrl"
                              ? "Uploading image..."
                              : "✓ Image selected"}
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            <label className="px-3 py-1.5 rounded-lg bg-[#EFF8E5] text-[#28630E] text-xs font-bold cursor-pointer hover:bg-[#E2F2D1] transition-colors">
                              {uploadingSlot === "imageUrl" ? "Uploading..." : "Change Image"}
                              <input
                                type="file"
                                accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
                                disabled={uploadingImage || savingProduct}
                                className="hidden"
                                onChange={async (e) => {
                                  const file = e.target.files?.[0];
                                  e.target.value = "";
                                  await handleProductImageSelect(file, "imageUrl");
                                }}
                              />
                            </label>
                            <button
                              type="button"
                              disabled={uploadingImage || savingProduct}
                              onClick={() =>
                                setProdForm((prev) => ({ ...prev, imageUrl: "" }))
                              }
                              className="px-3 py-1.5 rounded-lg border border-red-200 text-red-600 text-xs font-bold hover:bg-red-50 cursor-pointer disabled:opacity-50"
                            >
                              Remove
                            </button>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <label className="flex flex-col items-center justify-center gap-1 py-3 px-4 rounded-xl bg-white border border-[#DCE8CF] text-[#28630E] text-xs font-bold cursor-pointer hover:bg-[#EFF8E5] transition-colors">
                        {uploadingSlot === "imageUrl" ? (
                          <span>Uploading image...</span>
                        ) : (
                          <>
                            <Upload className="w-4 h-4" />
                            <span>Upload Image</span>
                            <span className="text-[10px] font-normal text-gray-400">
                              JPG, PNG, WEBP up to 5 MB
                            </span>
                          </>
                        )}
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
                          disabled={uploadingImage || savingProduct}
                          className="hidden"
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            e.target.value = "";
                            await handleProductImageSelect(file, "imageUrl");
                          }}
                        />
                      </label>
                    )}
                  </div>
                  {productFormError && editingProduct && (
                    <p className="text-xs font-semibold text-red-600 mt-1.5">
                      {productFormError}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-gray-600 mb-1">
                    Description
                  </label>
                  <textarea
                    rows={2}
                    value={prodForm.description}
                    onChange={(e) => setProdForm({ ...prodForm, description: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#DCE8CF] text-sm"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-4 text-xs font-semibold pt-1">
                  <label className="flex items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={prodForm.isFeatured}
                      onChange={(e) =>
                        setProdForm({ ...prodForm, isFeatured: e.target.checked })
                      }
                    />
                    Featured
                  </label>
                  <label className="flex items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={prodForm.isAvailable}
                      onChange={(e) =>
                        setProdForm({ ...prodForm, isAvailable: e.target.checked })
                      }
                    />
                    Available
                  </label>
                </div>

                <div className="flex gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingProduct(null);
                      resetProdForm();
                    }}
                    className="flex-1 py-2.5 rounded-xl border border-gray-200 text-xs font-bold text-gray-700 hover:bg-gray-50 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={savingProduct || uploadingImage}
                    className="flex-1 py-2.5 rounded-xl bg-[#478D19] text-white text-xs font-bold hover:bg-[#387113] cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    {uploadingImage
                      ? "Uploading Image..."
                      : savingProduct
                      ? "Saving Changes..."
                      : "Save Changes"}
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      )}

      {/* CATEGORIES */}
      {section === "categories" && (
        <div className="space-y-6">
          <h1 className="text-2xl font-extrabold text-[#1B2418]">Category Management</h1>
          <form
            onSubmit={handleAddCategory}
            className="bg-white rounded-2xl border border-[#E5EEDB] p-5 grid grid-cols-1 sm:grid-cols-4 gap-3"
          >
            <input
              required
              placeholder="Category Name"
              value={catForm.name}
              onChange={(e) => setCatForm({ ...catForm, name: e.target.value })}
              className="px-3 py-2 rounded-xl border border-[#DCE8CF] text-sm"
            />
            <input
              placeholder="Image URL"
              value={catForm.imageUrl}
              onChange={(e) => setCatForm({ ...catForm, imageUrl: e.target.value })}
              className="px-3 py-2 rounded-xl border border-[#DCE8CF] text-sm"
            />
            <input
              type="number"
              placeholder="Order"
              value={catForm.displayOrder}
              onChange={(e) => setCatForm({ ...catForm, displayOrder: e.target.value })}
              className="px-3 py-2 rounded-xl border border-[#DCE8CF] text-sm"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-[#478D19] text-white font-bold text-sm cursor-pointer"
            >
              Add Category
            </button>
          </form>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {categories.map((c) => {
              const isSelected = selectedCategoryId === c.id;
              return (
                <div
                  key={c.id}
                  onClick={() => setSelectedCategoryId(isSelected ? null : c.id)}
                  className={`bg-white rounded-2xl border p-4 flex items-center justify-between cursor-pointer transition ${
                    isSelected
                      ? "border-[#478D19] ring-2 ring-[#478D19]/20"
                      : "border-[#E5EEDB] hover:border-[#478D19]/50"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <img src={c.imageUrl} alt={c.name} className="w-12 h-12 object-contain" />
                    <div>
                      <p className="font-bold text-sm">{c.name}</p>
                      <p className="text-xs text-gray-500">
                        {c._count?.products || 0} products · Click to manage
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      void toggleCategoryActive(c);
                    }}
                    className={`px-3 py-1 rounded-full text-xs font-bold cursor-pointer ${
                      c.isActive ? "bg-green-100 text-green-800" : "bg-gray-100 text-gray-500"
                    }`}
                  >
                    {c.isActive ? "Active" : "Deactivated"}
                  </button>
                </div>
              );
            })}
          </div>

          {/* Selected Category Inside View: Deactivate Category or Individual Products */}
          {selectedCategoryId && (() => {
            const selectedCat = categories.find((c) => c.id === selectedCategoryId);
            if (!selectedCat) return null;
            const catProducts = products.filter((p) => p.categoryId === selectedCat.id);
            return (
              <div className="bg-white rounded-2xl border border-[#DCE8CF] p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#E5EEDB]">
                  <div>
                    <h2 className="text-lg font-extrabold text-[#1B2418]">
                      {selectedCat.name} — Category Controls
                    </h2>
                    <p className="text-xs text-gray-500">
                      {catProducts.length} item(s) in {selectedCat.name}. Deactivate the entire category or toggle individual items below.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void toggleCategoryActive(selectedCat)}
                      className={`px-4 py-2 rounded-xl text-xs font-bold cursor-pointer ${
                        selectedCat.isActive
                          ? "bg-red-600 text-white hover:bg-red-700"
                          : "bg-[#478D19] text-white hover:bg-[#387212]"
                      }`}
                    >
                      {selectedCat.isActive ? "Deactivate Category" : "Activate Category"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedCategoryId(null)}
                      className="px-3 py-2 rounded-xl border border-gray-200 text-xs font-bold cursor-pointer"
                    >
                      Close
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-96 overflow-y-auto">
                  {catProducts.map((p) => (
                    <div
                      key={p.id}
                      className="flex items-center justify-between gap-2 p-2.5 rounded-xl border border-[#E5EEDB] bg-[#FAFCF7] text-xs"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <img
                          src={p.images?.[0]?.url || "/images/products/tomato.jpg"}
                          alt={p.name}
                          className="w-8 h-8 rounded-lg object-cover shrink-0"
                        />
                        <span className="font-semibold text-[#1B2418] truncate">{p.name}</span>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          const res = await fetch("/api/admin/products", {
                            method: "PATCH",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ id: p.id, isAvailable: !p.isAvailable }),
                          });
                          if (res.ok) {
                            showToast(
                              !p.isAvailable
                                ? `${p.name} activated!`
                                : `${p.name} deactivated!`
                            );
                            void loadAll();
                          }
                        }}
                        className={`px-2.5 py-1 rounded-full text-[10px] font-bold shrink-0 cursor-pointer ${
                          p.isAvailable
                            ? "bg-green-100 text-green-800"
                            : "bg-red-100 text-red-700"
                        }`}
                      >
                        {p.isAvailable ? "Active" : "Deactivated"}
                      </button>
                    </div>
                  ))}
                  {catProducts.length === 0 && (
                    <p className="text-xs text-gray-400 col-span-full py-4 text-center">
                      No products in this category.
                    </p>
                  )}
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {/* ORDERS & INVOICES */}
      {(section === "orders" || section === "invoices") && (
        <div className="space-y-5">
          <h1 className="text-2xl font-extrabold text-[#1B2418]">
            {section === "invoices" ? "Invoice Management" : "Orders Management"}
          </h1>
          <div className="flex flex-wrap gap-2.5">
            <input
              placeholder="Search Order ID or customer..."
              value={orderSearch}
              onChange={(e) => setOrderSearch(e.target.value)}
              className="px-3.5 py-2 rounded-xl border border-[#DCE8CF] bg-white text-sm"
            />
            <select
              value={orderStatusFilter}
              onChange={(e) => setOrderStatusFilter(e.target.value)}
              className="px-3.5 py-2 rounded-xl border border-[#DCE8CF] bg-white text-sm"
            >
              <option value="ALL">All Statuses</option>
              <option value="PLACED">New / Placed</option>
              <option value="CONFIRMED">Pending / Confirmed</option>
              <option value="ASSIGNED">Assigned</option>
              <option value="ACCEPTED">Accepted</option>
              <option value="PREPARING">Preparing</option>
              <option value="READY_FOR_PICKUP">Ready for Pickup</option>
              <option value="PACKED">Packed</option>
              <option value="OUT_FOR_DELIVERY">Out for Delivery</option>
              <option value="DELIVERED">Delivered</option>
              <option value="CANCELLED">Cancelled</option>
            </select>
            <select
              value={orderDriverFilter}
              onChange={(e) => setOrderDriverFilter(e.target.value)}
              className="px-3.5 py-2 rounded-xl border border-[#DCE8CF] bg-white text-sm"
            >
              <option value="ALL">All Driver Partners</option>
              <option value="UNASSIGNED">Pending Assignment</option>
              {activeDrivers.map((d) => (
                <option key={d.id} value={d.riderCode}>
                  {d.user.name} ({d.riderCode})
                </option>
              ))}
            </select>
            <input
              type="date"
              value={orderDateFilter}
              onChange={(e) => setOrderDateFilter(e.target.value)}
              className="px-3.5 py-2 rounded-xl border border-[#DCE8CF] bg-white text-sm"
            />
            {orderDateFilter && (
              <button
                type="button"
                onClick={() => setOrderDateFilter("")}
                className="px-3 py-2 rounded-xl border border-gray-200 bg-white text-xs font-bold text-gray-600"
              >
                Clear Date
              </button>
            )}
          </div>

          {editingOrder && (
            <form
              onSubmit={handleUpdateOrder}
              className="bg-white rounded-2xl border-2 border-[#478D19] p-5 space-y-3 shadow-md"
            >
              <h2 className="font-bold text-base">Update Order {editingOrder.orderNumber}</h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <select
                  value={orderUpdateForm.status}
                  onChange={(e) =>
                    setOrderUpdateForm({ ...orderUpdateForm, status: e.target.value })
                  }
                  className="px-3 py-2 rounded-xl border border-[#DCE8CF] text-sm"
                >
                  <option value="PLACED">Order Placed</option>
                  <option value="CONFIRMED">Confirmed</option>
                  <option value="PROCESSING">Processing</option>
                  <option value="PACKED">Packed</option>
                  <option value="OUT_FOR_DELIVERY">Out for Delivery</option>
                  <option value="DELIVERED">Delivered</option>
                </select>
                <input
                  placeholder="Expected Date"
                  value={orderUpdateForm.deliveryDate}
                  onChange={(e) =>
                    setOrderUpdateForm({ ...orderUpdateForm, deliveryDate: e.target.value })
                  }
                  className="px-3 py-2 rounded-xl border border-[#DCE8CF] text-sm"
                />
                <input
                  placeholder="Expected Time (e.g. 08:00 AM)"
                  value={orderUpdateForm.expectedDeliveryTime}
                  onChange={(e) =>
                    setOrderUpdateForm({
                      ...orderUpdateForm,
                      expectedDeliveryTime: e.target.value,
                    })
                  }
                  className="px-3 py-2 rounded-xl border border-[#DCE8CF] text-sm"
                />
              </div>
              <input
                placeholder="Delivery Note for Customer Tracking"
                value={orderUpdateForm.deliveryNotes}
                onChange={(e) =>
                  setOrderUpdateForm({ ...orderUpdateForm, deliveryNotes: e.target.value })
                }
                className="w-full px-3 py-2 rounded-xl border border-[#DCE8CF] text-sm"
              />
              <div className="flex gap-2">
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#478D19] text-white text-xs font-bold cursor-pointer"
                >
                  Save &amp; Notify Customer
                </button>
                <button
                  type="button"
                  onClick={() => setEditingOrder(null)}
                  className="px-4 py-2 rounded-xl border text-xs font-bold cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}

          {/* Mobile Orders Cards */}
          <div className="md:hidden space-y-3">
            {filteredOrders.map((o) => {
              const totalQty = o.items.reduce((s, i) => s + Number(i.quantity || 0), 0);
              const displayStatus = (o.riderAssignment?.status || o.status).replaceAll("_", " ");
              return (
                <div
                  key={o.id}
                  className="bg-white rounded-2xl border border-[#E5EEDB] p-4 shadow-xs space-y-3"
                >
                  <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#E5EEDB]">
                    <div className="min-w-0">
                      <span className="font-extrabold text-sm text-[#1B2418]">
                        #{o.orderNumber}
                      </span>
                      <span className="ml-2 px-2 py-0.5 rounded-full bg-[#EFF8E5] text-[#28630E] text-[10px] font-bold whitespace-nowrap">
                        {displayStatus}
                      </span>
                    </div>
                    <span className="font-extrabold text-sm text-[#478D19] whitespace-nowrap">
                      ₹{o.totalAmount}
                    </span>
                  </div>

                  <div className="space-y-1 text-xs">
                    <div className="font-bold text-[#1B2418]">
                      {o.user?.businessProfile?.businessName || o.user?.name}
                    </div>
                    <div className="text-gray-600 flex items-center justify-between gap-2">
                      <span>
                        {o.items.length} items ({totalQty} qty) · {o.buyerAccountType}
                      </span>
                      <span className="whitespace-nowrap">{o.deliveryDate}</span>
                    </div>
                    <div className="pt-0.5">
                      <span className="text-gray-500">Driver: </span>
                      {o.riderAssignment?.rider?.user?.name ? (
                        <span className="px-2 py-0.5 rounded-full bg-[#EFF8E5] text-[#28630E] font-bold text-[11px]">
                          {o.riderAssignment.rider.user.name}
                        </span>
                      ) : (
                        <span className="text-amber-700 font-bold text-[11px]">
                          Pending Assignment
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-1">
                    {o.status === "PLACED" && (
                      <button
                        type="button"
                        onClick={async () => {
                          const res = await fetch("/api/admin/orders", {
                            method: "PATCH",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({
                              orderId: o.id,
                              status: "CONFIRMED",
                              note: "Order accepted by Admin",
                            }),
                          });
                          if (res.ok) {
                            showToast(`Order #${o.orderNumber} accepted!`);
                            void loadAll();
                          }
                        }}
                        className="col-span-2 py-2 px-2.5 rounded-xl bg-amber-500 text-white font-bold text-xs whitespace-nowrap cursor-pointer"
                      >
                        Accept Order
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setDetailOrder(o);
                        setAssignDriverId(activeDrivers[0]?.id || "");
                      }}
                      className="py-2 px-2.5 rounded-xl bg-[#478D19] text-white font-bold text-xs whitespace-nowrap cursor-pointer"
                    >
                      View / Assign
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingOrder(o);
                        setOrderUpdateForm({
                          status: o.status,
                          deliveryDate: o.deliveryDate,
                          expectedDeliveryTime: o.expectedDeliveryTime || "",
                          deliveryNotes: o.deliveryNotes || "",
                        });
                      }}
                      className="py-2 px-2.5 rounded-xl bg-[#EFF8E5] text-[#28630E] font-bold text-xs whitespace-nowrap cursor-pointer"
                    >
                      Update Status
                    </button>
                    <button
                      type="button"
                      onClick={() => downloadOrderInvoicePdf(o)}
                      className="py-2 px-2.5 rounded-xl border border-[#DCE8CF] text-[#28630E] font-bold text-xs flex items-center justify-center gap-1 whitespace-nowrap cursor-pointer"
                    >
                      <FileText className="w-3.5 h-3.5 shrink-0" /> Invoice PDF
                    </button>
                    <button
                      type="button"
                      onClick={() => downloadPackingSlipPdf(o)}
                      className="py-2 px-2.5 rounded-xl border border-amber-200 text-amber-800 font-bold text-xs flex items-center justify-center gap-1 whitespace-nowrap cursor-pointer"
                    >
                      <ClipboardList className="w-3.5 h-3.5 shrink-0" /> Packing Slip
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="hidden md:block bg-white rounded-2xl border border-[#E5EEDB] overflow-x-auto shadow-xs">
            <table className="w-full text-xs text-left">
              <thead className="bg-[#FAFCF7] text-gray-600">
                <tr>
                  <th className="p-3">Order ID</th>
                  <th className="p-3">Customer</th>
                  <th className="p-3">Items</th>
                  <th className="p-3">Total</th>
                  <th className="p-3">Driver Partner</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5EEDB]">
                {filteredOrders.map((o) => (
                  <tr key={o.id}>
                    <td className="p-3 font-bold">#{o.orderNumber}</td>
                    <td className="p-3">
                      <p className="font-semibold">
                        {o.user?.businessProfile?.businessName || o.user?.name}
                      </p>
                      <p className="text-[10px] text-gray-500">
                        {o.buyerAccountType} · {o.deliveryDate}
                      </p>
                    </td>
                    <td className="p-3">
                      {o.items.length} items (
                      {o.items.reduce((s, i) => s + Number(i.quantity || 0), 0)} qty)
                    </td>
                    <td className="p-3 font-bold">₹{o.totalAmount}</td>
                    <td className="p-3">
                      {o.riderAssignment?.rider?.user?.name ? (
                        <span className="px-2 py-0.5 rounded-full bg-[#EFF8E5] text-[#28630E] font-bold text-[10px]">
                          {o.riderAssignment.rider.user.name}
                        </span>
                      ) : (
                        <span className="text-amber-700 font-semibold text-[10px]">
                          Pending Assignment
                        </span>
                      )}
                    </td>
                    <td className="p-3 font-semibold">
                      {(o.riderAssignment?.status || o.status).replaceAll("_", " ")}
                    </td>
                    <td className="p-3 flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setDetailOrder(o);
                          setAssignDriverId(activeDrivers[0]?.id || "");
                        }}
                        className="px-2.5 py-1 rounded-lg bg-[#478D19] text-white font-bold hover:bg-[#387113] cursor-pointer"
                      >
                        View / Assign
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingOrder(o);
                          setOrderUpdateForm({
                            status: o.status,
                            deliveryDate: o.deliveryDate,
                            expectedDeliveryTime: o.expectedDeliveryTime || "",
                            deliveryNotes: o.deliveryNotes || "",
                          });
                        }}
                        className="text-[#478D19] font-bold hover:underline cursor-pointer"
                      >
                        Update
                      </button>
                      <button
                        type="button"
                        onClick={() => downloadOrderInvoicePdf(o)}
                        className="text-[#28630E] font-bold hover:underline flex items-center gap-1 cursor-pointer"
                      >
                        <FileText className="w-3.5 h-3.5" /> Invoice
                      </button>
                      <button
                        type="button"
                        onClick={() => downloadPackingSlipPdf(o)}
                        className="text-amber-700 font-bold hover:underline flex items-center gap-1 cursor-pointer"
                      >
                        <ClipboardList className="w-3.5 h-3.5" /> Packing Slip
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Order Details, Complete Product List, Driver Assignment & A5 PDF Actions Modal */}
          {detailOrder && (
          <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-3 sm:p-4">
              <div className="bg-white rounded-3xl border border-[#E5EEDB] max-w-2xl w-full max-h-[90vh] overflow-y-auto p-4 sm:p-6 pb-7 space-y-4 shadow-2xl">
                <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#E5EEDB]">
                  <div className="min-w-0">
                    <h2 className="font-extrabold text-lg text-[#1E5C0A]">
                      Order #{detailOrder.orderNumber}
                    </h2>
                    <p className="text-xs text-gray-500 mt-0.5 leading-relaxed">
                      Placed: {new Date(detailOrder.createdAt).toLocaleString("en-IN")} · Delivery:{" "}
                      {detailOrder.deliveryDate}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDetailOrder(null)}
                    className="p-2 rounded-lg hover:bg-gray-100 shrink-0"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* Customer & Assignment Summary */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="p-3.5 rounded-2xl bg-[#FAFCF7] border border-[#E5EEDB] space-y-1">
                    <div className="font-extrabold text-[#1E5C0A]">Customer / Business</div>
                    <div className="font-bold text-sm">
                      {detailOrder.user?.businessProfile?.businessName || detailOrder.user?.name}
                    </div>
                    <div>Phone: {detailOrder.user?.mobile}</div>
                    <div>
                      Payment: {detailOrder.paymentMethod} ({detailOrder.paymentStatus})
                    </div>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-[#F4FAED] border border-[#DCE8CF] space-y-2">
                    <div className="font-extrabold text-[#1E5C0A]">Assign / Reassign Driver</div>
                    <div className="text-[11px] text-gray-600">
                      Current:{" "}
                      <b>
                        {detailOrder.riderAssignment?.rider?.user?.name || "Pending Assignment"}
                      </b>{" "}
                      ({detailOrder.riderAssignment?.status || detailOrder.status})
                    </div>
                    <div className="flex gap-2">
                      <select
                        value={assignDriverId}
                        onChange={(e) => setAssignDriverId(e.target.value)}
                        className="flex-1 px-2.5 py-2 rounded-xl border border-[#DCE8CF] bg-white text-xs"
                      >
                        <option value="">Select Active Driver...</option>
                        {activeDrivers.map((d) => (
                          <option key={d.id} value={d.id}>
                            {d.user.name} ({d.riderCode})
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        disabled={!assignDriverId || assigningDriver}
                        onClick={() => handleAssignDriver(detailOrder.id, assignDriverId)}
                        className="px-3.5 py-2 rounded-xl bg-[#478D19] text-white font-bold text-xs disabled:opacity-50 cursor-pointer"
                      >
                        {assigningDriver ? "..." : "Assign"}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Complete Vegetable Table */}
                <div className="border border-[#E5EEDB] rounded-2xl overflow-hidden">
                  <div className="bg-[#FAFCF7] px-3.5 py-2 text-xs font-extrabold text-[#1E5C0A] border-b border-[#E5EEDB]">
                    Complete Product List ({detailOrder.items.length} items)
                  </div>
                  <div className="max-h-60 overflow-y-auto overflow-x-auto">
                    <table className="w-full text-xs text-left">
                      <thead className="bg-gray-50 text-gray-600">
                        <tr>
                          <th className="p-2.5">#</th>
                          <th className="p-2.5">Vegetable</th>
                          <th className="p-2.5 text-right">Qty</th>
                          <th className="p-2.5">Unit</th>
                          <th className="p-2.5 text-right">Rate</th>
                          <th className="p-2.5 text-right">Amount</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {detailOrder.items.map((item, idx) => (
                          <tr key={idx}>
                            <td className="p-2.5">{idx + 1}</td>
                            <td className="p-2.5 font-semibold">{item.productName}</td>
                            <td className="p-2.5 text-right font-bold">{item.quantity}</td>
                            <td className="p-2.5">{item.unit}</td>
                            <td className="p-2.5 text-right">₹{item.unitPrice}</td>
                            <td className="p-2.5 text-right font-bold">
                              ₹{item.lineTotal ?? item.totalPrice ?? item.quantity * item.unitPrice}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <div className="bg-[#FAFCF7] px-3.5 py-2.5 border-t border-[#E5EEDB] flex justify-between items-center text-xs font-extrabold text-[#1E5C0A]">
                    <span>
                      Total Quantity:{" "}
                      {detailOrder.items.reduce((s, i) => s + Number(i.quantity || 0), 0)}
                    </span>
                    <span>Grand Total: ₹{detailOrder.totalAmount}</span>
                  </div>
                </div>

                {/* A5 Invoice & Packing Slip PDF Buttons */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() =>
                      setPdfPreview({
                        title: `A5 Invoice Preview · #${detailOrder.orderNumber}`,
                        url: getOrderInvoiceBlobUrl(detailOrder),
                      })
                    }
                    className="py-2.5 px-2.5 rounded-xl bg-[#EFF8E5] text-[#28630E] font-bold text-xs flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5 shrink-0" /> Preview Invoice
                  </button>
                  <button
                    type="button"
                    onClick={() => downloadOrderInvoicePdf(detailOrder)}
                    className="py-2.5 px-2.5 rounded-xl bg-[#478D19] text-white font-bold text-xs flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5 shrink-0" /> Download Invoice
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setPdfPreview({
                        title: `Packing Slip Preview · #${detailOrder.orderNumber}`,
                        url: getPackingSlipBlobUrl(detailOrder),
                      })
                    }
                    className="py-2.5 px-2.5 rounded-xl bg-amber-50 text-amber-800 font-bold text-xs flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5 shrink-0" /> Preview Slip
                  </button>
                  <button
                    type="button"
                    onClick={() => downloadPackingSlipPdf(detailOrder)}
                    className="py-2.5 px-2.5 rounded-xl bg-amber-600 text-white font-bold text-xs flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5 shrink-0" /> Packing Slip
                  </button>
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => printOrderInvoicePdf(detailOrder)}
                    className="flex-1 py-2 rounded-xl border border-[#DCE8CF] text-xs font-bold text-[#28630E] flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" /> Print Invoice (A5)
                  </button>
                  <button
                    type="button"
                    onClick={() => printPackingSlipPdf(detailOrder)}
                    className="flex-1 py-2 rounded-xl border border-amber-200 text-xs font-bold text-amber-800 flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" /> Print Packing Slip
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* PDF Preview Modal */}
          {pdfPreview && (
            <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
              <div className="bg-white rounded-3xl max-w-2xl w-full h-[85vh] flex flex-col overflow-hidden shadow-2xl">
                <div className="px-5 py-3.5 border-b border-[#E5EEDB] flex items-center justify-between">
                  <h3 className="font-extrabold text-sm text-[#1E5C0A]">{pdfPreview.title}</h3>
                  <button
                    type="button"
                    onClick={() => {
                      URL.revokeObjectURL(pdfPreview.url);
                      setPdfPreview(null);
                    }}
                    className="p-1.5 rounded-lg hover:bg-gray-100"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <iframe
                  title={pdfPreview.title}
                  src={pdfPreview.url}
                  className="flex-1 w-full border-0"
                />
              </div>
            </div>
          )}
        </div>
      )}

      {/* DOWNLOAD ORDER ITEMS (PROCUREMENT) */}
      {section === "download-items" && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-2xl font-extrabold text-[#1B2418]">
                Download Order Items List
              </h1>
              <p className="text-xs text-gray-500">
                Aggregated next-day procurement quantities across active orders
              </p>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={exportProcurementExcel}
                className="px-4 py-2 rounded-xl bg-[#478D19] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <FileSpreadsheet className="w-4 h-4" /> Export Excel
              </button>
              <button
                type="button"
                onClick={exportProcurementPdf}
                className="px-4 py-2 rounded-xl border border-[#478D19] text-[#28630E] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-4 h-4" /> Export PDF
              </button>
            </div>
          </div>

          {/* Mobile Procurement Cards */}
          <div className="md:hidden space-y-2.5">
            {procurement.map((p) => (
              <div
                key={`${p.productName}-${p.unit}`}
                className="bg-white rounded-2xl border border-[#E5EEDB] p-3.5 shadow-xs flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="font-bold text-sm text-[#1B2418] truncate">{p.productName}</p>
                  <p className="text-[11px] text-gray-500 truncate">
                    {p.orderCount} orders · {p.orderNumbers.join(", ")}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <span className="font-extrabold text-base text-[#478D19]">
                    {p.totalQuantity}
                  </span>{" "}
                  <span className="text-xs font-semibold text-gray-600">{p.unit}</span>
                </div>
              </div>
            ))}
          </div>

          <div className="hidden md:block bg-white rounded-2xl border border-[#E5EEDB] overflow-x-auto shadow-xs">
            <table className="w-full text-xs text-left">
              <thead className="bg-[#FAFCF7] text-gray-600">
                <tr>
                  <th className="p-3">Product Name</th>
                  <th className="p-3">Total Quantity Required</th>
                  <th className="p-3">Unit</th>
                  <th className="p-3">Order Count</th>
                  <th className="p-3">Order IDs</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5EEDB]">
                {procurement.map((p) => (
                  <tr key={`${p.productName}-${p.unit}`}>
                    <td className="p-3 font-bold">{p.productName}</td>
                    <td className="p-3 font-extrabold text-[#478D19] text-sm">
                      {p.totalQuantity}
                    </td>
                    <td className="p-3">{p.unit}</td>
                    <td className="p-3">{p.orderCount}</td>
                    <td className="p-3 text-gray-500">{p.orderNumbers.join(", ")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* USERS */}
      {section === "users" && (
        <div className="space-y-5">
          <h1 className="text-2xl font-extrabold text-[#1B2418]">Users &amp; B2B Management</h1>
          {/* Mobile Users Cards */}
          <div className="md:hidden space-y-3">
            {users.map((u) => (
              <div
                key={u.id}
                className="bg-white rounded-2xl border border-[#E5EEDB] p-4 shadow-xs space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-extrabold text-sm text-[#1B2418]">
                      {u.businessProfile?.businessName || u.name}
                    </p>
                    <p className="text-xs text-gray-500">
                      +91 {u.mobile} · {u._count.orders} orders
                    </p>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full bg-[#EFF8E5] text-[#28630E] text-[11px] font-bold whitespace-nowrap">
                    {u.accountType} ({u.businessStatus})
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {u.accountType === "B2B" && u.businessStatus !== "APPROVED" && (
                    <button
                      type="button"
                      onClick={() => handleUserAction(u.id, { businessStatus: "APPROVED" })}
                      className="flex-1 py-2 px-3 rounded-xl bg-[#478D19] text-white text-xs font-bold cursor-pointer"
                    >
                      Approve B2B
                    </button>
                  )}
                  {u.accountType === "B2B" && u.businessStatus === "PENDING" && (
                    <button
                      type="button"
                      onClick={() => handleUserAction(u.id, { businessStatus: "REJECTED" })}
                      className="flex-1 py-2 px-3 rounded-xl bg-red-100 text-red-700 text-xs font-bold cursor-pointer"
                    >
                      Reject
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          <div className="hidden md:block bg-white rounded-2xl border border-[#E5EEDB] overflow-x-auto shadow-xs">
            <table className="w-full text-xs text-left">
              <thead className="bg-[#FAFCF7] text-gray-600">
                <tr>
                  <th className="p-3">Name / Business</th>
                  <th className="p-3">Mobile</th>
                  <th className="p-3">Type</th>
                  <th className="p-3">B2B Status</th>
                  <th className="p-3">Orders</th>
                  <th className="p-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5EEDB]">
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className="p-3">
                      <p className="font-bold">{u.businessProfile?.businessName || u.name}</p>
                      {u.businessProfile?.gstNumber && (
                        <p className="text-[10px] text-gray-500">
                          GST: {u.businessProfile.gstNumber}
                        </p>
                      )}
                    </td>
                    <td className="p-3">{u.mobile}</td>
                    <td className="p-3 font-bold">{u.accountType}</td>
                    <td className="p-3">{u.businessStatus}</td>
                    <td className="p-3">{u._count.orders}</td>
                    <td className="p-3 flex flex-wrap gap-1.5">
                      {u.accountType === "B2B" && u.businessStatus !== "APPROVED" && (
                        <button
                          type="button"
                          onClick={() => handleUserAction(u.id, { businessStatus: "APPROVED" })}
                          className="px-2.5 py-1 rounded-lg bg-[#478D19] text-white font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <CheckCircle2 className="w-3 h-3" /> Approve
                        </button>
                      )}
                      {u.accountType === "B2B" && u.businessStatus === "PENDING" && (
                        <button
                          type="button"
                          onClick={() => handleUserAction(u.id, { businessStatus: "REJECTED" })}
                          className="px-2.5 py-1 rounded-lg bg-red-100 text-red-700 font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <XCircle className="w-3 h-3" /> Reject
                        </button>
                      )}
                      {u.accountType === "B2B" && u.businessStatus === "APPROVED" && (
                        <button
                          type="button"
                          onClick={() =>
                            handleUserAction(u.id, {
                              allowPayLater: !u.businessProfile?.allowPayLater,
                            })
                          }
                          className="px-2.5 py-1 rounded-lg border border-[#478D19] text-[#28630E] font-bold cursor-pointer"
                        >
                          {u.businessProfile?.allowPayLater ? "Disable COD" : "Enable COD"}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleUserAction(u.id, { isBlocked: !u.isBlocked })}
                        className="px-2.5 py-1 rounded-lg border border-gray-300 font-bold cursor-pointer"
                      >
                        {u.isBlocked ? "Unblock" : "Block"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* RIDERS */}
      {section === "riders" && <AdminRidersTab />}

      {/* PAYMENTS & REPORTS */}
      {(section === "payments" || section === "reports") && (
        <div className="space-y-5">
          <div className="flex items-center justify-between">
            <h1 className="text-2xl font-extrabold text-[#1B2418]">
              {section === "reports" ? "Sales & Analytics Reports" : "Payments & Transactions"}
            </h1>
            <button
              type="button"
              onClick={exportSalesExcel}
              className="px-4 py-2 rounded-xl bg-[#478D19] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <BarChart3 className="w-4 h-4" /> Export Sales Excel
            </button>
          </div>
          {stats && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-white rounded-2xl border border-[#E5EEDB] p-4">
                <p className="text-xs text-gray-500">Total Revenue</p>
                <p className="text-2xl font-black text-[#1E5C0A]">₹{stats.totalRevenue}</p>
              </div>
              <div className="bg-white rounded-2xl border border-[#E5EEDB] p-4">
                <p className="text-xs text-gray-500">B2B Wholesale Revenue</p>
                <p className="text-2xl font-black text-[#E78A2D]">₹{stats.b2bRevenue}</p>
              </div>
              <div className="bg-white rounded-2xl border border-[#E5EEDB] p-4">
                <p className="text-xs text-gray-500">B2C Retail Revenue</p>
                <p className="text-2xl font-black text-[#2563EB]">₹{stats.b2cRevenue}</p>
              </div>
            </div>
          )}
          {/* Mobile Payments Cards */}
          <div className="md:hidden space-y-2.5">
            {payments.map((p) => (
              <div
                key={p.id}
                className="bg-white rounded-2xl border border-[#E5EEDB] p-3.5 shadow-xs flex items-center justify-between gap-3"
              >
                <div>
                  <p className="font-extrabold text-sm text-[#1B2418]">#{p.order.orderNumber}</p>
                  <p className="text-[11px] text-gray-500">
                    {p.gateway} · {p.method || "UPI"} · {p.status}
                  </p>
                </div>
                <div className="font-extrabold text-sm text-[#478D19] whitespace-nowrap">
                  ₹{p.amount}
                </div>
              </div>
            ))}
          </div>

          <div className="hidden md:block bg-white rounded-2xl border border-[#E5EEDB] overflow-x-auto shadow-xs">
            <table className="w-full text-xs text-left">
              <thead className="bg-[#FAFCF7] text-gray-600">
                <tr>
                  <th className="p-3">Order ID</th>
                  <th className="p-3">Gateway</th>
                  <th className="p-3">Method</th>
                  <th className="p-3">Amount</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Ref ID</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5EEDB]">
                {payments.map((p) => (
                  <tr key={p.id}>
                    <td className="p-3 font-bold">{p.order.orderNumber}</td>
                    <td className="p-3">{p.gateway}</td>
                    <td className="p-3">{p.method || "-"}</td>
                    <td className="p-3 font-bold">₹{p.amount}</td>
                    <td className="p-3">{p.status}</td>
                    <td className="p-3 font-mono text-[10px]">{p.gatewayPaymentId || "-"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* NOTIFICATIONS */}
      {section === "notifications" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h1 className="text-2xl font-extrabold text-[#1B2418]">Admin Notifications</h1>
            <button
              type="button"
              onClick={async () => {
                await fetch("/api/notifications", {
                  method: "PATCH",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ markAll: true }),
                });
                loadAll();
              }}
              className="text-xs font-bold text-[#478D19] hover:underline cursor-pointer"
            >
              Mark all read
            </button>
          </div>
          <div className="space-y-2.5">
            {notifications.length === 0 ? (
              <div className="bg-white rounded-2xl border border-[#E5EEDB] p-8 text-center text-sm text-gray-500">
                No notifications yet.
              </div>
            ) : (
              notifications.map((n) => (
                <div
                  key={n.id}
                  className={`p-4 rounded-2xl border ${
                    n.isRead ? "bg-white border-[#E5EEDB]" : "bg-[#EFF8E5] border-[#478D19]/30"
                  }`}
                >
                  <p className="font-bold text-sm text-[#1B2418]">{n.title}</p>
                  <p className="text-xs text-gray-600 mt-0.5">{n.message}</p>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* DELIVERY & SETTINGS */}
      {(section === "delivery" || (section === "settings" && settings)) && (
        <div className="space-y-5 max-w-4xl">
          <h1 className="text-2xl font-extrabold text-[#1B2418] flex items-center gap-2">
            <Truck className="w-6 h-6 text-[#478D19]" />
            {section === "delivery" ? "Delivery Management" : "Store & Admin Settings"}
          </h1>

          {section === "delivery" && (
            <div className="bg-white rounded-2xl border border-[#E5EEDB] p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-bold text-sm text-[#1E5C0A]">
                  Active Deliveries &amp; Dispatch ({orders.filter((o) => o.status !== "DELIVERED" && o.status !== "CANCELLED").length})
                </h2>
              </div>
              {orders.filter((o) => o.status !== "DELIVERED" && o.status !== "CANCELLED").length === 0 ? (
                <p className="text-xs text-gray-500">No pending deliveries right now.</p>
              ) : (
                <div className="space-y-2.5">
                  {orders
                    .filter((o) => o.status !== "DELIVERED" && o.status !== "CANCELLED")
                    .map((ord) => (
                      <div
                        key={ord.id}
                        className="p-3.5 rounded-xl bg-[#FAFCF7] border border-[#E5EEDB] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                      >
                        <div>
                          <div className="font-extrabold text-sm text-[#1B2418]">
                            #{ord.orderNumber} · {ord.user?.businessProfile?.businessName || ord.user?.name}
                          </div>
                          <div className="text-gray-500 mt-0.5">
                            {ord.deliveryDate} · {ord.deliverySlotLabel} · ₹{ord.totalAmount} ({ord.paymentMethod})
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <select
                            value={ord.status}
                            onChange={async (e) => {
                              const nextStatus = e.target.value;
                              await fetch("/api/admin/orders", {
                                method: "PATCH",
                                headers: { "Content-Type": "application/json" },
                                body: JSON.stringify({ orderId: ord.id, status: nextStatus }),
                              });
                              showToast(`Order #${ord.orderNumber} updated to ${nextStatus}`);
                              await loadAll();
                            }}
                            className="px-2.5 py-1.5 rounded-lg border border-[#DCE8CF] bg-white font-bold text-xs"
                          >
                            {["PLACED", "CONFIRMED", "PACKED", "OUT_FOR_DELIVERY", "DELIVERED", "CANCELLED"].map((st) => (
                              <option key={st} value={st}>
                                {st.replaceAll("_", " ")}
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            onClick={() => setDetailOrder(ord)}
                            className="px-3 py-1.5 rounded-lg bg-[#478D19] text-white font-bold text-xs cursor-pointer"
                          >
                            View / Assign
                          </button>
                        </div>
                      </div>
                    ))}
                </div>
              )}
            </div>
          )}

          {settings && (
            <div className="bg-white rounded-2xl border border-[#E5EEDB] p-5 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-gray-600">Order Cut-off Time</label>
                  <input
                    value={settings.cutoffTime}
                    onChange={(e) => setSettings({ ...settings, cutoffTime: e.target.value })}
                    className="mt-1 w-full px-3 py-2 rounded-xl border border-[#DCE8CF] text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-gray-600">Tax Rate (%)</label>
                  <input
                    type="number"
                    value={settings.taxRatePercent}
                    onChange={(e) =>
                      setSettings({ ...settings, taxRatePercent: Number(e.target.value) })
                    }
                    className="mt-1 w-full px-3 py-2 rounded-xl border border-[#DCE8CF] text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-600">Hero Title</label>
                <input
                  value={settings.heroTitle}
                  onChange={(e) => setSettings({ ...settings, heroTitle: e.target.value })}
                  className="mt-1 w-full px-3 py-2 rounded-xl border border-[#DCE8CF] text-sm"
                />
              </div>
              <button
                type="button"
                onClick={async () => {
                  await fetch("/api/admin/settings", {
                    method: "PATCH",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ settings }),
                  });
                  showToast("Settings saved!");
                }}
                className="px-5 py-2.5 rounded-xl bg-[#478D19] text-white text-xs font-bold cursor-pointer"
              >
                Save Settings
              </button>
            </div>
          )}

          <div className="bg-white rounded-2xl border border-[#E5EEDB] p-5 space-y-3">
            <h2 className="font-bold text-sm">Configured Delivery Slots</h2>
            {slots.map((s) => (
              <div
                key={s.id}
                className="flex items-center justify-between p-3 rounded-xl bg-[#FAFCF7] border border-[#E5EEDB] text-xs"
              >
                <div>
                  <p className="font-bold">{s.label}</p>
                  <p className="text-gray-500">
                    Charge: ₹{s.deliveryCharge} (Free above ₹{s.freeDeliveryAbove})
                  </p>
                </div>
                <span className="font-bold text-[#478D19]">
                  {s.isActive ? "Active" : "Inactive"}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
      {/* PURCHASE PLANNER */}
      {section === "purchase-planner" && <AdminPurchasePlanner />}

      {/* ACTIVITY HISTORY */}
      {section === "activity" && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-2xl font-extrabold text-[#1B2418]">Admin Activity History</h1>
              <p className="text-xs text-gray-500">
                Audit trail of products, prices, images, orders, and purchases
              </p>
            </div>
            <select
              value={activityFilter}
              onChange={(e) => setActivityFilter(e.target.value)}
              className="px-3.5 py-2 rounded-xl border border-[#DCE8CF] bg-white text-xs font-bold"
            >
              <option value="ALL">All Actions</option>
              <option value="PRODUCT_ADDED">Product Added</option>
              <option value="PRODUCT_EDITED">Product Edited</option>
              <option value="PRODUCT_DELETED">Product Deleted</option>
            </select>
          </div>

          {activities.filter((a) => activityFilter === "ALL" || a.action === activityFilter)
            .length === 0 ? (
            <div className="bg-white rounded-2xl border border-[#E5EEDB] p-8 text-center text-xs text-gray-500">
              No admin activity recorded in this session yet. Add, edit, or delete a product to see
              it logged here.
            </div>
          ) : (
            <div className="space-y-2.5">
              {activities
                .filter((a) => activityFilter === "ALL" || a.action === activityFilter)
                .map((a) => (
                  <div
                    key={a.id}
                    className="bg-white rounded-2xl border border-[#E5EEDB] p-4 shadow-xs flex flex-wrap items-center justify-between gap-2 text-xs"
                  >
                    <div>
                      <span className="px-2 py-0.5 rounded-full bg-[#EFF8E5] text-[#28630E] font-bold text-[10px] mr-2">
                        {a.action.replaceAll("_", " ")}
                      </span>
                      <span className="font-bold text-[#1B2418]">{a.summary}</span>
                      {(a.previousValue || a.newValue) && (
                        <div className="text-[11px] text-gray-500 mt-1">
                          {a.previousValue ? `Prev: ${a.previousValue} → ` : ""}
                          {a.newValue ? `New: ${a.newValue}` : ""}
                        </div>
                      )}
                    </div>
                    <div className="text-right text-[11px] text-gray-500">
                      <div className="font-semibold text-[#1B2418]">{a.adminName}</div>
                      <div>{new Date(a.createdAt).toLocaleString("en-IN")}</div>
                    </div>
                  </div>
                ))}
            </div>
          )}
        </div>
      )}

      {/* S3 MEDIA LIBRARY */}
      {section === "media" && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-2xl font-extrabold text-[#1B2418]">S3 Media Library</h1>
              <p className="text-xs text-gray-500">
                Upload, preview, copy URLs, and manage assets stored in Amazon S3 (theveggies)
              </p>
            </div>
            <label className="px-4 py-2.5 rounded-full bg-[#478D19] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-sm hover:bg-[#387113]">
              <Plus className="w-4 h-4" />
              {uploadingImage ? "Uploading..." : "Upload to S3"}
              <input
                type="file"
                accept="image/*,application/pdf"
                disabled={uploadingImage}
                className="hidden"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  await uploadToS3Handler(file, "media");
                }}
              />
            </label>
          </div>

          {!s3Configured && (
            <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-800 font-medium">
              AWS S3 credentials are not configured in this environment. Set{" "}
              <code>AWS_REGION</code>, <code>AWS_S3_BUCKET</code>, <code>AWS_ACCESS_KEY_ID</code>,
              and <code>AWS_SECRET_ACCESS_KEY</code> to enable S3 uploads.
            </div>
          )}

          {s3Files.length === 0 ? (
            <div className="bg-white rounded-2xl border border-[#E5EEDB] p-8 text-center text-xs text-gray-500">
              No files uploaded to S3 yet. Click <b>Upload to S3</b> above to upload your first
              product or banner image.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {s3Files.map((f) => (
                <div
                  key={f.key}
                  className="bg-white rounded-2xl border border-[#E5EEDB] overflow-hidden shadow-xs flex flex-col"
                >
                  <div className="h-36 bg-[#FAFCF7] flex items-center justify-center overflow-hidden">
                    <img
                      src={f.url}
                      alt={f.key}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-3 space-y-2 text-xs">
                    <p className="font-bold text-[#1B2418] truncate" title={f.key}>
                      {f.key}
                    </p>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(f.url);
                          showToast("S3 URL copied!");
                        }}
                        className="flex-1 py-1.5 rounded-lg bg-[#EFF8E5] text-[#28630E] font-bold cursor-pointer"
                      >
                        Copy URL
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          const res = await fetch(
                            `/api/admin/upload?key=${encodeURIComponent(f.key)}`,
                            { method: "DELETE" }
                          );
                          if (res.ok) {
                            showToast("Deleted from S3");
                            void loadS3Media();
                          }
                        }}
                        className="px-3 py-1.5 rounded-lg border border-red-200 text-red-600 font-bold cursor-pointer"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </AdminShell>
  );
}
