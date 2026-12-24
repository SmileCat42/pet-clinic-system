import { useEffect, useState } from "react";
import {
  ShieldCheck,
  Monitor,
  Smartphone,
  Trash2,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  Clock,
  Globe,
} from "lucide-react";
import { getToken, setToken } from "../lib/api";

const API_BASE =
  (import.meta as any).env?.VITE_API_URL || "http://localhost:5000/api";

type SessionUser = {
  id: number;
  fullName: string;
  username: string;
  role: string;
};

type SessionItem = {
  id: number;
  user: SessionUser;
  userAgent: string | null;
  ipAddress: string | null;
  createdAt: string;
  expiresAt: string;
  isCurrent: boolean;
};

function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString("th-TH", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

function formatIp(ip: string | null) {
  if (!ip) return "-";
  if (ip === "::1" || ip === "127.0.0.1" || ip === "::ffff:127.0.0.1") {
    return "localhost (เครื่องนี้)";
  }
  return ip.replace(/^::ffff:/, "");
}

function parseDevice(ua: string | null) {
  if (!ua) return { label: "ไม่ระบุอุปกรณ์", isMobile: false };

  const isMobile = /mobile|android|iphone|ipad/i.test(ua);

  let browser = "Browser";
  if (ua.includes("Electron") && ua.includes("Code")) browser = "VS Code (Desktop)";
  else if (ua.includes("Electron")) browser = "Desktop App";
  else if (ua.includes("Edg/")) browser = "Microsoft Edge";
  else if (ua.includes("Chrome/")) browser = "Google Chrome";
  else if (ua.includes("Firefox/")) browser = "Firefox";
  else if (ua.includes("Safari/")) browser = "Safari";

  let os = "";
  if (ua.includes("Windows NT")) os = "Windows";
  else if (ua.includes("Mac OS X")) os = "macOS";
  else if (ua.includes("Android")) os = "Android";
  else if (ua.includes("iPhone") || ua.includes("iPad")) os = "iOS";
  else if (ua.includes("Linux")) os = "Linux";

  return {
    label: os ? `${browser} บน ${os}` : browser,
    isMobile,
  };
}

export default function SessionsPage() {
  const [sessions, setSessions] = useState<SessionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const fetchSessions = async () => {
    setLoading(true);
    setError("");
    try {
      const token = getToken() || "";
      const res = await fetch(`${API_BASE}/auth/sessions`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "ไม่สามารถดึงข้อมูล Session ได้");
      setSessions(Array.isArray(data) ? data : []);
    } catch (err: any) {
      setError(err.message || "เกิดข้อผิดพลาดในการโหลดข้อมูล");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSessions();
  }, []);

  const handleRevoke = async (session: SessionItem) => {
    const confirmText = session.isCurrent
      ? "นี่คือเครื่องที่คุณกำลังใช้งานอยู่ หากลบออกจะต้องเข้าสู่ระบบใหม่ ยืนยันหรือไม่?"
      : `ต้องการยกเลิก Session ของ "${session.user.fullName}" หรือไม่?`;

    if (!window.confirm(confirmText)) return;

    setDeletingId(session.id);
    setError("");
    setSuccessMsg("");
    try {
      const token = getToken() || "";
      const res = await fetch(`${API_BASE}/auth/sessions/${session.id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "ไม่สามารถยกเลิก Session ได้");

      setSessions((prev) => prev.filter((s) => s.id !== session.id));
      setSuccessMsg("ยกเลิก Session เรียบร้อยแล้ว");

      if (session.isCurrent) {
        setToken("");
        window.location.href = "/login";
      }
    } catch (err: any) {
      setError(err.message || "ไม่สามารถยกเลิก Session ได้");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header Card */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white px-6 py-4 shadow-xs">
        <div className="flex items-center gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 ring-1 ring-blue-100">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">
              รายการเข้าสู่ระบบที่กำลังใช้งาน ({sessions.length})
            </h2>
            <p className="text-xs text-slate-500">
              ตรวจสอบอุปกรณ์และ Session ที่ยังไม่หมดอายุในระบบ
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={fetchSessions}
          disabled={loading}
          className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-60 cursor-pointer"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          รีเฟรช
        </button>
      </div>

      {/* Alerts */}
      {error && (
        <div className="flex items-center gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}
      {successMsg && (
        <div className="flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Session List */}
      {loading ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-400">
          กำลังโหลดรายการ Session...
        </div>
      ) : sessions.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-400">
          ไม่พบรายการ Session ที่กำลังใช้งานอยู่
        </div>
      ) : (
        <div className="space-y-3">
          {sessions.map((s) => {
            const device = parseDevice(s.userAgent);
            return (
              <div
                key={s.id}
                className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white px-6 py-4 shadow-xs transition hover:border-slate-300 sm:flex-row sm:items-center sm:justify-between"
              >
                {/* ฝั่งซ้าย: ไอคอน + รายละเอียด */}
                <div className="flex min-w-0 flex-1 items-start gap-4">
                  <div
                    className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                      s.isCurrent
                        ? "bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200"
                        : "bg-slate-100 text-slate-500"
                    }`}
                  >
                    {device.isMobile ? (
                      <Smartphone className="h-5 w-5" />
                    ) : (
                      <Monitor className="h-5 w-5" />
                    )}
                  </div>

                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-slate-900">
                        {s.user.fullName}
                      </span>
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
                        @{s.user.username} • {s.user.role}
                      </span>
                      {s.isCurrent && (
                        <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200/80">
                          เครื่องนี้
                        </span>
                      )}
                    </div>

                    <div
                      className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500"
                      title={s.userAgent || undefined}
                    >
                      <span className="inline-flex items-center gap-1">
                        <Globe className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                        IP: {formatIp(s.ipAddress)}
                      </span>
                      <span className="text-slate-300">•</span>
                      <span className="truncate font-medium text-slate-600">
                        {device.label}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5 shrink-0" />
                        เข้าสู่ระบบ: {formatDateTime(s.createdAt)}
                      </span>
                      <span>หมดอายุ: {formatDateTime(s.expiresAt)}</span>
                    </div>
                  </div>
                </div>

                {/* ฝั่งขวา: ปุ่ม (ชิดขวาเสมอ ไม่ตกบรรทัด) */}
                <button
                  type="button"
                  disabled={deletingId === s.id}
                  onClick={() => handleRevoke(s)}
                  className={`inline-flex shrink-0 items-center justify-center gap-1.5 self-start rounded-xl px-4 py-2 text-xs font-semibold transition disabled:opacity-50 sm:self-center cursor-pointer ${
                    s.isCurrent
                      ? "border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                      : "border border-red-200 bg-red-50 text-red-600 hover:bg-red-100"
                  }`}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  {deletingId === s.id
                    ? "กำลังดำเนินการ..."
                    : s.isCurrent
                    ? "ออกจากระบบ"
                    : "ยกเลิก Session"}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}