import { useEffect, useMemo, useState } from "react";
import {
  CalendarDays,
  Clock,
  CheckCircle2,
  XCircle,
  Search,
  Plus,
  RefreshCw,
  PawPrint,
  Phone,
  X,
  Loader2,
  AlertTriangle,
  CalendarCheck,
  BadgeCheck,
  UserCheck,
  Calendar,
} from "lucide-react";
import { api } from "../lib/api";

type AppointmentStatus = "PENDING" | "CONFIRMED" | "COMPLETED" | "CANCELLED";
type StatusFilter = "ALL" | "ACTIVE" | AppointmentStatus;
type DatePreset = "all" | "today" | "month" | "custom";

interface PetOption {
  id: number;
  name: string;
  species: string;
  ownerName: string;
  ownerPhone: string;
}

interface Appointment {
  id: number;
  petId: number;
  vetId?: number | null;
  scheduledAt: string; // ISO string
  reason: string;
  status: AppointmentStatus;
  pet?: {
    id: number;
    name: string;
    species: string;
    breed?: string | null;
    owner?: {
      firstName: string;
      lastName: string;
      phone: string;
    };
  };
  vet?: {
    id: number;
    fullName: string;
  } | null;
}

interface AppointmentsPageProps {
  initialPetId?: number | null;
  onConsumeInitialPet?: () => void;
}

const STATUS_META: Record<
  AppointmentStatus,
  { label: string; badgeClass: string; Icon: typeof Clock }
> = {
  PENDING: {
    label: "รอยืนยัน",
    badgeClass: "bg-amber-50 text-amber-700 ring-amber-200/80",
    Icon: Clock,
  },
  CONFIRMED: {
    label: "ยืนยันแล้ว",
    badgeClass: "bg-blue-50 text-blue-700 ring-blue-200/80",
    Icon: BadgeCheck,
  },
  COMPLETED: {
    label: "เสร็จสิ้น",
    badgeClass: "bg-emerald-50 text-emerald-700 ring-emerald-200/80",
    Icon: CheckCircle2,
  },
  CANCELLED: {
    label: "ยกเลิก",
    badgeClass: "bg-slate-100 text-slate-600 ring-slate-200",
    Icon: XCircle,
  },
};

const getSpeciesBadge = (species: string) => {
  if (species.includes("สุนัข") || species.includes("หมา")) {
    return "bg-sky-50 text-sky-700";
  }
  if (species.includes("แมว")) {
    return "bg-amber-50 text-amber-700";
  }
  if (species.includes("กระต่าย")) {
    return "bg-pink-50 text-pink-700";
  }
  return "bg-slate-100 text-slate-700";
};

function toLocalDateStr(date: Date | string) {
  const d = typeof date === "string" ? new Date(date) : date;
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export default function AppointmentsPage({
  initialPetId,
  onConsumeInitialPet,
}: AppointmentsPageProps) {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [pets, setPets] = useState<PetOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");

  // ตัวกรองช่วงวันที่
  const [datePreset, setDatePreset] = useState<DatePreset>("all");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  // Modal เพิ่มนัดหมายใหม่
  const [showModal, setShowModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    petId: "" as number | "",
    date: toLocalDateStr(new Date()),
    time: "10:00",
    reason: "",
  });

  const loadData = async () => {
    setLoading(true);
    setError("");
    try {
      const [ownersRes, apptRes] = await Promise.allSettled([
        api.getOwners(),
        (api as any).getAppointments?.() ?? Promise.resolve([]),
      ]);

      if (ownersRes.status === "fulfilled" && Array.isArray(ownersRes.value)) {
        const allPets: PetOption[] = [];
        for (const owner of ownersRes.value) {
          for (const pet of owner.pets || []) {
            allPets.push({
              id: pet.id,
              name: pet.name,
              species: pet.species,
              ownerName: `${owner.firstName} ${owner.lastName}`,
              ownerPhone: owner.phone,
            });
          }
        }
        setPets(allPets);
      }

      if (apptRes.status === "fulfilled" && Array.isArray(apptRes.value)) {
        setAppointments(apptRes.value);
      } else if (apptRes.status === "rejected") {
        setError(
          apptRes.reason?.message ||
            "ยังไม่สามารถโหลดข้อมูลนัดหมายได้ (กรุณาตรวจสอบว่า Backend มี route /api/appointments แล้ว)"
        );
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // รับค่า petId ที่ส่งมาจากปุ่มลัดหน้า OwnersPage แล้วเปิด Modal ให้อัตโนมัติ
  useEffect(() => {
    if (initialPetId && pets.length > 0) {
      setForm((prev) => ({ ...prev, petId: initialPetId }));
      setShowModal(true);
      onConsumeInitialPet?.();
    }
  }, [initialPetId, pets]);

  const openNewAppointmentForPet = (petId: number) => {
    setForm({
      petId,
      date: toLocalDateStr(new Date()),
      time: "10:00",
      reason: "",
    });
    setShowModal(true);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.petId) {
      setError("กรุณาเลือกสัตว์เลี้ยง");
      return;
    }

    setSubmitting(true);
    setError("");
    try {
      const scheduledAt = new Date(`${form.date}T${form.time}:00`).toISOString();
      await (api as any).createAppointment({
        petId: Number(form.petId),
        scheduledAt,
        reason: form.reason.trim(),
      });

      setShowModal(false);
      setForm({
        petId: "",
        date: toLocalDateStr(new Date()),
        time: "10:00",
        reason: "",
      });
      await loadData();
    } catch (err: any) {
      setError(err.message || "ไม่สามารถบันทึกนัดหมายได้");
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateStatus = async (id: number, status: AppointmentStatus) => {
    setError("");
    try {
      await (api as any).updateAppointmentStatus(id, { status });
      await loadData();
    } catch (err: any) {
      setError(err.message || "ไม่สามารถอัปเดตสถานะนัดหมายได้");
    }
  };

  const todayStr = toLocalDateStr(new Date());
  const monthPrefix = todayStr.slice(0, 7);

  // สรุปสถิติภาพรวม
  const todayCount = appointments.filter(
    (a) => a.scheduledAt && toLocalDateStr(a.scheduledAt) === todayStr
  ).length;
  const activeCount = appointments.filter(
    (a) => a.status === "PENDING" || a.status === "CONFIRMED"
  ).length;
  const completedCount = appointments.filter(
    (a) => a.status === "COMPLETED"
  ).length;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return appointments.filter((appt) => {
      // 1. กรองวันที่
      let matchDate = true;
      if (datePreset !== "all") {
        if (!appt.scheduledAt) {
          matchDate = false;
        } else {
          const apptDate = toLocalDateStr(appt.scheduledAt);
          if (datePreset === "today") matchDate = apptDate === todayStr;
          else if (datePreset === "month")
            matchDate = apptDate.startsWith(monthPrefix);
          else if (datePreset === "custom") {
            if (startDate && apptDate < startDate) matchDate = false;
            if (endDate && apptDate > endDate) matchDate = false;
          }
        }
      }

      // 2. กรองคำค้นหา
      const petName = (appt.pet?.name || "").toLowerCase();
      const ownerName = appt.pet?.owner
        ? `${appt.pet.owner.firstName} ${appt.pet.owner.lastName}`.toLowerCase()
        : "";
      const phone = (appt.pet?.owner?.phone || "").toLowerCase();
      const reason = (appt.reason || "").toLowerCase();
      const matchSearch =
        !q ||
        petName.includes(q) ||
        ownerName.includes(q) ||
        phone.includes(q) ||
        reason.includes(q);

      // 3. กรองสถานะ
      const matchStatus =
        statusFilter === "ALL"
          ? true
          : statusFilter === "ACTIVE"
          ? appt.status === "PENDING" || appt.status === "CONFIRMED"
          : appt.status === statusFilter;

      return matchDate && matchSearch && matchStatus;
    });
  }, [
    appointments,
    datePreset,
    startDate,
    endDate,
    search,
    statusFilter,
    todayStr,
    monthPrefix,
  ]);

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
        <span className="text-sm font-medium">กำลังโหลดตารางนัดหมาย...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Quick Stats Cards (คลิกเพื่อกรองได้) */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <button
          type="button"
          onClick={() => {
            setDatePreset((prev) => (prev === "today" ? "all" : "today"));
            setStartDate("");
            setEndDate("");
          }}
          className={`flex cursor-pointer items-center gap-4 rounded-2xl border p-5 text-left shadow-sm transition ${
            datePreset === "today"
              ? "border-blue-400 bg-blue-50/40 ring-2 ring-blue-200"
              : "border-slate-200/80 bg-white hover:border-slate-300"
          }`}
          title="คลิกเพื่อกรองนัดหมายวันนี้"
        >
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
            <CalendarDays className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">นัดหมายวันนี้</p>
            <p className="text-2xl font-bold tabular-nums text-slate-900">
              {todayCount.toLocaleString()}{" "}
              <span className="text-xs font-normal text-slate-400">คิว</span>
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() =>
            setStatusFilter((prev) => (prev === "ACTIVE" ? "ALL" : "ACTIVE"))
          }
          className={`flex cursor-pointer items-center gap-4 rounded-2xl border p-5 text-left shadow-sm transition ${
            statusFilter === "ACTIVE"
              ? "border-amber-400 bg-amber-50/40 ring-2 ring-amber-200"
              : "border-slate-200/80 bg-white hover:border-slate-300"
          }`}
          title="คลิกเพื่อกรองคิวที่รอดำเนินการ"
        >
          <div
            className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${
              activeCount > 0
                ? "bg-amber-50 text-amber-600"
                : "bg-slate-100 text-slate-400"
            }`}
          >
            <Clock className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">รอดำเนินการ</p>
            <p
              className={`text-2xl font-bold tabular-nums ${
                activeCount > 0 ? "text-amber-600" : "text-slate-900"
              }`}
            >
              {activeCount.toLocaleString()}{" "}
              <span className="text-xs font-normal text-slate-400">คิว</span>
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() =>
            setStatusFilter((prev) =>
              prev === "COMPLETED" ? "ALL" : "COMPLETED"
            )
          }
          className={`flex cursor-pointer items-center gap-4 rounded-2xl border p-5 text-left shadow-sm transition ${
            statusFilter === "COMPLETED"
              ? "border-emerald-400 bg-emerald-50/40 ring-2 ring-emerald-200"
              : "border-slate-200/80 bg-white hover:border-slate-300"
          }`}
          title="คลิกเพื่อกรองคิวที่เสร็จสิ้นแล้ว"
        >
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
            <CalendarCheck className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">เสร็จสิ้นแล้ว</p>
            <p className="text-2xl font-bold tabular-nums text-emerald-700">
              {completedCount.toLocaleString()}{" "}
              <span className="text-xs font-normal text-slate-400">คิว</span>
            </p>
          </div>
        </button>
      </div>

      {error && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Search + Actions + Status & Date Filter Pills */}
      <div className="space-y-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="ค้นหาชื่อสัตว์เลี้ยง, เจ้าของ, เบอร์โทร หรือเหตุผลการนัด..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm text-slate-800 transition focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-500/10"
            />
          </div>
          <div className="flex items-center gap-2">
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
              type="button"
              onClick={loadData}
              className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50"
            >
              <RefreshCw className="h-4 w-4 text-slate-500" />
              รีเฟรช
            </button>
            <button
              type="button"
              onClick={() => setShowModal(true)}
              className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-blue-600/20 transition hover:bg-blue-700"
            >
              <Plus className="h-4 w-4" />
              เพิ่มนัดหมาย
            </button>
          </div>
        </div>

        <div className="flex flex-col gap-3 border-t border-slate-100 pt-3 lg:flex-row lg:items-center lg:justify-between">
          {/* Status Pills */}
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              ["ALL", "PENDING", "CONFIRMED", "COMPLETED", "CANCELLED"] as const
            ).map((st) => {
              const active = statusFilter === st;
              const label =
                st === "ALL"
                  ? `ทั้งหมด (${appointments.length})`
                  : STATUS_META[st].label;
              return (
                <button
                  key={st}
                  type="button"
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
                <th className="px-5 py-3.5">วัน / เวลา</th>
                <th className="px-5 py-3.5">สัตว์เลี้ยง / เจ้าของ</th>
                <th className="px-5 py-3.5">เหตุผลการนัด</th>
                <th className="px-5 py-3.5 text-center">สถานะ</th>
                <th className="px-5 py-3.5 text-right">จัดการ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-14 text-center">
                    <div className="mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-400">
                      <CalendarDays className="h-5 w-5" />
                    </div>
                    <p className="text-sm font-medium text-slate-600">
                      ไม่พบรายการนัดหมายในช่วงที่เลือก
                    </p>
                    <p className="mt-0.5 text-xs text-slate-400">
                      ลองล้างตัวกรองหรือกดปุ่ม &quot;+ เพิ่มนัดหมาย&quot;
                      เพื่อลงคิวใหม่
                    </p>
                  </td>
                </tr>
              ) : (
                filtered.map((appt) => {
                  const meta = STATUS_META[appt.status] ?? STATUS_META.PENDING;
                  const StatusIcon = meta.Icon;
                  const dt = new Date(appt.scheduledAt);
                  const species = appt.pet?.species || "";

                  return (
                    <tr
                      key={appt.id}
                      className="transition hover:bg-slate-50/80"
                    >
                      <td className="px-5 py-3.5 whitespace-nowrap">
                        <div className="font-semibold tabular-nums text-slate-900">
                          {dt.toLocaleDateString("th-TH", {
                            dateStyle: "medium",
                          })}
                        </div>
                        <div className="mt-0.5 inline-flex items-center gap-1 text-xs tabular-nums text-slate-500">
                          <Clock className="h-3 w-3" />
                          {dt.toLocaleTimeString("th-TH", {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}{" "}
                          น.
                        </div>
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-slate-900">
                            {appt.pet?.name ?? "—"}
                          </span>
                          {species && (
                            <span
                              className={`rounded-md px-1.5 py-0.5 text-[10px] font-semibold ${getSpeciesBadge(
                                species
                              )}`}
                            >
                              {species}
                            </span>
                          )}
                        </div>
                        {appt.pet?.owner && (
                          <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-slate-400">
                            <span>
                              {appt.pet.owner.firstName}{" "}
                              {appt.pet.owner.lastName}
                            </span>
                            <span className="inline-flex items-center gap-1 tabular-nums">
                              <Phone className="h-3 w-3" />
                              {appt.pet.owner.phone}
                            </span>
                          </div>
                        )}
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="font-medium text-slate-800">
                          {appt.reason}
                        </div>
                        {appt.vet?.fullName && (
                          <div className="mt-0.5 inline-flex items-center gap-1 text-xs text-slate-400">
                            <UserCheck className="h-3 w-3" />
                            {appt.vet.fullName}
                          </div>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-center">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${meta.badgeClass}`}
                        >
                          <StatusIcon className="h-3 w-3" />
                          {meta.label}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        {appt.status === "PENDING" ||
                        appt.status === "CONFIRMED" ? (
                          <div className="inline-flex items-center gap-1.5">
                            {appt.status === "PENDING" && (
                              <button
                                type="button"
                                onClick={() =>
                                  handleUpdateStatus(appt.id, "CONFIRMED")
                                }
                                className="cursor-pointer rounded-lg bg-blue-600 px-2.5 py-1.5 text-xs font-semibold text-white transition hover:bg-blue-700"
                              >
                                ยืนยัน
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() =>
                                handleUpdateStatus(appt.id, "COMPLETED")
                              }
                              className="cursor-pointer rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-700"
                            >
                              เสร็จสิ้น
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                handleUpdateStatus(appt.id, "CANCELLED")
                              }
                              className="cursor-pointer rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                            >
                              ยกเลิก
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => openNewAppointmentForPet(appt.petId)}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-50"
                            title="จองคิวนัดใหม่ให้สัตว์เลี้ยงตัวนี้"
                          >
                            <Plus className="h-3.5 w-3.5" />
                            นัดใหม่
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal เพิ่มนัดหมายใหม่ */}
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
                  <CalendarDays className="h-4.5 w-4.5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    เพิ่มนัดหมายใหม่
                  </h3>
                  <p className="text-xs text-slate-500">
                    เลือกสัตว์เลี้ยง วันเวลา และระบุเหตุผลการนัด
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

            <form onSubmit={handleCreate} className="space-y-4 p-6">
              <div>
                <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                  <PawPrint className="h-3.5 w-3.5 text-slate-400" />
                  สัตว์เลี้ยง <span className="text-red-500">*</span>
                </label>
                <select
                  value={form.petId}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      petId: e.target.value ? Number(e.target.value) : "",
                    })
                  }
                  required
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-500/10"
                >
                  <option value="">-- เลือกสัตว์เลี้ยง --</option>
                  {pets.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.species}) — {p.ownerName} ({p.ownerPhone})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    วันที่นัดหมาย <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="date"
                    value={form.date}
                    onChange={(e) => setForm({ ...form, date: e.target.value })}
                    required
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-500/10"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    เวลานัดหมาย <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="time"
                    value={form.time}
                    onChange={(e) => setForm({ ...form, time: e.target.value })}
                    required
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-500/10"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  เหตุผลการนัด / บริการ & หมายเหตุ{" "}
                  <span className="text-red-500">*</span>
                </label>
                <textarea
                  rows={3}
                  placeholder="เช่น ฉีดวัคซีนรวม, ติดตามอาการ, เจาะเลือด (งดน้ำงดอาหาร)..."
                  value={form.reason}
                  onChange={(e) => setForm({ ...form, reason: e.target.value })}
                  required
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-500/10"
                />
              </div>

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
                  บันทึกนัดหมาย
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}