"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import {
  Building2,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Clock,
  Download,
  Edit3,
  Eye,
  FileSpreadsheet,
  Filter,
  Leaf,
  Plus,
  Printer,
  ShoppingBag,
  ShoppingCart,
  Trash2,
  X,
} from "lucide-react";
import { useApp } from "./AppProvider";

interface BreakdownRow {
  hotelName: string;
  orderNumber: string;
  quantity: number;
  unit: string;
  date: string;
  status: string;
}

interface ConsolidatedVeg {
  vegetable: string;
  unit: string;
  totalRequired: number;
  hotelCount: number;
  purchaseStatus: "Pending" | "Purchased";
  breakdown: BreakdownRow[];
}

interface PurchaseEntry {
  id: string;
  vegetable: string;
  requiredQty: number;
  purchasedQty: number;
  unit: string;
  supplier: string;
  pricePerUnit: number;
  status: "Pending" | "Purchased";
  purchaseDate: string;
}

interface PlannerStats {
  totalOrders: number;
  totalHotels: number;
  totalVegetables: number;
  totalRequiredQty: number;
  pendingPurchases: number;
  completedPurchases: number;
}

export function AdminPurchasePlanner() {
  const { showToast } = useApp();
  const [stats, setStats] = useState<PlannerStats>({
    totalOrders: 0,
    totalHotels: 0,
    totalVegetables: 0,
    totalRequiredQty: 0,
    pendingPurchases: 0,
    completedPurchases: 0,
  });
  const [consolidated, setConsolidated] = useState<ConsolidatedVeg[]>([]);
  const [purchases, setPurchases] = useState<PurchaseEntry[]>([]);
  const [hotelOptions, setHotelOptions] = useState<string[]>([]);
  const [vegOptions, setVegOptions] = useState<string[]>([]);

  const [dateRange, setDateRange] = useState<string>("ALL");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [hotelFilter, setHotelFilter] = useState("ALL");
  const [vegFilter, setVegFilter] = useState("ALL");

  const [selectedVeg, setSelectedVeg] = useState<ConsolidatedVeg | null>(null);
  const [detailsModalVeg, setDetailsModalVeg] = useState<ConsolidatedVeg | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState<PurchaseEntry | null>(null);
  const [form, setForm] = useState({
    vegetable: "",
    requiredQty: "",
    purchasedQty: "",
    unit: "kg",
    supplier: "",
    pricePerUnit: "",
    status: "Pending",
    purchaseDate: new Date().toISOString().slice(0, 10),
  });

  const loadPlanner = useCallback(async () => {
    const params = new URLSearchParams();
    params.set("range", dateRange);
    if (hotelFilter !== "ALL") params.set("hotel", hotelFilter);
    if (vegFilter !== "ALL") params.set("vegetable", vegFilter);
    if (dateRange === "CUSTOM") {
      if (fromDate) params.set("from", fromDate);
      if (toDate) params.set("to", toDate);
    }

    const res = await fetch(`/api/admin/purchase-planner?${params.toString()}`);
    if (res.ok) {
      const data = await res.json();
      setStats(data.stats);
      setConsolidated(data.consolidated || []);
      setPurchases(data.purchases || []);
      setHotelOptions(data.filters?.hotels || []);
      setVegOptions(data.filters?.vegetables || []);
      setSelectedVeg((prev) => {
        if (prev) {
          const updated = (data.consolidated || []).find(
            (v: ConsolidatedVeg) => v.vegetable === prev.vegetable
          );
          if (updated) return updated;
        }
        return (data.consolidated || [])[0] || null;
      });
    }
  }, [dateRange, hotelFilter, vegFilter, fromDate, toDate]);

  useEffect(() => {
    const t = setTimeout(() => void loadPlanner(), 0);
    return () => clearTimeout(t);
  }, [loadPlanner]);

  useEffect(() => {
    if (detailsModalVeg) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [detailsModalVeg]);

  const openAddModal = (prefillVeg?: ConsolidatedVeg) => {
    setEditingEntry(null);
    setForm({
      vegetable: prefillVeg?.vegetable || "",
      requiredQty: prefillVeg ? String(prefillVeg.totalRequired) : "",
      purchasedQty: prefillVeg ? String(prefillVeg.totalRequired) : "",
      unit: prefillVeg?.unit || "kg",
      supplier: "Fresh Mart Traders",
      pricePerUnit: "28",
      status: "Pending",
      purchaseDate: new Date().toISOString().slice(0, 10),
    });
    setModalOpen(true);
  };

  const openEditModal = (entry: PurchaseEntry) => {
    setEditingEntry(entry);
    setForm({
      vegetable: entry.vegetable,
      requiredQty: String(entry.requiredQty),
      purchasedQty: String(entry.purchasedQty),
      unit: entry.unit,
      supplier: entry.supplier,
      pricePerUnit: String(entry.pricePerUnit),
      status: entry.status,
      purchaseDate: entry.purchaseDate || new Date().toISOString().slice(0, 10),
    });
    setModalOpen(true);
  };

  const handleSavePurchase = async (e: React.FormEvent) => {
    e.preventDefault();
    const method = editingEntry ? "PATCH" : "POST";
    const res = await fetch("/api/admin/purchase-planner", {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...(editingEntry ? { id: editingEntry.id } : {}),
        ...form,
      }),
    });
    if (res.ok) {
      showToast(editingEntry ? "Purchase entry updated!" : "Purchase entry added!");
      setModalOpen(false);
      void loadPlanner();
    } else {
      showToast("Failed to save purchase entry", "error");
    }
  };

  const handleDeletePurchase = async (id: string) => {
    const res = await fetch(`/api/admin/purchase-planner?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      showToast("Purchase entry removed");
      void loadPlanner();
    }
  };

  const exportExcel = () => {
    const ws = XLSX.utils.json_to_sheet(
      consolidated.map((v) => ({
        Vegetable: v.vegetable,
        TotalRequired: `${v.totalRequired}${v.unit}`,
        ClientsCount: v.hotelCount,
        Status: v.purchaseStatus,
      }))
    );
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Purchase Planner");
    XLSX.writeFile(wb, `THE_VEGGIES_Purchase_Planner_${new Date().toISOString().slice(0, 10)}.xlsx`);
  };

  const downloadPdf = (printAfter = false) => {
    const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
    doc.setFillColor(29, 94, 21);
    doc.rect(0, 0, 210, 22, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(15);
    doc.text("THE VEGGIES · Purchase Planner", 14, 13);
    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");
    doc.text(`Generated: ${new Date().toLocaleDateString("en-IN")}`, 196, 13, { align: "right" });

    autoTable(doc, {
      startY: 28,
      head: [["#", "Vegetable", "Total Required", "Ordered By", "Purchase Status"]],
      body: consolidated.map((v, idx) => [
        String(idx + 1),
        v.vegetable,
        `${v.totalRequired}${v.unit}`,
        `${v.hotelCount} Clients`,
        v.purchaseStatus,
      ]),
      headStyles: { fillColor: [29, 94, 21] },
    });

    if (printAfter) {
      doc.autoPrint();
      window.open(URL.createObjectURL(doc.output("blob")), "_blank");
    } else {
      doc.save(`THE_VEGGIES_Purchase_Planner_${new Date().toISOString().slice(0, 10)}.pdf`);
    }
  };

  const totalPurchaseCost = purchases.reduce(
    (sum, p) => sum + Number(p.purchasedQty || 0) * Number(p.pricePerUnit || 0),
    0
  );

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-[#1B2418] flex items-center gap-2">
            <ShoppingCart className="w-6 h-6 text-[#1E7A28]" />
            Purchase Planner
          </h1>
          <p className="text-xs text-gray-500 mt-0.5">
            Consolidated vegetable purchase planning based on all orders
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => downloadPdf(true)}
            className="px-3.5 py-2 rounded-xl bg-white border border-[#DCE8CF] text-xs font-bold text-[#1B2418] flex items-center gap-1.5 hover:bg-[#FAFCF7] cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" /> Print List
          </button>
          <button
            type="button"
            onClick={() => downloadPdf(false)}
            className="px-3.5 py-2 rounded-xl bg-[#1E7A28] text-white text-xs font-bold flex items-center gap-1.5 hover:bg-[#145C1D] cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> Download PDF
          </button>
          <button
            type="button"
            onClick={exportExcel}
            className="px-3.5 py-2 rounded-xl bg-[#0B6623] text-white text-xs font-bold flex items-center gap-1.5 hover:bg-[#074D1A] cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" /> Export Excel
          </button>
        </div>
      </div>

      {/* 6 Pastel Stat Cards matching image copy 43.png */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="rounded-2xl bg-[#ECF9E8] border border-[#D4ECCE] p-3.5 flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-white text-[#1E7A28] flex items-center justify-center shrink-0">
            <ClipboardList className="w-4 h-4" />
          </div>
          <div>
            <p className="text-[11px] font-semibold text-gray-600">Total Orders</p>
            <p className="text-lg font-black text-[#1B2418]">{stats.totalOrders}</p>
          </div>
        </div>
        <div className="rounded-2xl bg-[#EAF4FF] border border-[#D1E5FA] p-3.5 flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-white text-[#2563EB] flex items-center justify-center shrink-0">
            <Building2 className="w-4 h-4" />
          </div>
          <div>
            <p className="text-[11px] font-semibold text-gray-600">Total Hotels</p>
            <p className="text-lg font-black text-[#1B2418]">{stats.totalHotels}</p>
          </div>
        </div>
        <div className="rounded-2xl bg-[#FFF4E5] border border-[#F8E2C4] p-3.5 flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-white text-[#D97706] flex items-center justify-center shrink-0">
            <Leaf className="w-4 h-4" />
          </div>
          <div>
            <p className="text-[11px] font-semibold text-gray-600">Total Vegetables</p>
            <p className="text-lg font-black text-[#1B2418]">{stats.totalVegetables}</p>
          </div>
        </div>
        <div className="rounded-2xl bg-[#F3EDFF] border border-[#E2D6FA] p-3.5 flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-white text-[#7C3AED] flex items-center justify-center shrink-0">
            <ShoppingBag className="w-4 h-4" />
          </div>
          <div>
            <p className="text-[11px] font-semibold text-gray-600">Total Required</p>
            <p className="text-lg font-black text-[#4C1D95]">{stats.totalRequiredQty} KG</p>
          </div>
        </div>
        <div className="rounded-2xl bg-[#EEF9F1] border border-[#D4EEDB] p-3.5 flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-white text-[#087C2C] flex items-center justify-center shrink-0">
            <Clock className="w-4 h-4" />
          </div>
          <div>
            <p className="text-[11px] font-semibold text-gray-600">Pending</p>
            <p className="text-lg font-black text-[#1B2418]">{stats.pendingPurchases}</p>
          </div>
        </div>
        <div className="rounded-2xl bg-[#E8F8EB] border border-[#C8EBCF] p-3.5 flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-white text-[#15803D] flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-4 h-4" />
          </div>
          <div>
            <p className="text-[11px] font-semibold text-gray-600">Completed</p>
            <p className="text-lg font-black text-[#1B2418]">{stats.completedPurchases}</p>
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white rounded-2xl border border-[#E5EEDB] p-3.5 flex flex-wrap items-center gap-2.5 shadow-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { key: "ALL", label: "All" },
            { key: "TODAY", label: "Today" },
            { key: "YESTERDAY", label: "Yesterday" },
            { key: "LAST_7_DAYS", label: "Last 7 Days" },
            { key: "THIS_MONTH", label: "This Month" },
            { key: "CUSTOM", label: "Custom Range" },
          ].map((pill) => (
            <button
              key={pill.key}
              type="button"
              onClick={() => setDateRange(pill.key)}
              className={`px-3 py-1.5 rounded-full text-xs font-bold flex items-center gap-1 cursor-pointer transition ${
                dateRange === pill.key
                  ? "bg-[#1E7A28] text-white"
                  : "bg-[#F6FBF5] text-[#1B2418] border border-[#DCE8CF]"
              }`}
            >
              {pill.key === "CUSTOM" && <Calendar className="w-3 h-3" />}
              {pill.label}
            </button>
          ))}
        </div>

        {dateRange === "CUSTOM" && (
          <div className="flex items-center gap-2">
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="px-2.5 py-1.5 rounded-xl border border-[#DCE8CF] text-xs"
            />
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="px-2.5 py-1.5 rounded-xl border border-[#DCE8CF] text-xs"
            />
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2 ml-auto">
          <select
            value={hotelFilter}
            onChange={(e) => setHotelFilter(e.target.value)}
            className="px-3 py-1.5 rounded-xl border border-[#DCE8CF] bg-white text-xs font-semibold"
          >
            <option value="ALL">All Hotels</option>
            {hotelOptions.map((h) => (
              <option key={h} value={h}>
                {h}
              </option>
            ))}
          </select>
          <select
            value={vegFilter}
            onChange={(e) => setVegFilter(e.target.value)}
            className="px-3 py-1.5 rounded-xl border border-[#DCE8CF] bg-white text-xs font-semibold"
          >
            <option value="ALL">All Vegetables</option>
            {vegOptions.map((v) => (
              <option key={v} value={v}>
                {v}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => void loadPlanner()}
            className="px-3.5 py-1.5 rounded-xl bg-[#1E7A28] text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
          >
            <Filter className="w-3.5 h-3.5" /> Apply Filter
          </button>
        </div>
      </div>

      {/* Main Split: Consolidated Vegetable List + Selected Vegetable Details */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Vegetable-Wise Consolidated List */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-[#E5EEDB] overflow-hidden shadow-xs">
          <div className="bg-[#145C1D] text-white px-4 py-3 flex items-center justify-between gap-2">
            <h2 className="font-bold text-sm flex items-center gap-1.5">
              <Leaf className="w-4 h-4" />
              Vegetable-Wise Consolidated List
            </h2>
            <button
              type="button"
              onClick={() => openAddModal()}
              className="px-3 py-1 rounded-full bg-[#2E8B3A] hover:bg-[#38A145] text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add Vegetable
            </button>
          </div>

          {/* Mobile Cards */}
          <div className="md:hidden divide-y divide-[#E5EEDB]">
            {consolidated.map((v) => (
              <div key={v.vegetable} className="p-3.5 flex items-center justify-between gap-3">
                <div>
                  <p className="font-extrabold text-sm text-[#1B2418]">{v.vegetable}</p>
                  <p className="text-xs text-gray-500">
                    <b className="text-[#145C1D]">
                      {v.totalRequired}
                      {v.unit}
                    </b>{" "}
                    · {v.hotelCount} Hotels
                  </p>
                  <span
                    className={`inline-block mt-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      v.purchaseStatus === "Purchased"
                        ? "bg-green-100 text-green-800"
                        : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    {v.purchaseStatus}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedVeg(v);
                    setDetailsModalVeg(v);
                  }}
                  className="px-3 py-2 rounded-xl bg-[#1E7A28] text-white text-xs font-bold flex items-center gap-1 shrink-0 cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5" /> View Details
                </button>
              </div>
            ))}
          </div>

          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-[#1E7A28] text-white">
                <tr>
                  <th className="p-3">Vegetable</th>
                  <th className="p-3">Total Required</th>
                  <th className="p-3">Ordered By</th>
                  <th className="p-3">Purchase Status</th>
                  <th className="p-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5EEDB]">
                {consolidated.map((v) => (
                  <tr
                    key={v.vegetable}
                    className={
                      selectedVeg?.vegetable === v.vegetable ? "bg-[#F4FAED]" : "hover:bg-[#FAFCF7]"
                    }
                  >
                    <td className="p-3 font-bold text-[#1B2418]">{v.vegetable}</td>
                    <td className="p-3 font-extrabold text-[#145C1D]">
                      {v.totalRequired}
                      {v.unit}
                    </td>
                    <td className="p-3 text-gray-600">{v.hotelCount} Hotels</td>
                    <td className="p-3">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                          v.purchaseStatus === "Purchased"
                            ? "bg-green-100 text-green-800"
                            : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {v.purchaseStatus}
                      </span>
                    </td>
                    <td className="p-3 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedVeg(v);
                          setDetailsModalVeg(v);
                        }}
                        className="px-3 py-1.5 rounded-lg bg-[#1E7A28] text-white font-bold inline-flex items-center gap-1 cursor-pointer hover:bg-[#145C1D]"
                      >
                        <Eye className="w-3.5 h-3.5" /> View Details
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right: Selected Vegetable Details (Hotel-Wise Breakdown) */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-[#E5EEDB] overflow-hidden shadow-xs flex flex-col">
          <div className="bg-[#145C1D] text-white px-4 py-3 flex items-center justify-between">
            <h2 className="font-bold text-sm flex items-center gap-1.5">
              <Leaf className="w-4 h-4" />
              {selectedVeg ? `${selectedVeg.vegetable} Details` : "Vegetable Details"}
            </h2>
            {selectedVeg && (
              <button
                type="button"
                onClick={() => openAddModal(selectedVeg)}
                className="px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-xs font-bold cursor-pointer"
              >
                + Log Purchase
              </button>
            )}
          </div>

          {!selectedVeg ? (
            <div className="p-8 text-center text-xs text-gray-500">
              Select a vegetable from the list to inspect hotel-wise order breakdown.
            </div>
          ) : (
            <div className="p-4 space-y-4 flex-1 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-3 bg-[#F6FBF5] p-3.5 rounded-2xl border border-[#E2F2E1]">
                  <div>
                    <div className="text-[11px] font-semibold text-gray-500">Total Quantity</div>
                    <div className="text-xl font-black text-[#145C1D]">
                      {selectedVeg.totalRequired}
                      {selectedVeg.unit}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] font-semibold text-gray-500">Hotels / Clients</div>
                    <div className="text-xl font-black text-[#1B2418]">
                      {selectedVeg.hotelCount}
                    </div>
                  </div>
                </div>

                <div>
                  <h3 className="text-xs font-extrabold text-[#1B2418] mb-2">
                    Hotel-Wise Breakdown
                  </h3>
                  <div className="border border-[#E5EEDB] rounded-xl overflow-hidden">
                    <table className="w-full text-[11px] text-left">
                      <thead className="bg-[#FAFCF7] text-gray-600">
                        <tr>
                          <th className="p-2">Hotel Name</th>
                          <th className="p-2">Order ID</th>
                          <th className="p-2 text-right">Qty</th>
                          <th className="p-2">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E5EEDB]">
                        {selectedVeg.breakdown.map((b, i) => (
                          <tr key={`${b.orderNumber}-${i}`}>
                            <td className="p-2 font-semibold">{b.hotelName}</td>
                            <td className="p-2 font-bold text-[#145C1D]">#{b.orderNumber}</td>
                            <td className="p-2 text-right font-bold">
                              {b.quantity}
                              {b.unit}
                            </td>
                            <td className="p-2 text-[10px] font-semibold">
                              {b.status.replaceAll("_", " ")}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

              <Link
                href="/admin/orders"
                className="w-full py-2.5 rounded-xl bg-[#EEF9E6] text-[#145C1D] font-bold text-xs text-center hover:bg-[#DFF3D3] transition"
              >
                View All Orders →
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* Bottom: Purchase List */}
      <div className="bg-white rounded-2xl border border-[#E5EEDB] overflow-hidden shadow-xs">
        <div className="bg-[#145C1D] text-white px-4 py-3 flex items-center justify-between gap-2">
          <h2 className="font-bold text-sm flex items-center gap-1.5">
            <ShoppingCart className="w-4 h-4" />
            Purchase List
          </h2>
          <button
            type="button"
            onClick={() => openAddModal()}
            className="px-3 py-1 rounded-full bg-[#2E8B3A] hover:bg-[#38A145] text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Add Purchase
          </button>
        </div>

        {/* Mobile Purchase Cards */}
        <div className="md:hidden divide-y divide-[#E5EEDB]">
          {purchases.map((p) => {
            const totalAmt = p.purchasedQty * p.pricePerUnit;
            return (
              <div key={p.id} className="p-4 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-extrabold text-sm text-[#1B2418]">{p.vegetable}</span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      p.status === "Purchased"
                        ? "bg-green-100 text-green-800"
                        : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    {p.status}
                  </span>
                </div>
                <div className="text-gray-600 flex justify-between">
                  <span>
                    Req: <b>{p.requiredQty}{p.unit}</b> · Bought: <b>{p.purchasedQty}{p.unit}</b>
                  </span>
                  <span className="font-extrabold text-[#145C1D]">₹{totalAmt.toLocaleString("en-IN")}</span>
                </div>
                <div className="text-gray-500 flex justify-between items-center">
                  <span>{p.supplier} (₹{p.pricePerUnit}/{p.unit})</span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => openEditModal(p)}
                      className="text-[#1E7A28] font-bold cursor-pointer"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeletePurchase(p.id)}
                      className="text-red-600 font-bold cursor-pointer"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Desktop Purchase Table */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-[#1E7A28] text-white">
              <tr>
                <th className="p-3">Vegetable</th>
                <th className="p-3">Required Qty</th>
                <th className="p-3">Purchased Qty</th>
                <th className="p-3">Supplier</th>
                <th className="p-3">Price/Unit</th>
                <th className="p-3">Total Amount</th>
                <th className="p-3">Status</th>
                <th className="p-3">Purchase Date</th>
                <th className="p-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5EEDB]">
              {purchases.map((p) => {
                const totalAmt = p.purchasedQty * p.pricePerUnit;
                return (
                  <tr key={p.id} className="hover:bg-[#FAFCF7]">
                    <td className="p-3 font-bold text-[#1B2418]">{p.vegetable}</td>
                    <td className="p-3 font-semibold">
                      {p.requiredQty}
                      {p.unit}
                    </td>
                    <td className="p-3 font-semibold">
                      {p.purchasedQty}
                      {p.unit}
                    </td>
                    <td className="p-3">{p.supplier}</td>
                    <td className="p-3">₹{p.pricePerUnit}</td>
                    <td className="p-3 font-bold text-[#145C1D]">
                      ₹{totalAmt.toLocaleString("en-IN")}
                    </td>
                    <td className="p-3">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                          p.status === "Purchased"
                            ? "bg-green-100 text-green-800"
                            : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {p.status}
                      </span>
                    </td>
                    <td className="p-3 text-gray-500">{p.purchaseDate || "-"}</td>
                    <td className="p-3 text-right space-x-2">
                      <button
                        type="button"
                        onClick={() => openEditModal(p)}
                        className="text-[#1E7A28] hover:underline font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeletePurchase(p.id)}
                        className="text-red-500 hover:text-red-700 inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="bg-[#EEF9E6] px-4 py-3 border-t border-[#D8ECC8] text-center font-extrabold text-sm text-[#145C1D]">
          Total Purchasing Cost : ₹{totalPurchaseCost.toLocaleString("en-IN")}
        </div>
      </div>

      {/* Vegetable Details Slide-Over Drawer (Independently Scrollable on Mobile & Desktop) */}
      {detailsModalVeg && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex justify-end"
          onClick={() => setDetailsModalVeg(null)}
        >
          <div
            className="bg-white w-full sm:max-w-lg h-full flex flex-col shadow-2xl border-l border-[#E5EEDB]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Pinned Header */}
            <div className="shrink-0 bg-[#145C1D] text-white px-5 py-4 flex items-center justify-between">
              <h3 className="font-extrabold text-base flex items-center gap-2">
                <Leaf className="w-4 h-4" />
                {detailsModalVeg.vegetable} Details
              </h3>
              <button
                type="button"
                onClick={() => setDetailsModalVeg(null)}
                className="p-1.5 rounded-lg hover:bg-white/15 cursor-pointer"
                aria-label="Close details"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Independently Scrollable Body */}
            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y p-4 sm:p-5 space-y-4">
              <div className="grid grid-cols-3 gap-2.5 bg-[#F6FBF5] p-3.5 rounded-2xl border border-[#E2F2E1] text-center">
                <div>
                  <div className="text-[11px] font-semibold text-gray-500">Total Qty</div>
                  <div className="text-lg font-black text-[#145C1D]">
                    {detailsModalVeg.totalRequired}
                    {detailsModalVeg.unit}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] font-semibold text-gray-500">Hotels / Clients</div>
                  <div className="text-lg font-black text-[#1B2418]">
                    {detailsModalVeg.hotelCount}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] font-semibold text-gray-500">Status</div>
                  <div className="text-xs font-extrabold text-[#1E7A28] mt-1">
                    {detailsModalVeg.purchaseStatus}
                  </div>
                </div>
              </div>

              <div>
                <h4 className="text-xs font-extrabold text-[#1B2418] mb-2">
                  Hotel-Wise Breakdown ({detailsModalVeg.breakdown.length} orders)
                </h4>

                {/* Mobile Breakdown Cards */}
                <div className="sm:hidden space-y-2">
                  {detailsModalVeg.breakdown.map((b, i) => (
                    <div
                      key={`${b.orderNumber}-m-${i}`}
                      className="p-3 rounded-xl border border-[#E5EEDB] bg-[#FAFCF7] flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="font-bold text-[#1B2418] truncate">{b.hotelName}</div>
                        <div className="text-[11px] text-gray-500">
                          #{b.orderNumber} · {b.date} · {b.status.replaceAll("_", " ")}
                        </div>
                      </div>
                      <div className="font-extrabold text-[#145C1D] whitespace-nowrap shrink-0">
                        {b.quantity}
                        {b.unit}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Desktop/Tablet Scrollable Table */}
                <div className="hidden sm:block border border-[#E5EEDB] rounded-2xl overflow-x-auto">
                  <table className="w-full text-xs text-left min-w-[440px]">
                    <thead className="bg-[#FAFCF7] text-gray-600">
                      <tr>
                        <th className="p-2.5">Hotel / Client</th>
                        <th className="p-2.5">Order ID</th>
                        <th className="p-2.5 text-right">Qty</th>
                        <th className="p-2.5">Date</th>
                        <th className="p-2.5">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E5EEDB]">
                      {detailsModalVeg.breakdown.map((b, i) => (
                        <tr key={`${b.orderNumber}-${i}`}>
                          <td className="p-2.5 font-semibold">{b.hotelName}</td>
                          <td className="p-2.5 font-bold text-[#145C1D]">#{b.orderNumber}</td>
                          <td className="p-2.5 text-right font-bold">
                            {b.quantity}
                            {b.unit}
                          </td>
                          <td className="p-2.5 text-gray-500 whitespace-nowrap">{b.date}</td>
                          <td className="p-2.5 text-[10px] font-bold">
                            {b.status.replaceAll("_", " ")}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* Pinned Footer */}
            <div className="shrink-0 p-4 border-t border-[#E5EEDB] bg-white flex gap-2.5">
              <button
                type="button"
                onClick={() => {
                  const target = detailsModalVeg;
                  setDetailsModalVeg(null);
                  openAddModal(target);
                }}
                className="flex-1 py-2.5 rounded-xl bg-[#1E7A28] text-white text-xs font-bold cursor-pointer"
              >
                + Log Supplier Purchase
              </button>
              <Link
                href="/admin/orders"
                onClick={() => setDetailsModalVeg(null)}
                className="flex-1 py-2.5 rounded-xl bg-[#EEF9E6] text-[#145C1D] text-xs font-bold text-center"
              >
                View All Orders →
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Purchase Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSavePurchase}
            className="bg-white rounded-3xl max-w-md w-full p-6 space-y-3.5 shadow-2xl"
          >
            <div className="flex items-center justify-between pb-2 border-b border-[#E5EEDB]">
              <h3 className="font-extrabold text-base text-[#145C1D]">
                {editingEntry ? "Edit Purchase Entry" : "Add Purchase Entry"}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-gray-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              required
              placeholder="Vegetable Name *"
              value={form.vegetable}
              onChange={(e) => setForm({ ...form, vegetable: e.target.value })}
              className="w-full px-3 py-2.5 rounded-xl border border-[#DCE8CF] text-sm"
            />
            <div className="grid grid-cols-3 gap-2">
              <input
                required
                type="number"
                placeholder="Req Qty *"
                value={form.requiredQty}
                onChange={(e) => setForm({ ...form, requiredQty: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl border border-[#DCE8CF] text-sm"
              />
              <input
                required
                type="number"
                placeholder="Bought Qty *"
                value={form.purchasedQty}
                onChange={(e) => setForm({ ...form, purchasedQty: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl border border-[#DCE8CF] text-sm"
              />
              <input
                required
                placeholder="Unit (kg)"
                value={form.unit}
                onChange={(e) => setForm({ ...form, unit: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl border border-[#DCE8CF] text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input
                required
                placeholder="Supplier Name *"
                value={form.supplier}
                onChange={(e) => setForm({ ...form, supplier: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl border border-[#DCE8CF] text-sm"
              />
              <input
                required
                type="number"
                placeholder="Price/Unit (₹) *"
                value={form.pricePerUnit}
                onChange={(e) => setForm({ ...form, pricePerUnit: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl border border-[#DCE8CF] text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl border border-[#DCE8CF] text-sm bg-white"
              >
                <option value="Pending">Pending</option>
                <option value="Purchased">Purchased</option>
              </select>
              <input
                type="date"
                value={form.purchaseDate}
                onChange={(e) => setForm({ ...form, purchaseDate: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl border border-[#DCE8CF] text-sm"
              />
            </div>
            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-[#1E7A28] text-white text-xs font-bold hover:bg-[#145C1D] cursor-pointer"
            >
              {editingEntry ? "Update Purchase" : "Save Purchase"}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
