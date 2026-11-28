"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import {
  BarChart3,
  CheckCircle2,
  ClipboardList,
  CreditCard,
  Download,
  FileSpreadsheet,
  FileText,
  Home,
  LayoutDashboard,
  Package,
  Plus,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  Users,
  XCircle,
} from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { downloadOrderInvoicePdf, InvoiceOrderData } from "@/lib/invoice-pdf";

type AdminTab =
  | "dashboard"
  | "products"
  | "categories"
  | "orders"
  | "procurement"
  | "users"
  | "payments"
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

export default function AdminPage() {
  const { user, loadingUser, showToast } = useApp();
  const [tab, setTab] = useState<AdminTab>("dashboard");

  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [recentOrders, setRecentOrders] = useState<AdminOrder[]>([]);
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
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [procurement, setProcurement] = useState<ProcurementItem[]>([]);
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

  // Product Form
  const [editingProduct, setEditingProduct] = useState<AdminProduct | null>(null);
  const [prodForm, setProdForm] = useState({
    name: "",
    categoryId: "",
    unit: "kg",
    b2cPrice: "",
    b2bPrice: "",
    stock: "100",
    description: "",
    imageUrl: "/images/products/tomato.jpg",
    imageUrl2: "",
    imageUrl3: "",
    isFeatured: true,
    isAvailable: true,
  });

  // Category Form
  const [catForm, setCatForm] = useState({
    name: "",
    description: "",
    imageUrl: "/images/categories/leafy.svg",
    displayOrder: "1",
  });

  // Order Update State
  const [orderSearch, setOrderSearch] = useState("");
  const [orderStatusFilter, setOrderStatusFilter] = useState("ALL");
  const [editingOrder, setEditingOrder] = useState<AdminOrder | null>(null);
  const [orderUpdateForm, setOrderUpdateForm] = useState({
    status: "CONFIRMED",
    deliveryDate: "",
    expectedDeliveryTime: "",
    deliveryNotes: "",
  });

  const loadAll = useCallback(async () => {
    const [dRes, pRes, cRes, oRes, uRes, prRes, sRes] = await Promise.all([
      fetch("/api/admin/dashboard"),
      fetch("/api/admin/products"),
      fetch("/api/admin/categories"),
      fetch("/api/admin/orders"),
      fetch("/api/admin/users"),
      fetch("/api/admin/procurement"),
      fetch("/api/admin/settings"),
    ]);

    if (dRes.ok) {
      const d = await dRes.json();
      setStats(d.stats);
      setRecentOrders(d.recentOrders || []);
      setPayments(d.payments || []);
    }
    if (pRes.ok) {
      const p = await pRes.json();
      setProducts(p.products || []);
    }
    if (cRes.ok) {
      const c = await cRes.json();
      setCategories(c.categories || []);
      if (c.categories?.length > 0 && !prodForm.categoryId) {
        setProdForm((prev) => ({ ...prev, categoryId: c.categories[0].id }));
      }
    }
    if (oRes.ok) {
      const o = await oRes.json();
      setOrders(o.orders || []);
    }
    if (uRes.ok) {
      const u = await uRes.json();
      setUsers(u.users || []);
    }
    if (prRes.ok) {
      const pr = await prRes.json();
      setProcurement(pr.items || []);
    }
    if (sRes.ok) {
      const s = await sRes.json();
      setSettings(s.settings);
      setSlots(s.slots || []);
    }
  }, [prodForm.categoryId]);

  useEffect(() => {
    if (user?.role === "ADMIN") {
      const t = setTimeout(() => {
        void loadAll();
      }, 0);
      return () => clearTimeout(t);
    }
  }, [user, loadAll]);

  if (loadingUser) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FAFCF7]">
        <div className="w-10 h-10 rounded-full border-4 border-[#478D19] border-t-transparent animate-spin" />
      </div>
    );
  }

  if (!user || user.role !== "ADMIN") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FAFCF7] p-6">
        <div className="bg-white rounded-3xl border border-[#E5EEDB] p-8 max-w-md w-full text-center space-y-4 shadow-sm">
          <ShieldCheck className="w-12 h-12 text-[#793D82] mx-auto" />
          <h1 className="text-xl font-extrabold text-[#222222]">Admin Access Required</h1>
          <p className="text-sm text-gray-600">
            Please sign in with an authorized THE VEGGIES Admin account to access this panel.
          </p>
          <div className="flex gap-3 justify-center">
            <Link
              href="/login"
              className="px-5 py-2.5 rounded-xl bg-[#478D19] text-white text-sm font-bold"
            >
              Admin Login
            </Link>
            <Link
              href="/home"
              className="px-5 py-2.5 rounded-xl border border-gray-200 text-sm font-bold"
            >
              Customer Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const images = [prodForm.imageUrl, prodForm.imageUrl2, prodForm.imageUrl3]
      .map((u) => u.trim())
      .filter(Boolean);
    const method = editingProduct ? "PATCH" : "POST";
    const res = await fetch("/api/admin/products", {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...(editingProduct ? { id: editingProduct.id } : {}),
        ...prodForm,
        images,
      }),
    });
    if (res.ok) {
      showToast(editingProduct ? "Product updated!" : "Product added!");
      setEditingProduct(null);
      setProdForm({
        name: "",
        categoryId: categories[0]?.id || "",
        unit: "kg",
        b2cPrice: "",
        b2bPrice: "",
        stock: "100",
        description: "",
        imageUrl: "/images/products/tomato.jpg",
        imageUrl2: "",
        imageUrl3: "",
        isFeatured: true,
        isAvailable: true,
      });
      loadAll();
    } else {
      showToast("Failed to save product", "error");
    }
  };

  const handleDeleteProduct = async (id: string) => {
    if (!confirm("Delete this product?")) return;
    const res = await fetch(`/api/admin/products?id=${id}`, { method: "DELETE" });
    if (res.ok) {
      showToast("Product deleted");
      loadAll();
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
        imageUrl: "/images/categories/leafy.svg",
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
    if (orderStatusFilter !== "ALL" && o.status !== orderStatusFilter) return false;
    if (
      orderSearch &&
      !o.orderNumber.toLowerCase().includes(orderSearch.toLowerCase()) &&
      !(o.user?.name || "").toLowerCase().includes(orderSearch.toLowerCase())
    ) {
      return false;
    }
    return true;
  });

  const navItems: { id: AdminTab; label: string; icon: React.ElementType }[] = [
    { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
    { id: "products", label: "Products", icon: ShoppingBag },
    { id: "categories", label: "Categories", icon: Package },
    { id: "orders", label: "Orders", icon: ClipboardList },
    { id: "procurement", label: "Procurement", icon: FileSpreadsheet },
    { id: "users", label: "Users (B2B/B2C)", icon: Users },
    { id: "payments", label: "Payments & Reports", icon: CreditCard },
    { id: "settings", label: "Delivery & Settings", icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-[#FAFCF7] flex flex-col md:flex-row">
      {/* Sidebar */}
      <aside className="w-full md:w-64 bg-white border-b md:border-b-0 md:border-r border-[#E5EEDB] p-4 flex flex-col justify-between shrink-0">
        <div>
          <div className="flex items-center justify-between md:justify-start gap-2.5 pb-4 border-b border-[#E5EEDB]">
            <div className="flex items-center gap-2">
              <img src="/images/logo.png" alt="THE VEGGIES" className="w-9 h-9 rounded-full" />
              <div>
                <p className="font-extrabold text-sm text-[#478D19]">THE VEGGIES</p>
                <p className="text-[10px] font-bold text-[#793D82]">ADMIN PANEL</p>
              </div>
            </div>
            <Link
              href="/home"
              className="md:hidden text-xs font-bold text-[#478D19] flex items-center gap-1"
            >
              <Home className="w-4 h-4" /> Store
            </Link>
          </div>

          <nav className="mt-4 flex md:flex-col gap-1.5 overflow-x-auto pb-2 md:pb-0">
            {navItems.map((n) => {
              const Icon = n.icon;
              return (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => setTab(n.id)}
                  className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs md:text-sm font-semibold shrink-0 transition ${
                    tab === n.id
                      ? "bg-[#478D19] text-white shadow-xs"
                      : "text-gray-700 hover:bg-[#EFF8E5]"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{n.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <Link
          href="/home"
          className="hidden md:flex items-center gap-2 px-3 py-2.5 rounded-xl border border-[#E5EEDB] text-xs font-bold text-[#28630E] hover:bg-[#EFF8E5] mt-6"
        >
          <Home className="w-4 h-4" /> Back to Customer Store
        </Link>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-4 md:p-8 overflow-x-hidden">
        {/* DASHBOARD */}
        {tab === "dashboard" && stats && (
          <div className="space-y-6">
            <h1 className="text-2xl font-extrabold text-[#222222]">Admin Dashboard</h1>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { label: "Total Orders", val: stats.totalOrders, sub: `${stats.todayOrders} today` },
                {
                  label: "Total Revenue",
                  val: `₹${stats.totalRevenue}`,
                  sub: `B2B ₹${stats.b2bRevenue} · B2C ₹${stats.b2cRevenue}`,
                },
                {
                  label: "Customers",
                  val: stats.totalUsers,
                  sub: `${stats.b2bUsers} B2B · ${stats.b2cUsers} B2C`,
                },
                {
                  label: "Pending Actions",
                  val: stats.pendingDeliveries,
                  sub: `${stats.pendingApprovals} B2B approvals`,
                },
              ].map((c) => (
                <div
                  key={c.label}
                  className="bg-white rounded-2xl border border-[#E5EEDB] p-4 shadow-xs"
                >
                  <p className="text-xs font-semibold text-gray-500">{c.label}</p>
                  <p className="text-2xl font-black text-[#222222] mt-1">{c.val}</p>
                  <p className="text-[11px] text-[#478D19] font-medium mt-1">{c.sub}</p>
                </div>
              ))}
            </div>

            <div className="bg-white rounded-2xl border border-[#E5EEDB] p-5 shadow-xs">
              <div className="flex items-center justify-between mb-3">
                <h2 className="font-bold text-base text-[#222222]">Recent Orders</h2>
                <button
                  type="button"
                  onClick={() => setTab("orders")}
                  className="text-xs font-bold text-[#478D19] hover:underline"
                >
                  View All Orders
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-[#FAFCF7] text-gray-600">
                    <tr>
                      <th className="p-2.5">Order ID</th>
                      <th className="p-2.5">Customer</th>
                      <th className="p-2.5">Type</th>
                      <th className="p-2.5">Total</th>
                      <th className="p-2.5">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5EEDB]">
                    {recentOrders.map((o) => (
                      <tr key={o.id}>
                        <td className="p-2.5 font-bold">{o.orderNumber}</td>
                        <td className="p-2.5">{o.user?.name}</td>
                        <td className="p-2.5">{o.buyerAccountType}</td>
                        <td className="p-2.5 font-bold">₹{o.totalAmount}</td>
                        <td className="p-2.5">{o.status.replaceAll("_", " ")}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* PRODUCTS */}
        {tab === "products" && (
          <div className="space-y-6">
            <h1 className="text-2xl font-extrabold text-[#222222]">Product Management</h1>
            <form
              onSubmit={handleSaveProduct}
              className="bg-white rounded-2xl border border-[#E5EEDB] p-5 space-y-3 shadow-xs"
            >
              <h2 className="font-bold text-sm text-[#28630E]">
                {editingProduct ? `Edit Product: ${editingProduct.name}` : "Add New Vegetable / Product"}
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
                <select
                  value={prodForm.unit}
                  onChange={(e) => setProdForm({ ...prodForm, unit: e.target.value })}
                  className="px-3 py-2 rounded-xl border border-[#DCE8CF] text-sm"
                >
                  <option value="kg">kg</option>
                  <option value="bunch">bunch</option>
                  <option value="piece">piece</option>
                  <option value="pack">pack</option>
                  <option value="dozen">dozen</option>
                </select>
                <input
                  required
                  type="number"
                  placeholder="B2C Retail Price (₹)"
                  value={prodForm.b2cPrice}
                  onChange={(e) => setProdForm({ ...prodForm, b2cPrice: e.target.value })}
                  className="px-3 py-2 rounded-xl border border-[#DCE8CF] text-sm"
                />
                <input
                  required
                  type="number"
                  placeholder="B2B Business Price (₹)"
                  value={prodForm.b2bPrice}
                  onChange={(e) => setProdForm({ ...prodForm, b2bPrice: e.target.value })}
                  className="px-3 py-2 rounded-xl border border-[#DCE8CF] text-sm"
                />
                <input
                  required
                  type="number"
                  placeholder="Stock"
                  value={prodForm.stock}
                  onChange={(e) => setProdForm({ ...prodForm, stock: e.target.value })}
                  className="px-3 py-2 rounded-xl border border-[#DCE8CF] text-sm"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  placeholder="Image 1 (Primary URL)"
                  value={prodForm.imageUrl}
                  onChange={(e) => setProdForm({ ...prodForm, imageUrl: e.target.value })}
                  className="px-3 py-2 rounded-xl border border-[#DCE8CF] text-sm"
                />
                <input
                  placeholder="Image 2 URL (Optional)"
                  value={prodForm.imageUrl2}
                  onChange={(e) => setProdForm({ ...prodForm, imageUrl2: e.target.value })}
                  className="px-3 py-2 rounded-xl border border-[#DCE8CF] text-sm"
                />
                <input
                  placeholder="Image 3 URL (Optional)"
                  value={prodForm.imageUrl3}
                  onChange={(e) => setProdForm({ ...prodForm, imageUrl3: e.target.value })}
                  className="px-3 py-2 rounded-xl border border-[#DCE8CF] text-sm"
                />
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
                  className="ml-auto px-5 py-2 rounded-xl bg-[#478D19] text-white font-bold flex items-center gap-1"
                >
                  <Plus className="w-4 h-4" /> {editingProduct ? "Update Product" : "Add Product"}
                </button>
              </div>
            </form>

            <div className="bg-white rounded-2xl border border-[#E5EEDB] overflow-x-auto shadow-xs">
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
                      <td className="p-3 font-bold">{p.name}</td>
                      <td className="p-3">{p.category?.name}</td>
                      <td className="p-3">
                        ₹{p.b2cPrice}/{p.unit}
                      </td>
                      <td className="p-3 text-[#E78A2D] font-bold">
                        ₹{p.b2bPrice}/{p.unit}
                      </td>
                      <td className="p-3">{p.stock}</td>
                      <td className="p-3 flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingProduct(p);
                            setProdForm({
                              name: p.name,
                              categoryId: p.categoryId,
                              unit: p.unit,
                              b2cPrice: String(p.b2cPrice),
                              b2bPrice: String(p.b2bPrice),
                              stock: String(p.stock),
                              description: p.description,
                              imageUrl: p.images[0]?.url || "/images/products/tomato.jpg",
                              imageUrl2: p.images[1]?.url || "",
                              imageUrl3: p.images[2]?.url || "",
                              isFeatured: p.isFeatured,
                              isAvailable: p.isAvailable,
                            });
                          }}
                          className="text-[#478D19] font-bold hover:underline"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteProduct(p.id)}
                          className="text-red-500 p-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* CATEGORIES */}
        {tab === "categories" && (
          <div className="space-y-6">
            <h1 className="text-2xl font-extrabold text-[#222222]">Category Management</h1>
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
                className="px-4 py-2 rounded-xl bg-[#478D19] text-white font-bold text-sm"
              >
                Add Category
              </button>
            </form>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {categories.map((c) => (
                <div
                  key={c.id}
                  className="bg-white rounded-2xl border border-[#E5EEDB] p-4 flex items-center justify-between"
                >
                  <div className="flex items-center gap-3">
                    <img src={c.imageUrl} alt={c.name} className="w-12 h-12 object-contain" />
                    <div>
                      <p className="font-bold text-sm">{c.name}</p>
                      <p className="text-xs text-gray-500">{c._count?.products || 0} products</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleCategoryActive(c)}
                    className={`px-3 py-1 rounded-full text-xs font-bold ${
                      c.isActive ? "bg-green-100 text-green-800" : "bg-gray-100 text-gray-500"
                    }`}
                  >
                    {c.isActive ? "Active" : "Disabled"}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ORDERS */}
        {tab === "orders" && (
          <div className="space-y-5">
            <h1 className="text-2xl font-extrabold text-[#222222]">Order Management</h1>
            <div className="flex flex-wrap gap-3">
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
                <option value="PLACED">Order Placed</option>
                <option value="CONFIRMED">Confirmed</option>
                <option value="PROCESSING">Processing</option>
                <option value="PACKED">Packed</option>
                <option value="OUT_FOR_DELIVERY">Out for Delivery</option>
                <option value="DELIVERED">Delivered</option>
              </select>
            </div>

            {editingOrder && (
              <form
                onSubmit={handleUpdateOrder}
                className="bg-white rounded-2xl border-2 border-[#478D19] p-5 space-y-3 shadow-md"
              >
                <h2 className="font-bold text-base">
                  Update Order {editingOrder.orderNumber}
                </h2>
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
                    className="px-4 py-2 rounded-xl bg-[#478D19] text-white text-xs font-bold"
                  >
                    Save &amp; Notify Customer
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingOrder(null)}
                    className="px-4 py-2 rounded-xl border text-xs font-bold"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}

            <div className="bg-white rounded-2xl border border-[#E5EEDB] overflow-x-auto shadow-xs">
              <table className="w-full text-xs text-left">
                <thead className="bg-[#FAFCF7] text-gray-600">
                  <tr>
                    <th className="p-3">Order ID</th>
                    <th className="p-3">Customer</th>
                    <th className="p-3">Type</th>
                    <th className="p-3">Total</th>
                    <th className="p-3">Payment</th>
                    <th className="p-3">Status</th>
                    <th className="p-3">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5EEDB]">
                  {filteredOrders.map((o) => (
                    <tr key={o.id}>
                      <td className="p-3 font-bold">{o.orderNumber}</td>
                      <td className="p-3">{o.user?.name}</td>
                      <td className="p-3">{o.buyerAccountType}</td>
                      <td className="p-3 font-bold">₹{o.totalAmount}</td>
                      <td className="p-3">
                        {o.paymentMethod} ({o.paymentStatus})
                      </td>
                      <td className="p-3 font-semibold">{o.status.replaceAll("_", " ")}</td>
                      <td className="p-3 flex items-center gap-2">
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
                          className="text-[#478D19] font-bold hover:underline"
                        >
                          Update
                        </button>
                        <button
                          type="button"
                          onClick={() => downloadOrderInvoicePdf(o)}
                          className="text-[#28630E] font-bold hover:underline flex items-center gap-1"
                        >
                          <FileText className="w-3.5 h-3.5" /> Invoice
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* PROCUREMENT */}
        {tab === "procurement" && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="text-2xl font-extrabold text-[#222222]">
                  Next-Day Procurement List
                </h1>
                <p className="text-xs text-gray-500">
                  Aggregated quantities across active orders (Placed, Confirmed, Packed)
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={exportProcurementExcel}
                  className="px-4 py-2 rounded-xl bg-[#478D19] text-white text-xs font-bold flex items-center gap-1.5"
                >
                  <FileSpreadsheet className="w-4 h-4" /> Export Excel
                </button>
                <button
                  type="button"
                  onClick={exportProcurementPdf}
                  className="px-4 py-2 rounded-xl border border-[#478D19] text-[#28630E] text-xs font-bold flex items-center gap-1.5"
                >
                  <Download className="w-4 h-4" /> Export PDF
                </button>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-[#E5EEDB] overflow-x-auto shadow-xs">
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
        {tab === "users" && (
          <div className="space-y-5">
            <h1 className="text-2xl font-extrabold text-[#222222]">User &amp; B2B Management</h1>
            <div className="bg-white rounded-2xl border border-[#E5EEDB] overflow-x-auto shadow-xs">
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
                            onClick={() =>
                              handleUserAction(u.id, { businessStatus: "APPROVED" })
                            }
                            className="px-2.5 py-1 rounded-lg bg-[#478D19] text-white font-bold flex items-center gap-1"
                          >
                            <CheckCircle2 className="w-3 h-3" /> Approve
                          </button>
                        )}
                        {u.accountType === "B2B" && u.businessStatus === "PENDING" && (
                          <button
                            type="button"
                            onClick={() =>
                              handleUserAction(u.id, { businessStatus: "REJECTED" })
                            }
                            className="px-2.5 py-1 rounded-lg bg-red-100 text-red-700 font-bold flex items-center gap-1"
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
                            className="px-2.5 py-1 rounded-lg border border-[#478D19] text-[#28630E] font-bold"
                          >
                            {u.businessProfile?.allowPayLater ? "Disable COD" : "Enable COD"}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            handleUserAction(u.id, { isBlocked: !u.isBlocked })
                          }
                          className="px-2.5 py-1 rounded-lg border border-gray-300 font-bold"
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

        {/* PAYMENTS & REPORTS */}
        {tab === "payments" && (
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <h1 className="text-2xl font-extrabold text-[#222222]">Payments &amp; Reports</h1>
              <button
                type="button"
                onClick={exportSalesExcel}
                className="px-4 py-2 rounded-xl bg-[#478D19] text-white text-xs font-bold flex items-center gap-1.5"
              >
                <BarChart3 className="w-4 h-4" /> Export Sales Excel
              </button>
            </div>
            <div className="bg-white rounded-2xl border border-[#E5EEDB] overflow-x-auto shadow-xs">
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
                      <td className="p-3 font-mono text-[10px]">
                        {p.gatewayPaymentId || "-"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* SETTINGS */}
        {tab === "settings" && settings && (
          <div className="space-y-5 max-w-2xl">
            <h1 className="text-2xl font-extrabold text-[#222222]">
              Delivery &amp; Store Settings
            </h1>
            <div className="bg-white rounded-2xl border border-[#E5EEDB] p-5 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-gray-600">
                    Order Cut-off Time
                  </label>
                  <input
                    value={settings.cutoffTime}
                    onChange={(e) =>
                      setSettings({ ...settings, cutoffTime: e.target.value })
                    }
                    className="mt-1 w-full px-3 py-2 rounded-xl border border-[#DCE8CF] text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-gray-600">Tax Rate (%)</label>
                  <input
                    type="number"
                    value={settings.taxRatePercent}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        taxRatePercent: Number(e.target.value),
                      })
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
                  showToast("Store settings saved!");
                }}
                className="px-5 py-2.5 rounded-xl bg-[#478D19] text-white text-xs font-bold"
              >
                Save Settings
              </button>
            </div>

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
      </main>
    </div>
  );
}
