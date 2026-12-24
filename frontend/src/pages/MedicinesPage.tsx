import { useEffect, useState } from "react";
import {
  Pill,
  Syringe,
  Droplet,
  FlaskConical,
  Stethoscope,
  Search,
  RefreshCw,
  AlertTriangle,
  Package,
  Loader2,
  CheckCircle2,
  Plus,
  Pencil,
  Trash2,
  X,
  PackagePlus,
  History,
  type LucideIcon,
} from "lucide-react";
import { api } from "../lib/api";

interface Medicine {
  id: number;
  code: string;
  name: string;
  category: "ORAL" | "INJECTION" | "TOPICAL" | "LAB" | "OTHER";
  unit: string;
  costPrice?: number | string;
  sellPrice: number | string;
  stockQty: number | null;
  minStock?: number | null;
  description?: string | null;
}

interface MedicineBatch {
  id: number;
  medicineId: number;
  lotNumber?: string | null;
  costPrice: number | string;
  qtyReceived: number;
  qtyRemaining: number;
  receivedAt: string;
  expireDate?: string | null;
  supplier?: string | null;
  note?: string | null;
}

const CATEGORY_META: Record<
  Medicine["category"],
  { label: string; icon: LucideIcon; badgeClass: string; iconBg: string }
> = {
  ORAL: {
    label: "ยากิน",
    icon: Pill,
    badgeClass: "bg-blue-50 text-blue-700 ring-blue-200/70",
    iconBg: "bg-blue-100 text-blue-600",
  },
  INJECTION: {
    label: "ยาฉีด",
    icon: Syringe,
    badgeClass: "bg-indigo-50 text-indigo-700 ring-indigo-200/70",
    iconBg: "bg-indigo-100 text-indigo-600",
  },
  TOPICAL: {
    label: "ยาหยอด/ยาทา",
    icon: Droplet,
    badgeClass: "bg-cyan-50 text-cyan-700 ring-cyan-200/70",
    iconBg: "bg-cyan-100 text-cyan-600",
  },
  LAB: {
    label: "Lab",
    icon: FlaskConical,
    badgeClass: "bg-purple-50 text-purple-700 ring-purple-200/70",
    iconBg: "bg-purple-100 text-purple-600",
  },
  OTHER: {
    label: "อื่นๆ/บริการ",
    icon: Stethoscope,
    badgeClass: "bg-slate-100 text-slate-700 ring-slate-200",
    iconBg: "bg-slate-200/80 text-slate-600",
  },
};

const isStockable = (cat: Medicine["category"]) =>
  cat === "ORAL" || cat === "INJECTION" || cat === "TOPICAL";

const emptyForm = {
  code: "",
  name: "",
  category: "ORAL" as Medicine["category"],
  unit: "",
  costPrice: "0",
  sellPrice: "",
  stockQty: "0",
  minStock: "10",
};

const emptyRestockForm = {
  quantity: "",
  costPrice: "",
  newSellPrice: "",
  lotNumber: "",
  expireDate: "",
  supplier: "",
  note: "",
};

const API_BASE =
  (import.meta as any).env?.VITE_API_URL || "http://localhost:3000/api";

export default function MedicinesPage() {
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("ALL");
  const [lowStockOnly, setLowStockOnly] = useState(false);

  // Modal เพิ่ม/แก้ไข
  const [showModal, setShowModal] = useState(false);
  const [editingItem, setEditingItem] = useState<Medicine | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState(emptyForm);

  // Modal เติมสต็อก (Restock LOT)
  const [restockItem, setRestockItem] = useState<Medicine | null>(null);
  const [restockForm, setRestockForm] = useState(emptyRestockForm);
  const [restocking, setRestocking] = useState(false);

  // Modal ดูประวัติล็อตยา
  const [batchItem, setBatchItem] = useState<Medicine | null>(null);
  const [batches, setBatches] = useState<MedicineBatch[]>([]);
  const [loadingBatches, setLoadingBatches] = useState(false);

  const loadMedicines = async () => {
    setLoading(true);
    setError("");
    try {
      const data = await api.getMedicines();
      setMedicines(data);
    } catch (err: any) {
      setError(err.message || "ไม่สามารถโหลดข้อมูลคลังยาได้");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMedicines();
  }, []);

  const openCreateModal = () => {
    setEditingItem(null);
    setForm(emptyForm);
    setError("");
    setShowModal(true);
  };

  const openEditModal = (item: Medicine) => {
    setEditingItem(item);
    setForm({
      code: item.code,
      name: item.name,
      category: item.category,
      unit: item.unit,
      costPrice:
        item.costPrice !== undefined ? String(item.costPrice) : "0",
      sellPrice: String(item.sellPrice),
      stockQty: item.stockQty !== null ? String(item.stockQty) : "0",
      minStock:
        item.minStock !== null && item.minStock !== undefined
          ? String(item.minStock)
          : "0",
    });
    setError("");
    setShowModal(true);
  };

  const openRestockModal = (item: Medicine) => {
    setRestockItem(item);
    setRestockForm({
      ...emptyRestockForm,
      costPrice:
        item.costPrice !== undefined ? String(item.costPrice) : "",
    });
    setError("");
  };

  const openBatchesModal = async (item: Medicine) => {
    setBatchItem(item);
    setBatches([]);
    setLoadingBatches(true);
    setError("");
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`${API_BASE}/medicines/${item.id}/batches`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || "ไม่สามารถดึงประวัติล็อตยาได้");
      }
      const data = await res.json();
      setBatches(Array.isArray(data) ? data : []);
    } catch (err: any) {
      setError(err.message || "ไม่สามารถดึงประวัติล็อตยาได้");
    } finally {
      setLoadingBatches(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const stockable = isStockable(form.category);
      const payload = {
        code: form.code.trim(),
        name: form.name.trim(),
        category: form.category,
        unit: form.unit.trim(),
        costPrice: Number(form.costPrice || 0),
        sellPrice: Number(form.sellPrice),
        stockQty: stockable ? Number(form.stockQty || 0) : null,
        minStock: stockable ? Number(form.minStock || 0) : null,
      };

      if (editingItem) {
        await api.updateMedicine(editingItem.id, payload);
      } else {
        await api.createMedicine(payload);
      }

      setShowModal(false);
      setEditingItem(null);
      setForm(emptyForm);
      await loadMedicines();
    } catch (err: any) {
      setError(err.message || "ไม่สามารถบันทึกข้อมูลได้");
    } finally {
      setSubmitting(false);
    }
  };

  const handleRestockSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!restockItem) return;
    setError("");
    setRestocking(true);
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(
        `${API_BASE}/medicines/${restockItem.id}/restock`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({
            quantity: Number(restockForm.quantity),
            costPrice: restockForm.costPrice
              ? Number(restockForm.costPrice)
              : undefined,
            newSellPrice: restockForm.newSellPrice
              ? Number(restockForm.newSellPrice)
              : undefined,
            lotNumber: restockForm.lotNumber.trim() || undefined,
            expireDate: restockForm.expireDate || undefined,
            supplier: restockForm.supplier.trim() || undefined,
            note: restockForm.note.trim() || undefined,
          }),
        }
      );

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || "ไม่สามารถรับเข้าล็อตยาได้");
      }

      setRestockItem(null);
      setRestockForm(emptyRestockForm);
      await loadMedicines();
    } catch (err: any) {
      setError(err.message || "ไม่สามารถรับเข้าล็อตยาได้");
    } finally {
      setRestocking(false);
    }
  };

  const handleDelete = async (item: Medicine) => {
    const ok = window.confirm(
      `ต้องการลบรายการ "${item.name}" (${item.code}) ใช่หรือไม่?`
    );
    if (!ok) return;

    setError("");
    try {
      await api.deleteMedicine(item.id);
      await loadMedicines();
    } catch (err: any) {
      setError(err.message || "ไม่สามารถลบรายการได้");
    }
  };

  const filtered = medicines.filter((m) => {
    const matchSearch =
      m.name.toLowerCase().includes(search.toLowerCase()) ||
      m.code.toLowerCase().includes(search.toLowerCase());
    const matchCat = categoryFilter === "ALL" || m.category === categoryFilter;
    const isLow =
      isStockable(m.category) &&
      m.stockQty !== null &&
      m.minStock !== null &&
      m.minStock !== undefined &&
      m.stockQty <= m.minStock;
    const matchLow = !lowStockOnly || isLow;
    return matchSearch && matchCat && matchLow;
  });

  // สรุปสถิติ
  const totalCount = medicines.length;
  const stockableItems = medicines.filter((m) => isStockable(m.category));
  const lowStockCount = stockableItems.filter(
    (m) =>
      m.stockQty !== null &&
      m.minStock !== null &&
      m.minStock !== undefined &&
      m.stockQty <= m.minStock
  ).length;
  const serviceCount = totalCount - stockableItems.length;

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 py-20 text-slate-500">
        <Loader2 className="h-7 w-7 animate-spin text-blue-600" />
        <span className="text-sm font-medium">
          กำลังโหลดข้อมูลคลังยาและค่าบริการ...
        </span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Quick Stats Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="flex items-center gap-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-slate-100 text-slate-700">
            <Package className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">รายการทั้งหมด</p>
            <p className="text-2xl font-bold tabular-nums text-slate-900">
              {totalCount.toLocaleString()}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
            <Pill className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">
              รายการยา (ตัดสต็อก)
            </p>
            <p className="text-2xl font-bold tabular-nums text-slate-900">
              {stockableItems.length.toLocaleString()}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setLowStockOnly((prev) => !prev)}
          className={`flex cursor-pointer items-center gap-4 rounded-2xl border p-5 text-left shadow-sm transition ${
            lowStockOnly
              ? "border-red-400 bg-red-50/60 ring-2 ring-red-200"
              : "border-slate-200/80 bg-white hover:border-slate-300"
          }`}
          title="คลิกเพื่อกรองเฉพาะรายการใกล้หมด"
        >
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${
              lowStockCount > 0
                ? "bg-red-50 text-red-500"
                : "bg-emerald-50 text-emerald-600"
            }`}
          >
            {lowStockCount > 0 ? (
              <AlertTriangle className="h-5 w-5" />
            ) : (
              <CheckCircle2 className="h-5 w-5" />
            )}
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">
              ใกล้หมด / ต้องสั่งเพิ่ม
            </p>
            <p
              className={`text-2xl font-bold tabular-nums ${
                lowStockCount > 0 ? "text-red-600" : "text-emerald-700"
              }`}
            >
              {lowStockCount.toLocaleString()}
            </p>
          </div>
        </button>

        <div className="flex items-center gap-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-purple-50 text-purple-600">
            <FlaskConical className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">บริการ / Lab</p>
            <p className="text-2xl font-bold tabular-nums text-slate-900">
              {serviceCount.toLocaleString()}
            </p>
          </div>
        </div>
      </div>

      {error && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Search + Actions + Category Filter Pills */}
      <div className="space-y-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="ค้นหาชื่อยา หรือรหัส (เช่น MED-001)..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm text-slate-800 transition focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-500/10"
            />
          </div>
          <div className="flex items-center gap-2">
            {lowStockOnly && (
              <button
                type="button"
                onClick={() => setLowStockOnly(false)}
                className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-xs font-semibold text-red-700 hover:bg-red-100"
              >
                <X className="h-3.5 w-3.5" />
                แสดงทั้งหมด
              </button>
            )}
            <button
              type="button"
              onClick={loadMedicines}
              className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50"
            >
              <RefreshCw className="h-4 w-4 text-slate-500" />
              รีเฟรชข้อมูล
            </button>
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-blue-600/20 transition hover:bg-blue-700"
            >
              <Plus className="h-4 w-4" />
              เพิ่มรายการ
            </button>
          </div>
        </div>

        {/* Category Pills */}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <button
            type="button"
            onClick={() => setCategoryFilter("ALL")}
            className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              categoryFilter === "ALL"
                ? "bg-slate-900 text-white shadow-sm"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            ทั้งหมด ({totalCount})
          </button>
          {(Object.keys(CATEGORY_META) as Medicine["category"][]).map((key) => {
            const meta = CATEGORY_META[key];
            const Icon = meta.icon;
            const count = medicines.filter((m) => m.category === key).length;
            const active = categoryFilter === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setCategoryFilter(key)}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  active
                    ? "bg-blue-600 text-white shadow-sm"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {meta.label} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200/80 bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-5 py-3.5">รหัส</th>
                <th className="px-5 py-3.5">ชื่อรายการ</th>
                <th className="px-5 py-3.5">ประเภท</th>
                <th className="px-5 py-3.5 text-right">ราคาขาย</th>
                <th className="px-5 py-3.5 text-center">คงเหลือ</th>
                <th className="px-5 py-3.5 text-center">สถานะ</th>
                <th className="px-5 py-3.5 text-right">จัดการ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-14 text-center">
                    <div className="mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-400">
                      <Package className="h-5 w-5" />
                    </div>
                    <p className="text-sm font-medium text-slate-600">
                      ไม่พบรายการยาหรือค่าบริการ
                    </p>
                    <p className="mt-0.5 text-xs text-slate-400">
                      ลองเปลี่ยนคำค้นหาหรือกด &quot;+ เพิ่มรายการ&quot;
                    </p>
                  </td>
                </tr>
              ) : (
                filtered.map((m) => {
                  const meta = CATEGORY_META[m.category];
                  const Icon = meta.icon;
                  const stockable = isStockable(m.category);
                  const qty = m.stockQty ?? 0;
                  const min = m.minStock ?? 0;
                  const isLow =
                    stockable &&
                    m.stockQty !== null &&
                    m.minStock !== null &&
                    m.minStock !== undefined &&
                    qty <= min;
                  const barPct =
                    stockable && min > 0
                      ? Math.min(100, Math.round((qty / (min * 2)) * 100))
                      : 100;

                  return (
                    <tr
                      key={m.id}
                      className="transition hover:bg-slate-50/80"
                    >
                      <td className="px-5 py-3.5 font-mono text-xs font-medium text-slate-500">
                        {m.code}
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <div
                            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${meta.iconBg}`}
                          >
                            <Icon className="h-4 w-4" />
                          </div>
                          <div>
                            <div className="font-semibold text-slate-900">
                              {m.name}
                            </div>
                            <div className="text-[11px] text-slate-400">
                              หน่วย: {m.unit}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3.5">
                        <span
                          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${meta.badgeClass}`}
                        >
                          {meta.label}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-right font-bold tabular-nums text-slate-900">
                        {Number(m.sellPrice).toLocaleString()}
                        <span className="ml-1 text-xs font-normal text-slate-400">
                          บาท
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-center">
                        {stockable ? (
                          <div className="mx-auto w-24 space-y-1">
                            <div className="flex items-baseline justify-center gap-1">
                              <span
                                className={`text-xs font-bold tabular-nums ${
                                  isLow ? "text-red-600" : "text-slate-700"
                                }`}
                              >
                                {qty.toLocaleString()}
                              </span>
                              {min > 0 && (
                                <span className="text-[10px] text-slate-400">
                                  (ขั้นต่ำ {min})
                                </span>
                              )}
                            </div>
                            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                              <div
                                className={`h-full rounded-full ${
                                  isLow ? "bg-red-500" : "bg-emerald-500"
                                }`}
                                style={{ width: `${barPct}%` }}
                              />
                            </div>
                          </div>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-center">
                        {!stockable ? (
                          <span className="inline-flex items-center rounded-full bg-sky-50 px-2.5 py-0.5 text-xs font-medium text-sky-700 ring-1 ring-inset ring-sky-200/70">
                            บริการ/Lab
                          </span>
                        ) : isLow ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-semibold text-red-700 ring-1 ring-inset ring-red-200">
                            <AlertTriangle className="h-3 w-3" />
                            ใกล้หมด
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700 ring-1 ring-inset ring-emerald-200/70">
                            <CheckCircle2 className="h-3 w-3" />
                            ปกติ
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          {stockable && (
                            <>
                              <button
                                type="button"
                                onClick={() => openRestockModal(m)}
                                className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-700"
                                title="เติมสต็อก / รับเข้าล็อตใหม่"
                              >
                                <PackagePlus className="h-3.5 w-3.5" />
                                เติม
                              </button>
                              <button
                                type="button"
                                onClick={() => openBatchesModal(m)}
                                className="inline-flex cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 transition hover:bg-slate-50"
                                title="ดูประวัติล็อตยา (LOT)"
                              >
                                <History className="h-3.5 w-3.5" />
                              </button>
                            </>
                          )}
                          <button
                            type="button"
                            onClick={() => openEditModal(m)}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                            title="แก้ไขรายการ"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            แก้ไข
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(m)}
                            className="inline-flex cursor-pointer items-center justify-center rounded-lg border border-red-200 bg-red-50 p-1.5 text-red-600 transition hover:bg-red-100"
                            title="ลบรายการ"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal เพิ่ม / แก้ไขรายการ */}
      {showModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs"
          onClick={() => setShowModal(false)}
        >
          <div
            className="w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                  <Package className="h-4.5 w-4.5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    {editingItem
                      ? `แก้ไขรายการ: ${editingItem.code}`
                      : "เพิ่มยา / ค่าบริการใหม่"}
                  </h3>
                  <p className="text-xs text-slate-500">
                    กรอกรายละเอียดราคาและประเภทให้ครบถ้วน
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 p-6">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    รหัสรายการ <span className="text-red-500">*</span>
                  </label>
                  <input
                    placeholder="เช่น MED-004, LAB-003"
                    value={form.code}
                    onChange={(e) => setForm({ ...form, code: e.target.value })}
                    required
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-500/10"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    ประเภท <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={form.category}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        category: e.target.value as Medicine["category"],
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-500/10"
                  >
                    <option value="ORAL">ยากิน</option>
                    <option value="INJECTION">ยาฉีด</option>
                    <option value="TOPICAL">ยาหยอด/ยาทา</option>
                    <option value="LAB">Lab</option>
                    <option value="OTHER">อื่นๆ/บริการ</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  ชื่อรายการยา / ค่าบริการ{" "}
                  <span className="text-red-500">*</span>
                </label>
                <input
                  placeholder="เช่น ยาแก้แพ้, ตรวจอัลตราซาวด์"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  required
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-500/10"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    หน่วยนับ <span className="text-red-500">*</span>
                  </label>
                  <input
                    placeholder="เม็ด / เข็ม / ครั้ง"
                    value={form.unit}
                    onChange={(e) => setForm({ ...form, unit: e.target.value })}
                    required
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-500/10"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    ราคาทุน (บาท)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    placeholder="0"
                    value={form.costPrice}
                    onChange={(e) =>
                      setForm({ ...form, costPrice: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm tabular-nums focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-500/10"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    ราคาขาย (บาท) <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    placeholder="0"
                    value={form.sellPrice}
                    onChange={(e) =>
                      setForm({ ...form, sellPrice: e.target.value })
                    }
                    required
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm tabular-nums focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-500/10"
                  />
                </div>
              </div>

              {isStockable(form.category) && (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                      จำนวนคงเหลือ
                    </label>
                    <input
                      type="number"
                      min={0}
                      placeholder="0"
                      value={form.stockQty}
                      onChange={(e) =>
                        setForm({ ...form, stockQty: e.target.value })
                      }
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm tabular-nums focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-500/10"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                      จุดแจ้งเตือนขั้นต่ำ (Min Stock)
                    </label>
                    <input
                      type="number"
                      min={0}
                      placeholder="10"
                      value={form.minStock}
                      onChange={(e) =>
                        setForm({ ...form, minStock: e.target.value })
                      }
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm tabular-nums focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-500/10"
                    />
                  </div>
                </div>
              )}

              <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="cursor-pointer rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-blue-600/20 transition hover:bg-blue-700 disabled:bg-slate-300"
                >
                  {submitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <CheckCircle2 className="h-4 w-4" />
                  )}
                  {editingItem ? "บันทึกการแก้ไข" : "เพิ่มรายการ"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal เติมสต็อกแบบแยกล็อต (Restock LOT) */}
      {restockItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs"
          onClick={() => setRestockItem(null)}
        >
          <div
            className="w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 bg-emerald-600 px-6 py-4 text-white">
              <div className="flex items-center gap-2.5">
                <PackagePlus className="h-5 w-5" />
                <div>
                  <h3 className="text-sm font-bold">
                    รับเข้าล็อตใหม่: {restockItem.name}
                  </h3>
                  <p className="text-xs text-emerald-100">
                    คงเหลือปัจจุบัน {restockItem.stockQty ?? 0}{" "}
                    {restockItem.unit}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setRestockItem(null)}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-emerald-100 transition hover:bg-emerald-700 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleRestockSubmit} className="space-y-4 p-6">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    จำนวนที่รับเข้า ({restockItem.unit}){" "}
                    <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    min={1}
                    required
                    placeholder="เช่น 50"
                    value={restockForm.quantity}
                    onChange={(e) =>
                      setRestockForm({
                        ...restockForm,
                        quantity: e.target.value,
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm tabular-nums focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-emerald-500/10"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    ราคาทุนต่อหน่วยรอบนี้ (บาท)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    placeholder="เช่น 12.50"
                    value={restockForm.costPrice}
                    onChange={(e) =>
                      setRestockForm({
                        ...restockForm,
                        costPrice: e.target.value,
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm tabular-nums focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-emerald-500/10"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    เลขล็อต (LOT Number)
                  </label>
                  <input
                    placeholder="เช่น LOT-2026-12"
                    value={restockForm.lotNumber}
                    onChange={(e) =>
                      setRestockForm({
                        ...restockForm,
                        lotNumber: e.target.value,
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-emerald-500/10"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    วันหมดอายุ (Expire Date)
                  </label>
                  <input
                    type="date"
                    value={restockForm.expireDate}
                    onChange={(e) =>
                      setRestockForm({
                        ...restockForm,
                        expireDate: e.target.value,
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-emerald-500/10"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    ปรับราคาขายใหม่ (เว้นว่างถ้าใช้ราคาเดิม)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    placeholder={`เดิม ${Number(restockItem.sellPrice).toLocaleString()} บาท`}
                    value={restockForm.newSellPrice}
                    onChange={(e) =>
                      setRestockForm({
                        ...restockForm,
                        newSellPrice: e.target.value,
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm tabular-nums focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-emerald-500/10"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    ชื่อร้าน / ซัพพลายเออร์
                  </label>
                  <input
                    placeholder="เช่น บริษัท ยาสัตว์ไทย"
                    value={restockForm.supplier}
                    onChange={(e) =>
                      setRestockForm({
                        ...restockForm,
                        supplier: e.target.value,
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-emerald-500/10"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setRestockItem(null)}
                  className="cursor-pointer rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  disabled={restocking}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-emerald-600/20 transition hover:bg-emerald-700 disabled:bg-slate-300"
                >
                  {restocking ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <PackagePlus className="h-4 w-4" />
                  )}
                  บันทึกรับเข้าสต็อก
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal ประวัติล็อตยา (LOT History) */}
      {batchItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs"
          onClick={() => setBatchItem(null)}
        >
          <div
            className="w-full max-w-2xl overflow-hidden rounded-2xl bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 bg-slate-900 px-6 py-4 text-white">
              <div className="flex items-center gap-2.5">
                <History className="h-5 w-5 text-sky-400" />
                <div>
                  <h3 className="text-sm font-bold">
                    ประวัติล็อตยา: {batchItem.name}
                  </h3>
                  <p className="text-xs text-slate-400">
                    เรียงตามวันหมดอายุใกล้สุดก่อน (FEFO)
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setBatchItem(null)}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-800 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="max-h-96 overflow-y-auto p-6">
              {loadingBatches ? (
                <div className="flex items-center justify-center gap-2 py-10 text-sm text-slate-500">
                  <Loader2 className="h-5 w-5 animate-spin text-blue-600" />
                  กำลังโหลดประวัติล็อตยา...
                </div>
              ) : batches.length === 0 ? (
                <p className="py-10 text-center text-sm text-slate-400">
                  ยังไม่มีประวัติการรับเข้าล็อตยา
                </p>
              ) : (
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 text-slate-500">
                    <tr>
                      <th className="pb-2">LOT</th>
                      <th className="pb-2">วันที่รับเข้า</th>
                      <th className="pb-2">วันหมดอายุ</th>
                      <th className="pb-2 text-right">ต้นทุน/หน่วย</th>
                      <th className="pb-2 text-right">คงเหลือ / รับเข้า</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {batches.map((b) => (
                      <tr key={b.id}>
                        <td className="py-2.5 font-mono font-semibold text-slate-800">
                          {b.lotNumber || "—"}
                        </td>
                        <td className="py-2.5 tabular-nums text-slate-500">
                          {new Date(b.receivedAt).toLocaleDateString("th-TH")}
                        </td>
                        <td className="py-2.5 tabular-nums text-slate-700">
                          {b.expireDate
                            ? new Date(b.expireDate).toLocaleDateString("th-TH")
                            : "—"}
                        </td>
                        <td className="py-2.5 text-right tabular-nums text-slate-800">
                          {Number(b.costPrice).toLocaleString()} บาท
                        </td>
                        <td className="py-2.5 text-right font-bold tabular-nums text-slate-900">
                          {b.qtyRemaining} / {b.qtyReceived}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}