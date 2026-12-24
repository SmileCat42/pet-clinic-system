import { useEffect, useMemo, useState } from "react";
import {
  Users,
  PawPrint,
  Receipt,
  AlertTriangle,
  TrendingUp,
  Clock,
  CheckCircle2,
  Stethoscope,
  Pill,
  ArrowRight,
  Loader2,
  Calendar,
  X,
} from "lucide-react";
import { api } from "../lib/api";

type Tab =
  | "dashboard"
  | "owners"
  | "treatments"
  | "invoices"
  | "medicines"
  | "appointments";

type DatePreset = "all" | "today" | "month" | "custom";

interface DashboardPageProps {
  onNavigate?: (tab: Tab) => void;
  userName?: string;
}

function formatGreetingName(name?: string) {
  if (!name) return "";
  const trimmed = name.trim();
  const hasPrefix = /^(น\.สพ\.|สพ\.ญ\.|นาย|นางสาว|นาง|คุณ|ดร\.|นพ\.|พญ\.)/.test(
    trimmed
  );
  return hasPrefix ? ` ${trimmed}` : ` คุณ${trimmed}`;
}

function toLocalDateStr(date: Date | string) {
  const d = typeof date === "string" ? new Date(date) : date;
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export default function DashboardPage({
  onNavigate,
  userName,
}: DashboardPageProps) {
  const [loading, setLoading] = useState(true);
  const [allInvoices, setAllInvoices] = useState<any[]>([]);
  const [baseStats, setBaseStats] = useState({
    ownersCount: 0,
    petsCount: 0,
    medicinesCount: 0,
    lowStockCount: 0,
  });
  const [lowStockItems, setLowStockItems] = useState<any[]>([]);

  // ตัวกรองวันที่รายได้
  const [datePreset, setDatePreset] = useState<DatePreset>("all");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  useEffect(() => {
    const loadDashboard = async () => {
      setLoading(true);
      try {
        const [ownersRes, medsRes, invoicesRes] = await Promise.allSettled([
          api.getOwners(),
          api.getMedicines(),
          (api as any).getInvoices?.() ?? Promise.resolve([]),
        ]);

        const owners =
          ownersRes.status === "fulfilled" && Array.isArray(ownersRes.value)
            ? ownersRes.value
            : [];
        const meds =
          medsRes.status === "fulfilled" && Array.isArray(medsRes.value)
            ? medsRes.value
            : [];
        const invoices =
          invoicesRes.status === "fulfilled" && Array.isArray(invoicesRes.value)
            ? invoicesRes.value
            : [];

        const petsCount = owners.reduce(
          (sum: number, o: any) => sum + (o.pets?.length || 0),
          0
        );
        const stockable = meds.filter(
          (m: any) =>
            m.category === "ORAL" ||
            m.category === "INJECTION" ||
            m.category === "TOPICAL"
        );
        const lowStock = stockable.filter(
          (m: any) =>
            m.stockQty !== null &&
            m.minStock !== null &&
            m.stockQty <= m.minStock
        );

        setBaseStats({
          ownersCount: owners.length,
          petsCount,
          medicinesCount: meds.length,
          lowStockCount: lowStock.length,
        });
        setLowStockItems(lowStock.slice(0, 5));
        setAllInvoices(invoices);
      } finally {
        setLoading(false);
      }
    };

    loadDashboard();
  }, []);

  // คำนวณใบเสร็จและยอดรายรับตามช่วงวันที่ที่เลือก
  const { filteredInvoices, paidRevenue, unpaidCount, unpaidTotal, rangeLabel } =
    useMemo(() => {
      const todayStr = toLocalDateStr(new Date());
      const monthPrefix = todayStr.slice(0, 7); // YYYY-MM

      const filtered = allInvoices.filter((inv: any) => {
        if (datePreset === "all") return true;
        const rawDate = inv.paidAt || inv.createdAt || inv.issuedAt;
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

      const paid = filtered
        .filter((i: any) => i.paymentStatus === "PAID")
        .reduce((sum: number, i: any) => sum + Number(i.netAmount || 0), 0);

      const unpaid = filtered.filter((i: any) => i.paymentStatus === "UNPAID");
      const unpaidSum = unpaid.reduce(
        (sum: number, i: any) => sum + Number(i.balanceDue || i.netAmount || 0),
        0
      );

      let label = "ทั้งหมด";
      if (datePreset === "today") label = "วันนี้";
      else if (datePreset === "month") label = "เดือนนี้";
      else if (datePreset === "custom") {
        if (startDate && endDate) label = `${startDate} ถึง ${endDate}`;
        else if (startDate) label = `ตั้งแต่ ${startDate}`;
        else if (endDate) label = `ถึง ${endDate}`;
        else label = "กำหนดเอง";
      }

      return {
        filteredInvoices: filtered,
        paidRevenue: paid,
        unpaidCount: unpaid.length,
        unpaidTotal: unpaidSum,
        rangeLabel: label,
      };
    }, [allInvoices, datePreset, startDate, endDate]);

  const recentInvoices = filteredInvoices.slice(0, 5);
  const hasLowStock = baseStats.lowStockCount > 0;

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 py-20 text-slate-500">
        <Loader2 className="h-7 w-7 animate-spin text-blue-600" />
        <span className="text-sm font-medium">
          กำลังโหลดข้อมูลภาพรวมคลินิก...
        </span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl bg-gradient-to-r from-slate-900 via-slate-800 to-blue-950 p-6 text-white shadow-sm sm:flex-row sm:items-center">
        <div>
          <div className="text-xs font-medium text-sky-400">
            ภาพรวมคลินิก • DogTorCat
          </div>
          <h2 className="mt-1 text-xl font-bold">
            สวัสดีครับ{formatGreetingName(userName)} 👋
          </h2>
          <p className="mt-1 text-xs text-slate-300">
            สรุปข้อมูลลูกค้า สัตว์เลี้ยง คลังยา และรายรับของคลินิกแบบเรียลไทม์
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => onNavigate?.("treatments")}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white shadow-md shadow-blue-600/30 transition hover:bg-blue-500"
          >
            <Stethoscope className="h-4 w-4" />
            บันทึกการรักษา
          </button>
          <button
            onClick={() => onNavigate?.("owners")}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-white/10 px-4 py-2.5 text-xs font-semibold text-white ring-1 ring-white/20 transition hover:bg-white/20"
          >
            <Users className="h-4 w-4" />
            เพิ่มเจ้าของ/สัตว์เลี้ยง
          </button>
        </div>
      </div>

      {/* แถบเลือกช่วงวันที่ดูรายได้ */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white px-5 py-3 shadow-sm">
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
          <Calendar className="h-4 w-4 text-blue-600" />
          <span>ช่วงเวลาดูรายได้:</span>
          <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-medium text-blue-700">
            {rangeLabel}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { key: "all", label: "ทั้งหมด" },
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
                  ? "bg-blue-600 text-white shadow-xs"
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
              {(startDate || endDate) && (
                <button
                  type="button"
                  onClick={() => {
                    setStartDate("");
                    setEndDate("");
                  }}
                  title="ล้างวันที่"
                  className="cursor-pointer rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition hover:border-slate-300">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">
              รายรับที่ชำระแล้ว
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <TrendingUp className="h-4.5 w-4.5" />
            </div>
          </div>
          <div className="mt-3 text-2xl font-bold tabular-nums text-slate-900">
            {paidRevenue.toLocaleString()}{" "}
            <span className="text-xs font-normal text-slate-400">บาท</span>
          </div>
          <div className="mt-1 text-[11px] font-medium text-emerald-600">
            จากใบเสร็จ {filteredInvoices.length} ใบ ({rangeLabel})
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition hover:border-slate-300">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">
              ยอดรอชำระ
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
              <Clock className="h-4.5 w-4.5" />
            </div>
          </div>
          <div
            className={`mt-3 text-2xl font-bold tabular-nums ${
              unpaidTotal > 0 ? "text-amber-600" : "text-slate-900"
            }`}
          >
            {unpaidTotal.toLocaleString()}{" "}
            <span className="text-xs font-normal text-slate-400">บาท</span>
          </div>
          <div className="mt-1 text-[11px] text-slate-500">
            ค้างชำระ {unpaidCount} ใบเสร็จ
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition hover:border-slate-300">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">
              สัตว์เลี้ยงในระบบ
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
              <PawPrint className="h-4.5 w-4.5" />
            </div>
          </div>
          <div className="mt-3 text-2xl font-bold tabular-nums text-slate-900">
            {baseStats.petsCount.toLocaleString()}{" "}
            <span className="text-xs font-normal text-slate-400">ตัว</span>
          </div>
          <div className="mt-1 text-[11px] text-slate-500">
            เจ้าของทั้งหมด {baseStats.ownersCount.toLocaleString()} ราย
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition hover:border-slate-300">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">
              ยาใกล้หมดสต็อก
            </span>
            <div
              className={`flex h-9 w-9 items-center justify-center rounded-xl ${
                hasLowStock
                  ? "bg-red-50 text-red-500"
                  : "bg-emerald-50 text-emerald-600"
              }`}
            >
              {hasLowStock ? (
                <AlertTriangle className="h-4.5 w-4.5" />
              ) : (
                <CheckCircle2 className="h-4.5 w-4.5" />
              )}
            </div>
          </div>
          <div
            className={`mt-3 text-2xl font-bold tabular-nums ${
              hasLowStock ? "text-red-600" : "text-slate-900"
            }`}
          >
            {baseStats.lowStockCount.toLocaleString()}{" "}
            <span className="text-xs font-normal text-slate-400">รายการ</span>
          </div>
          <div className="mt-1 text-[11px] text-slate-500">
            จากคลังยา/บริการ {baseStats.medicinesCount} รายการ
          </div>
        </div>
      </div>

      {/* 2-Column Content */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* ใบเสร็จล่าสุด */}
        <section className="flex flex-col rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm lg:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Receipt className="h-4.5 w-4.5 text-blue-600" />
              <h3 className="text-sm font-bold text-slate-900">
                ใบเสร็จล่าสุด ({rangeLabel})
              </h3>
            </div>
            <button
              onClick={() => onNavigate?.("invoices")}
              className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700"
            >
              ดูทั้งหมด
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {recentInvoices.length === 0 ? (
            <div className="flex flex-1 items-center justify-center py-10 text-center text-xs text-slate-400">
              ไม่พบรายการใบเสร็จในช่วงวันที่ที่เลือก
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {recentInvoices.map((inv: any) => {
                const isPaid = inv.paymentStatus === "PAID";
                return (
                  <div
                    key={inv.id}
                    className="flex items-center justify-between gap-3 py-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-slate-800">
                          {inv.invoiceNumber}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                            isPaid
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-amber-50 text-amber-700"
                          }`}
                        >
                          {isPaid ? (
                            <CheckCircle2 className="h-3 w-3" />
                          ) : (
                            <Clock className="h-3 w-3" />
                          )}
                          {isPaid ? "ชำระแล้ว" : "รอชำระ"}
                        </span>
                      </div>
                      <div className="mt-0.5 truncate text-xs text-slate-500">
                        {inv.medicalRecord?.pet?.name
                          ? `${inv.medicalRecord.pet.name} • `
                          : ""}
                        {inv.medicalRecord?.pet?.owner
                          ? `${inv.medicalRecord.pet.owner.firstName} ${inv.medicalRecord.pet.owner.lastName}`
                          : "—"}
                      </div>
                    </div>
                    <div className="shrink-0 text-right text-sm font-bold tabular-nums text-slate-900">
                      {Number(inv.netAmount || 0).toLocaleString()} ฿
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* แจ้งเตือนยาใกล้หมด + ทางลัดตารางนัดหมาย */}
        <section className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm lg:col-span-5">
          <div>
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Pill
                  className={`h-4.5 w-4.5 ${
                    hasLowStock ? "text-red-500" : "text-emerald-600"
                  }`}
                />
                <h3 className="text-sm font-bold text-slate-900">
                  แจ้งเตือนยาใกล้หมด
                </h3>
              </div>
              <button
                onClick={() => onNavigate?.("medicines")}
                className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700"
              >
                ไปคลังยา
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            {lowStockItems.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-emerald-200 bg-emerald-50/40 py-8 text-center">
                <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-600">
                  <CheckCircle2 className="h-5 w-5" />
                </div>
                <p className="text-xs font-semibold text-emerald-800">
                  สต็อกยาทุกรายการอยู่ในเกณฑ์ปกติ
                </p>
                <p className="mt-0.5 text-[11px] text-emerald-600/80">
                  ไม่มีรายการที่ต่ำกว่าจำนวนขั้นต่ำ
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {lowStockItems.map((m: any) => (
                  <div
                    key={m.id}
                    className="flex items-center justify-between rounded-xl border border-red-100 bg-red-50/50 px-3.5 py-2.5 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="truncate font-semibold text-slate-900">
                        {m.name}
                      </div>
                      <div className="font-mono text-[10px] text-slate-400">
                        {m.code}
                      </div>
                    </div>
                    <div className="shrink-0 text-right tabular-nums">
                      <div className="font-bold text-red-600">
                        เหลือ {m.stockQty ?? 0} {m.unit}
                      </div>
                      <div className="text-[10px] text-slate-400">
                        ขั้นต่ำ {m.minStock ?? 0}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => onNavigate?.("appointments")}
            className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-left transition hover:border-blue-300 hover:bg-blue-50/60"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-blue-600">
                <Calendar className="h-4.5 w-4.5" />
              </div>
              <div>
                <div className="text-xs font-bold text-slate-800">
                  ตรวจสอบตารางนัดหมาย
                </div>
                <div className="text-[11px] text-slate-500">
                  ดูคิวตรวจและนัดหมายที่จองเข้ามาทั้งหมด
                </div>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 shrink-0 text-slate-400" />
          </button>
        </section>
      </div>
    </div>
  );
}