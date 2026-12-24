import { useEffect, useState } from "react";
import {
  LayoutDashboard,
  Users,
  Stethoscope,
  Receipt,
  Pill,
  CalendarDays,
  ShieldCheck,
  LogOut,
  PawPrint,
  Loader2,
  Menu,
  X,
  type LucideIcon,
} from "lucide-react";
import { api, getToken, setToken } from "./lib/api";
import LandingPage from "./pages/LandingPage";
import LoginPage from "./pages/LoginPage";
import DashboardPage from "./pages/DashboardPage";
import OwnersPage from "./pages/OwnersPage";
import TreatmentPage from "./pages/TreatmentPage";
import MedicinesPage from "./pages/MedicinesPage";
import InvoicesPage from "./pages/InvoicesPage";
import AppointmentsPage from "./pages/AppointmentsPage";
import PublicRegisterPage from "./pages/PublicRegisterPage";
import SessionsPage from "./pages/SessionsPage";

type Tab =
  | "dashboard"
  | "owners"
  | "treatments"
  | "invoices"
  | "medicines"
  | "appointments"
  | "sessions";

interface AuthUser {
  id: string | number;
  fullName?: string;
  role?: string;
}

const NAV_ITEMS: { id: Tab; label: string; subtitle: string; icon: LucideIcon }[] = [
  {
    id: "dashboard",
    label: "ภาพรวมคลินิก",
    subtitle: "สรุปยอดรายรับ สัตว์เลี้ยง ใบเสร็จล่าสุด และยาใกล้หมด",
    icon: LayoutDashboard,
  },
  {
    id: "owners",
    label: "เจ้าของและสัตว์เลี้ยง",
    subtitle: "จัดการประวัติเจ้าของและข้อมูลสัตว์เลี้ยงทั้งหมด",
    icon: Users,
  },
  {
    id: "treatments",
    label: "บันทึกการรักษา & จ่ายยา",
    subtitle: "บันทึกอาการ วินิจฉัย ตัดสต็อกยา และออกใบเสร็จ",
    icon: Stethoscope,
  },
  {
    id: "invoices",
    label: "ใบเสร็จ & การชำระเงิน",
    subtitle: "ตรวจสอบรายการใบเสร็จและสถานะการชำระเงิน",
    icon: Receipt,
  },
  {
    id: "medicines",
    label: "คลังยา & ค่าบริการ",
    subtitle: "จัดการสต็อกยา ราคายา และรายการค่าบริการคลินิก",
    icon: Pill,
  },
  {
    id: "appointments",
    label: "ตารางนัดหมาย",
    subtitle: "จัดการคิวนัดหมายและติดตามอาการสัตว์เลี้ยง",
    icon: CalendarDays,
  },
  {
    id: "sessions",
    label: "เซสชันการเข้าสู่ระบบ",
    subtitle: "ตรวจสอบและจัดการอุปกรณ์ที่กำลังล็อกอินอยู่ในระบบ",
    icon: ShieldCheck,
  },
];

function getNameInitial(fullName: string): string {
  const cleaned = fullName
    .replace(/^(น\.สพ\.|สพ\.ญ\.|นพ\.|พญ\.|คุณ)\s*/i, "")
    .trim();
  return (cleaned || fullName).charAt(0).toUpperCase();
}

export default function App() {
  const [currentPath, setCurrentPath] = useState(window.location.pathname);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [checking, setChecking] = useState(true);
  const [activeTab, setActiveTab] = useState<Tab>("dashboard");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [preselectedPetId, setPreselectedPetId] = useState<number | null>(null);

  const navigate = (path: string) => {
    window.history.pushState({}, "", path);
    setCurrentPath(path.split("?")[0]);
  };

  useEffect(() => {
    const onPopState = () => setCurrentPath(window.location.pathname);
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  useEffect(() => {
    const token = getToken();
    if (!token) {
      setChecking(false);
      return;
    }

    api
      .me()
      .then((res) => setUser(res.user))
      .catch(() => {
        setToken(null);
        setUser(null);
      })
      .finally(() => setChecking(false));
  }, []);

  const handleLogout = async () => {
    try {
      await api.logout();
    } catch {
      // ignore logout error when token is already invalid/expired
    } finally {
      setToken(null);
      setUser(null);
      setMobileMenuOpen(false);
      navigate("/");
    }
  };

  const handleSelectTab = (tab: Tab) => {
    setActiveTab(tab);
    setMobileMenuOpen(false);
  };

  // หน้า Public สำหรับลูกค้า (ลงทะเบียน / เพิ่มสัตว์เลี้ยง / จองคิว)
  if (currentPath === "/register") {
    return <PublicRegisterPage />;
  }

  // หน้าแรก Landing Page แนะนำโรงพยาบาล (ถ้ายังไม่ได้เข้าสู่ระบบพนักงาน)
  if (currentPath === "/" && !user) {
    return <LandingPage onNavigate={navigate} />;
  }

  if (checking) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-slate-50 text-slate-500">
        <Loader2 className="h-7 w-7 animate-spin text-blue-600" />
        <span className="text-sm font-medium">กำลังตรวจสอบสิทธิ์การเข้าใช้งาน...</span>
      </div>
    );
  }

  if (!user) {
    return (
      <LoginPage
        onLoginSuccess={(u) => {
          setUser(u);
          setActiveTab("dashboard");
          navigate("/dashboard");
        }}
      />
    );
  }

  const currentNav = NAV_ITEMS.find((item) => item.id === activeTab) ?? NAV_ITEMS[0];
  const displayName = user.fullName?.trim() || "ผู้ใช้งานระบบ";
  const userInitial = getNameInitial(displayName);
  const displayRole = user.role || "Staff";

  const sidebarContent = (
    <aside className="flex h-full w-[264px] shrink-0 flex-col border-r border-slate-800/80 bg-slate-950 p-4 text-slate-200">
      {/* โลโก้ */}
      <div className="mb-6 flex items-center justify-between border-b border-slate-800/80 px-2 pt-1 pb-5">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-sky-400 to-blue-600 text-white shadow-lg shadow-blue-500/25">
            <PawPrint className="h-5 w-5" strokeWidth={2.2} />
          </div>
          <div className="min-w-0">
            <h2 className="truncate text-base font-bold leading-tight tracking-tight text-white">
              DogTorCat
            </h2>
            <p className="truncate text-[11px] font-medium text-slate-400">
              Veterinary Clinic System
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          aria-label="ปิดเมนู"
          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-900 hover:text-white lg:hidden"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* เมนูหลัก */}
      <div className="mb-2 px-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
        เมนูหลัก
      </div>
      <nav className="flex flex-1 flex-col gap-1 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelectTab(item.id)}
              className={`group relative flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-sm font-medium transition-all duration-150 ${
                isActive
                  ? "bg-blue-600/15 text-white ring-1 ring-inset ring-blue-500/30"
                  : "text-slate-400 hover:bg-slate-900 hover:text-slate-100"
              }`}
            >
              {isActive && (
                <span className="absolute left-0 top-1/2 h-5 w-1 -translate-y-1/2 rounded-r-full bg-sky-400" />
              )}
              <Icon
                className={`h-[18px] w-[18px] shrink-0 transition-colors ${
                  isActive ? "text-sky-400" : "text-slate-500 group-hover:text-slate-300"
                }`}
                strokeWidth={2}
              />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* โปรไฟล์ผู้ใช้ & ออกจากระบบ */}
      <div className="mt-4 space-y-2.5 border-t border-slate-800/80 pt-4">
        <div className="flex items-center gap-3 rounded-xl bg-slate-900/90 p-2.5 ring-1 ring-slate-800">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-slate-700 to-slate-800 text-sm font-bold text-sky-400">
            {userInitial}
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-semibold text-white">{displayName}</div>
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-sky-400">
              <span className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-400" />
              <span className="truncate">{displayRole}</span>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-800 bg-slate-900/50 py-2 text-xs font-semibold text-slate-400 transition hover:border-red-500/40 hover:bg-red-500/10 hover:text-red-400"
        >
          <LogOut className="h-3.5 w-3.5" />
          ออกจากระบบ
        </button>
      </div>
    </aside>
  );

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-800">
      {/* Sidebar บน Desktop */}
      <div className="sticky top-0 hidden h-screen lg:block">{sidebarContent}</div>

      {/* Sidebar Drawer บน Mobile / Tablet */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative z-10 h-full">{sidebarContent}</div>
        </div>
      )}

      {/* พื้นที่เนื้อหาหลัก */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-slate-200/80 bg-white/80 px-4 py-4 backdrop-blur-md sm:px-6 md:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="เปิดเมนู"
              className="rounded-xl border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <h1 className="truncate text-lg font-bold text-slate-900">{currentNav.label}</h1>
              <p className="truncate text-xs text-slate-500">{currentNav.subtitle}</p>
            </div>
          </div>

          <div className="hidden items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700 ring-1 ring-inset ring-emerald-200/80 sm:flex">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
            ระบบพร้อมใช้งาน
          </div>
        </header>

        {/* เนื้อหาหน้าปัจจุบัน */}
        <main className="flex-1 p-4 sm:p-6 md:p-8">
          <div className="mx-auto max-w-6xl">
            {activeTab === "dashboard" && (
              <DashboardPage
                userName={displayName}
                onNavigate={(tab) => handleSelectTab(tab)}
              />
            )}
            {activeTab === "owners" && (
              <OwnersPage
                onQuickTreat={(petId: number) => {
                  setPreselectedPetId(petId);
                  handleSelectTab("treatments");
                }}
                onQuickAppoint={(petId: number) => {
                  setPreselectedPetId(petId);
                  handleSelectTab("appointments");
                }}
              />
            )}
            {activeTab === "treatments" && (
              <TreatmentPage
                vetId={Number(user.id)}
                initialPetId={preselectedPetId}
                onConsumeInitialPet={() => setPreselectedPetId(null)}
              />
            )}
            {activeTab === "invoices" && <InvoicesPage />}
            {activeTab === "medicines" && <MedicinesPage />}
            {activeTab === "appointments" && (
              <AppointmentsPage
                initialPetId={preselectedPetId}
                onConsumeInitialPet={() => setPreselectedPetId(null)}
              />
            )}
            {activeTab === "sessions" && <SessionsPage />}
          </div>
        </main>
      </div>
    </div>
  );
}