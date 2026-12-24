import { useEffect, useMemo, useState } from "react";
import {
  Receipt,
  Search,
  RefreshCw,
  CheckCircle2,
  Clock,
  XCircle,
  Banknote,
  CreditCard,
  Smartphone,
  Printer,
  X,
  Loader2,
  AlertTriangle,
  PawPrint,
  User,
  Calendar,
} from "lucide-react";
import { api } from "../lib/api";

type PaymentStatus = "UNPAID" | "PAID" | "CANCELLED";
type PaymentMethod = "CASH" | "TRANSFER" | "CARD";
type DatePreset = "all" | "today" | "month" | "custom";

interface Prescription {
  id: number;
  quantity: number;
  unitPrice: number | string;
  dosageNote?: string | null;
  medicine: {
    id: number;
    name: string;
    unit: string;
    code: string;
  };
}

interface Invoice {
  id: number;
  invoiceNumber: string;
  issuedAt: string;
  totalAmount: number | string;
  discount: number | string;
  deposit: number | string;
  netAmount: number | string;
  balanceDue: number | string;
  paymentStatus: PaymentStatus;
  paymentMethod?: PaymentMethod | null;
  paidAt?: string | null;
  medicalRecord?: {
    id: number;
    symptoms?: string;
    diagnosis?: string;
    pet?: {
      name: string;
      species: string;
      breed?: string | null;
      owner?: {
        firstName: string;
        lastName: string;
        phone: string;
        address?: string | null;
      };
    };
    vet?: {
      fullName: string;
    };
    prescriptions?: Prescription[];
  };
}

const STATUS_META: Record<
  PaymentStatus,
  { label: string; badgeClass: string; Icon: typeof CheckCircle2 }
> = {
  PAID: {
    label: "ชำระแล้ว",
    badgeClass: "bg-emerald-50 text-emerald-700 ring-emerald-200/80",
    Icon: CheckCircle2,
  },
  UNPAID: {
    label: "รอชำระ",
    badgeClass: "bg-amber-50 text-amber-700 ring-amber-200/80",
    Icon: Clock,
  },
  CANCELLED: {
    label: "ยกเลิก",
    badgeClass: "bg-slate-100 text-slate-600 ring-slate-200",
    Icon: XCircle,
  },
};

const METHOD_OPTIONS: {
  id: PaymentMethod;
  label: string;
  Icon: typeof Banknote;
}[] = [
  { id: "CASH", label: "เงินสด", Icon: Banknote },
  { id: "TRANSFER", label: "โอนผ่านธนาคาร", Icon: Smartphone },
  { id: "CARD", label: "บัตรเครดิต/เดบิต", Icon: CreditCard },
];

function toLocalDateStr(date: Date | string) {
  const d = typeof date === "string" ? new Date(date) : date;
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export default function InvoicesPage() {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | PaymentStatus>("ALL");

  // ตัวกรองช่วงวันที่
  const [datePreset, setDatePreset] = useState<DatePreset>("all");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  // Modal รายละเอียด & ชำระเงิน
  const [selected, setSelected] = useState<Invoice | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("TRANSFER");
  const [paying, setPaying] = useState(false);

  const loadInvoices = async () => {
    setLoading(true);
    setError("");
    try {
      const data = await (api as any).getInvoices();
      setInvoices(Array.isArray(data) ? data : []);
    } catch (err: any) {
      setError(
        err.message ||
          "ไม่สามารถโหลดข้อมูลใบเสร็จได้ (กรุณาตรวจสอบว่า Backend มี route /api/invoices แล้ว)"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadInvoices();
  }, []);

  const handlePay = async () => {
    if (!selected) return;
    setPaying(true);
    setError("");
    try {
      await (api as any).payInvoice(selected.id, { paymentMethod });
      setSelected(null);
      await loadInvoices();
    } catch (err: any) {
      setError(err.message || "บันทึกการชำระเงินไม่สำเร็จ");
    } finally {
      setPaying(false);
    }
  };

  // กรองตามวันที่ก่อน เพื่อใช้คำนวณ KPI ตามช่วงวันที่ที่เลือก
  const dateFiltered = useMemo(() => {
    const todayStr = toLocalDateStr(new Date());
    const monthPrefix = todayStr.slice(0, 7);

    return invoices.filter((inv) => {
      if (datePreset === "all") return true;
      const rawDate = inv.issuedAt || inv.paidAt;
      if (!rawDate) return false;
      const invDate = toLocalDateStr(rawDate);

      if (datePreset === "today") return invDate === todayStr;
      if (datePreset === "month") return invDate.startsWith(monthPrefix);
      if (datePreset === "custom") {
        if (startDate && invDate < startDate) return false;
        if (endDate && invDate > endDate) return false;
        return true;
      }
      return true;
    });
  }, [invoices, datePreset, startDate, endDate]);

  // กรองต่อด้วยคำค้นหาและสถานะ
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return dateFiltered.filter((inv) => {
      const ownerName = inv.medicalRecord?.pet?.owner
        ? `${inv.medicalRecord.pet.owner.firstName} ${inv.medicalRecord.pet.owner.lastName}`.toLowerCase()
        : "";
      const petName = (inv.medicalRecord?.pet?.name || "").toLowerCase();
      const matchSearch =
        !q ||
        inv.invoiceNumber.toLowerCase().includes(q) ||
        ownerName.includes(q) ||
        petName.includes(q);
      const matchStatus =
        statusFilter === "ALL" || inv.paymentStatus === statusFilter;
      return matchSearch && matchStatus;
    });
  }, [dateFiltered, search, statusFilter]);

  // สรุปสถิติตามช่วงวันที่ที่เลือก
  const totalCount = dateFiltered.length;
  const paidTotal = dateFiltered
    .filter((i) => i.paymentStatus === "PAID")
    .reduce((sum, i) => sum + Number(i.netAmount || 0), 0);
  const unpaidCount = dateFiltered.filter(
    (i) => i.paymentStatus === "UNPAID"
  ).length;
  const unpaidTotal = dateFiltered
    .filter((i) => i.paymentStatus === "UNPAID")
    .reduce((sum, i) => sum + Number(i.balanceDue || i.netAmount || 0), 0);

  const hasUnpaid = unpaidTotal > 0 || unpaidCount > 0;
  const hasActiveFilter =
    Boolean(search.trim()) ||
    statusFilter !== "ALL" ||
    datePreset !== "all" ||
    Boolean(startDate) ||
    Boolean(endDate);

  const clearFilters = () => {
    setSearch("");
    setStatusFilter("ALL");
    setDatePreset("all");
    setStartDate("");
    setEndDate("");
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 py-20 text-slate-500">
        <Loader2 className="h-7 w-7 animate-spin text-blue-600" />
        <span className="text-sm font-medium">กำลังโหลดข้อมูลใบเสร็จ...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Quick Stats Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="flex items-center gap-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
            <Receipt className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">ใบเสร็จทั้งหมด</p>
            <p className="text-2xl font-bold tabular-nums text-slate-900">
              {totalCount.toLocaleString()}{" "}
              <span className="text-xs font-normal text-slate-400">ใบ</span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">รับชำระแล้ว</p>
            <p className="text-2xl font-bold tabular-nums text-emerald-700">
              {paidTotal.toLocaleString()}{" "}
              <span className="text-xs font-normal text-slate-400">บาท</span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <div
            className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${
              hasUnpaid
                ? "bg-amber-50 text-amber-600"
                : "bg-slate-100 text-slate-400"
            }`}
          >
            <Clock className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">
              รอชำระ ({unpaidCount} ใบ)
            </p>
            <p
              className={`text-2xl font-bold tabular-nums ${
                hasUnpaid ? "text-amber-600" : "text-slate-900"
              }`}
            >
              {unpaidTotal.toLocaleString()}{" "}
              <span className="text-xs font-normal text-slate-400">บาท</span>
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

      {/* Search + Status Pills + Date Filter */}
      <div className="space-y-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="ค้นหาเลขที่ใบเสร็จ (เช่น RC...), ชื่อสัตว์เลี้ยง หรือเจ้าของ..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm text-slate-800 transition focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-500/10"
            />
          </div>
          {hasActiveFilter && (
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-100 px-3.5 py-2.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-200"
            >
              <X className="h-3.5 w-3.5" />
              ล้างตัวกรอง
            </button>
          )}
          <button
            onClick={loadInvoices}
            className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50"
          >
            <RefreshCw className="h-4 w-4 text-slate-500" />
            รีเฟรช
          </button>
        </div>

        <div className="flex flex-col gap-3 border-t border-slate-100 pt-3 lg:flex-row lg:items-center lg:justify-between">
          {/* Status Filter */}
          <div className="flex flex-wrap items-center gap-1.5">
            {(["ALL", "UNPAID", "PAID", "CANCELLED"] as const).map((st) => {
              const active = statusFilter === st;
              const label =
                st === "ALL" ? `ทั้งหมด (${totalCount})` : STATUS_META[st].label;
              return (
                <button
                  key={st}
                  onClick={() => setStatusFilter(st)}
                  className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    active
                      ? "bg-slate-900 text-white shadow-sm"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>

          {/* Date Filter */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 inline-flex items-center gap-1 text-xs font-medium text-slate-500">
              <Calendar className="h-3.5 w-3.5 text-blue-600" />
              วันที่:
            </span>
            {(
              [
                { key: "all", label: "ทุกวัน" },
                { key: "today", label: "วันนี้" },
                { key: "month", label: "เดือนนี้" },
                { key: "custom", label: "เลือกวันที่" },
              ] as const
            ).map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => {
                  setDatePreset(item.key);
                  if (item.key !== "custom") {
                    setStartDate("");
                    setEndDate("");
                  }
                }}
                className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  datePreset === item.key
                    ? "bg-blue-600 text-white shadow-sm"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {item.label}
              </button>
            ))}

            {datePreset === "custom" && (
              <div className="flex flex-wrap items-center gap-1.5 pl-1">
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs text-slate-700 focus:border-blue-500 focus:bg-white focus:outline-none"
                />
                <span className="text-xs text-slate-400">ถึง</span>
                <input
                  type="date"
                  value={endDate}
                  min={startDate || undefined}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs text-slate-700 focus:border-blue-500 focus:bg-white focus:outline-none"
                />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200/80 bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-5 py-3.5">เลขที่ใบเสร็จ</th>
                <th className="px-5 py-3.5">สัตว์เลี้ยง / เจ้าของ</th>
                <th className="px-5 py-3.5">วันที่ออก</th>
                <th className="px-5 py-3.5 text-right">ยอดสุทธิ</th>
                <th className="px-5 py-3.5 text-center">สถานะ</th>
                <th className="px-5 py-3.5 text-right">จัดการ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-14 text-center">
                    <div className="mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-400">
                      <Receipt className="h-5 w-5" />
                    </div>
                    <p className="text-sm font-medium text-slate-600">
                      ไม่พบรายการใบเสร็จในช่วงเวลาที่เลือก
                    </p>
                  </td>
                </tr>
              ) : (
                filtered.map((inv) => {
                  const meta = STATUS_META[inv.paymentStatus];
                  const StatusIcon = meta.Icon;
                  const pet = inv.medicalRecord?.pet;
                  const owner = pet?.owner;
                  return (
                    <tr key={inv.id} className="transition hover:bg-slate-50/80">
                      <td className="px-5 py-3.5 font-mono text-xs font-bold text-slate-800">
                        {inv.invoiceNumber}
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="font-semibold text-slate-900">
                          {pet ? `${pet.name} (${pet.species})` : "—"}
                        </div>
                        <div className="text-xs text-slate-400">
                          {owner
                            ? `${owner.firstName} ${owner.lastName} • ${owner.phone}`
                            : "—"}
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-xs tabular-nums text-slate-500">
                        {new Date(inv.issuedAt).toLocaleString("th-TH", {
                          dateStyle: "medium",
                          timeStyle: "short",
                        })}
                      </td>
                      <td className="px-5 py-3.5 text-right font-bold tabular-nums text-slate-900">
                        {Number(inv.netAmount).toLocaleString()}
                        <span className="ml-1 text-xs font-normal text-slate-400">
                          บาท
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-center">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${meta.badgeClass}`}
                        >
                          <StatusIcon className="h-3 w-3" />
                          {meta.label}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <button
                          onClick={() => {
                            setSelected(inv);
                            setPaymentMethod(inv.paymentMethod || "TRANSFER");
                          }}
                          className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                            inv.paymentStatus === "UNPAID"
                              ? "bg-blue-600 text-white shadow-sm hover:bg-blue-700"
                              : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                          }`}
                        >
                          {inv.paymentStatus === "UNPAID"
                            ? "ชำระเงิน"
                            : "ดูใบเสร็จ"}
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal ใบเสร็จ & รับชำระเงิน */}
      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs"
          onClick={() => setSelected(null)}
        >
          <div
            className="w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between bg-slate-900 px-6 py-4 text-white">
              <div>
                <div className="text-[11px] font-medium text-sky-400">
                  ใบเสร็จรับเงิน / RECEIPT
                </div>
                <div className="font-mono text-lg font-bold">
                  {selected.invoiceNumber}
                </div>
              </div>
              <button
                onClick={() => setSelected(null)}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-800 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-4 p-6">
              {/* ข้อมูลลูกค้า */}
              <div className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-3.5 text-xs">
                <div className="flex items-start gap-2">
                  <PawPrint className="mt-0.5 h-4 w-4 text-sky-600" />
                  <div>
                    <div className="text-slate-400">สัตว์เลี้ยง</div>
                    <div className="font-bold text-slate-800">
                      {selected.medicalRecord?.pet?.name ?? "—"}
                    </div>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <User className="mt-0.5 h-4 w-4 text-blue-600" />
                  <div>
                    <div className="text-slate-400">เจ้าของ</div>
                    <div className="font-bold text-slate-800">
                      {selected.medicalRecord?.pet?.owner
                        ? `${selected.medicalRecord.pet.owner.firstName} ${selected.medicalRecord.pet.owner.lastName}`
                        : "—"}
                    </div>
                  </div>
                </div>
              </div>

              {/* รายการยา/บริการ */}
              <div className="space-y-2 border-t border-b border-slate-100 py-3">
                {(selected.medicalRecord?.prescriptions || []).length === 0 ? (
                  <p className="py-2 text-center text-xs text-slate-400">
                    ไม่มีรายละเอียดรายการยา
                  </p>
                ) : (
                  selected.medicalRecord?.prescriptions?.map((p) => (
                    <div
                      key={p.id}
                      className="flex items-center justify-between text-xs"
                    >
                      <div>
                        <div className="font-semibold text-slate-800">
                          {p.medicine.name}
                        </div>
                        <div className="text-[11px] tabular-nums text-slate-400">
                          {p.quantity} × {Number(p.unitPrice).toLocaleString()}{" "}
                          บาท/{p.medicine.unit}
                        </div>
                      </div>
                      <div className="font-bold tabular-nums text-slate-900">
                        {(p.quantity * Number(p.unitPrice)).toLocaleString()}
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* ยอดรวมสุทธิ */}
              <div className="flex items-baseline justify-between">
                <span className="text-sm font-medium text-slate-600">
                  ยอดสุทธิ
                </span>
                <span className="text-2xl font-bold tabular-nums text-slate-900">
                  {Number(selected.netAmount).toLocaleString()}{" "}
                  <span className="text-xs font-medium text-slate-500">
                    บาท
                  </span>
                </span>
              </div>

              {/* เลือกวิธีชำระเงิน (เฉพาะใบที่ยังไม่จ่าย) */}
              {selected.paymentStatus === "UNPAID" && (
                <div className="space-y-2 pt-2">
                  <div className="text-xs font-semibold text-slate-700">
                    เลือกวิธีชำระเงิน
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {METHOD_OPTIONS.map(({ id, label, Icon }) => {
                      const active = paymentMethod === id;
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => setPaymentMethod(id)}
                          className={`flex cursor-pointer flex-col items-center gap-1.5 rounded-xl border p-3 text-xs font-semibold transition ${
                            active
                              ? "border-blue-500 bg-blue-50 text-blue-700 ring-2 ring-blue-500/20"
                              : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                          }`}
                        >
                          <Icon className="h-4 w-4" />
                          <span>{label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* ปุ่ม Action */}
              <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                >
                  <Printer className="h-3.5 w-3.5" />
                  พิมพ์
                </button>
                {selected.paymentStatus === "UNPAID" ? (
                  <button
                    type="button"
                    disabled={paying}
                    onClick={handlePay}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-semibold text-white shadow-md shadow-emerald-600/20 transition hover:bg-emerald-700 disabled:bg-slate-300"
                  >
                    {paying ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    )}
                    ยืนยันการรับชำระเงิน
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setSelected(null)}
                    className="cursor-pointer rounded-xl bg-slate-900 px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-slate-800"
                  >
                    ปิด
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}