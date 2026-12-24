import React, { useEffect, useMemo, useState } from "react";
import {
  Calendar,
  Clock,
  Plus,
  CheckCircle2,
  User,
  PawPrint,
  AlertCircle,
  X,
  Lock,
  LogIn,
  LogOut,
  UserPlus,
  Eye,
  EyeOff,
  ArrowLeft,
  Phone,
} from "lucide-react";

const API_BASE =
  (import.meta as any).env?.VITE_API_URL || "http://localhost:5000/api";

const THAI_MONTHS = [
  "มกราคม", "กุมภาพันธ์", "มีนาคม", "เมษายน", "พฤษภาคม", "มิถุนายน",
  "กรกฎาคม", "สิงหาคม", "กันยายน", "ตุลาคม", "พฤศจิกายน", "ธันวาคม",
];

// Component เลือกวันเกิดแบบ วัน / เดือน / ปี พ.ศ.
function ThaiBirthDateSelect({
  value,
  onChange,
}: {
  value: string;
  onChange: (isoDate: string) => void;
}) {
  const currentYear = new Date().getFullYear();
  const years = useMemo(
    () => Array.from({ length: 30 }, (_, i) => currentYear - i),
    [currentYear]
  );

  const [y, m, d] = value ? value.split("-") : ["", "", ""];

  const daysInMonth = useMemo(() => {
    if (!m || !y) return 31;
    return new Date(Number(y), Number(m), 0).getDate();
  }, [y, m]);

  const update = (newY: string, newM: string, newD: string) => {
    if (newY && newM && newD) {
      const safeDay = Math.min(
        Number(newD),
        new Date(Number(newY), Number(newM), 0).getDate()
      );
      onChange(
        `${newY}-${newM.padStart(2, "0")}-${String(safeDay).padStart(2, "0")}`
      );
    } else {
      onChange(`${newY || ""}-${newM || ""}-${newD || ""}`.replace(/^--$/, ""));
    }
  };

  return (
    <div className="grid grid-cols-3 gap-2">
      <select
        value={d ? String(Number(d)) : ""}
        onChange={(e) => update(y, m, e.target.value)}
        className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2.5 text-sm text-slate-800 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
      >
        <option value="">วัน</option>
        {Array.from({ length: daysInMonth }, (_, i) => i + 1).map((day) => (
          <option key={day} value={String(day)}>
            {day}
          </option>
        ))}
      </select>

      <select
        value={m ? String(Number(m)) : ""}
        onChange={(e) => update(y, e.target.value, d)}
        className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2.5 text-sm text-slate-800 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
      >
        <option value="">เดือน</option>
        {THAI_MONTHS.map((name, idx) => (
          <option key={name} value={String(idx + 1)}>
            {name}
          </option>
        ))}
      </select>

      <select
        value={y || ""}
        onChange={(e) => update(e.target.value, m, d)}
        className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2.5 text-sm text-slate-800 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
      >
        <option value="">ปี พ.ศ.</option>
        {years.map((yr) => (
          <option key={yr} value={String(yr)}>
            {yr + 543}
          </option>
        ))}
      </select>
    </div>
  );
}

type Pet = {
  id: number;
  name: string;
  species: string;
  breed?: string | null;
};

type Owner = {
  id: number;
  firstName: string;
  lastName: string;
  phone: string;
  pets: Pet[];
};

type Slot = {
  time: string;
  available: boolean;
};

function getTodayStr() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export default function PublicRegisterPage() {
  const params = new URLSearchParams(window.location.search);
  const initialCode = params.get("code") || "DOG2026";

  const [step, setStep] = useState<"auth" | "portal">("auth");
  const [authTab, setAuthTab] = useState<"register" | "login">("register");
  const [owner, setOwner] = useState<Owner | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  // แสดง/ซ่อนรหัสผ่าน
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [showRegConfirm, setShowRegConfirm] = useState(false);

  // ฟอร์มลงทะเบียน (เฉพาะข้อมูลเจ้าของ + รหัสผ่าน)
  const [registerForm, setRegisterForm] = useState({
    registerCode: initialCode,
    firstName: "",
    lastName: "",
    phone: "",
    email: "",
    address: "",
    password: "",
    confirmPassword: "",
  });

  // ฟอร์มเข้าสู่ระบบสมาชิก
  const [loginForm, setLoginForm] = useState({
    phone: "",
    password: "",
  });

  // ฟอร์มลืมรหัสผ่าน (OTP SMS)
  const [showForgot, setShowForgot] = useState(false);
  const [forgotStep, setForgotStep] = useState<"phone" | "otp">("phone");
  const [forgotPhone, setForgotPhone] = useState("");
  const [forgotOtp, setForgotOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  // ฟอร์มเพิ่มสัตว์เลี้ยง
  const [showAddPet, setShowAddPet] = useState(false);
  const [newPet, setNewPet] = useState({
    name: "",
    species: "สุนัข",
    breed: "",
    gender: "UNKNOWN",
    birthDate: "",
    color: "",
    allergyNote: "",
  });

  // ฟอร์มจองคิว
  const [selectedPetId, setSelectedPetId] = useState<number | "">("");
  const [selectedDate, setSelectedDate] = useState(getTodayStr());
  const [slots, setSlots] = useState<Slot[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [selectedTime, setSelectedTime] = useState("");
  const [reason, setReason] = useState("");

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const isSlotInPast = (dateStr: string, timeStr: string) => {
    if (dateStr !== getTodayStr()) return false;
    const [h, m] = timeStr.split(":").map(Number);
    const now = new Date();
    return h < now.getHours() || (h === now.getHours() && m <= now.getMinutes());
  };

  const loadSlots = async (dateStr: string) => {
    setLoadingSlots(true);
    setSelectedTime("");
    try {
      const res = await fetch(`${API_BASE}/public/slots?date=${dateStr}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "ไม่สามารถโหลดคิวว่างได้");
      setSlots(data.slots || []);
    } catch (err: any) {
      setError(err.message);
      setSlots([]);
    } finally {
      setLoadingSlots(false);
    }
  };

  useEffect(() => {
    if (step === "portal" && selectedDate) {
      loadSlots(selectedDate);
    }
  }, [step, selectedDate]);

  const enterPortal = (loggedInOwner: Owner, message: string) => {
    const pets = loggedInOwner.pets || [];
    setOwner({ ...loggedInOwner, pets });
    if (pets.length > 0) {
      setSelectedPetId(pets[0].id);
      setShowAddPet(false);
    } else {
      setSelectedPetId("");
      setShowAddPet(true);
    }
    setStep("portal");
    setSuccessMsg(message);
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccessMsg("");

    if (registerForm.password.length < 6) {
      setError("รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร");
      return;
    }
    if (registerForm.password !== registerForm.confirmPassword) {
      setError("รหัสผ่านและยืนยันรหัสผ่านไม่ตรงกัน");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/public/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          registerCode: registerForm.registerCode,
          firstName: registerForm.firstName,
          lastName: registerForm.lastName,
          phone: registerForm.phone,
          email: registerForm.email,
          address: registerForm.address,
          password: registerForm.password,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "ลงทะเบียนไม่สำเร็จ");

      enterPortal(
        data.owner,
        "ลงทะเบียนสำเร็จ! กรุณาเพิ่มข้อมูลสัตว์เลี้ยงของคุณเพื่อจองคิวตรวจครับ"
      );
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccessMsg("");
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/public/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(loginForm),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "เข้าสู่ระบบไม่สำเร็จ");

      enterPortal(
        data.owner,
        `ยินดีต้อนรับกลับมาครับคุณ ${data.owner.firstName}`
      );
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleRequestOtp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setError("");
    setSuccessMsg("");
    if (!forgotPhone.trim()) {
      setError("กรุณากรอกเบอร์โทรศัพท์");
      return;
    }
    if (cooldown > 0) return;

    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/public/forgot-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: forgotPhone.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "ไม่สามารถส่งรหัส OTP ได้");

      setForgotStep("otp");
      setCooldown(60);
      setSuccessMsg(data.message || "ส่งรหัส OTP เรียบร้อยแล้ว");
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccessMsg("");

    if (newPassword.length < 6) {
      setError("รหัสผ่านใหม่ต้องมีอย่างน้อย 6 ตัวอักษร");
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setError("รหัสผ่านใหม่และยืนยันรหัสผ่านไม่ตรงกัน");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/public/reset-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone: forgotPhone.trim(),
          otp: forgotOtp.trim(),
          newPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "เปลี่ยนรหัสผ่านไม่สำเร็จ");

      setLoginForm({ phone: forgotPhone.trim(), password: "" });
      setShowForgot(false);
      setForgotStep("phone");
      setForgotOtp("");
      setNewPassword("");
      setConfirmNewPassword("");
      setCooldown(0);
      setAuthTab("login");
      setSuccessMsg(data.message || "เปลี่ยนรหัสผ่านสำเร็จ! เข้าสู่ระบบได้เลยครับ");
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleLogoutOwner = () => {
    setOwner(null);
    setStep("auth");
    setError("");
    setSuccessMsg("");
    setSelectedPetId("");
    setSelectedTime("");
    setReason("");
  };

  const handleAddPet = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!owner) return;
    setError("");
    setSuccessMsg("");
    setLoading(true);
    try {
      const cleanBirthDate = /^\d{4}-\d{2}-\d{2}$/.test(newPet.birthDate)
        ? newPet.birthDate
        : undefined;

      const res = await fetch(`${API_BASE}/public/pets`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ownerId: owner.id,
          name: newPet.name,
          species: newPet.species,
          breed: newPet.breed,
          gender: newPet.gender,
          birthDate: cleanBirthDate,
          color: newPet.color,
          allergyNote: newPet.allergyNote,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "เพิ่มสัตว์เลี้ยงไม่สำเร็จ");

      const createdPet: Pet = data.pet || data;
      const updatedPets = [...owner.pets, createdPet];
      setOwner({ ...owner, pets: updatedPets });
      setSelectedPetId(createdPet.id);
      setNewPet({
        name: "",
        species: "สุนัข",
        breed: "",
        gender: "UNKNOWN",
        birthDate: "",
        color: "",
        allergyNote: "",
      });
      setShowAddPet(false);
      setSuccessMsg(`เพิ่มข้อมูล "${createdPet.name}" เรียบร้อยแล้ว`);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleBookAppointment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!owner || !selectedPetId || !selectedTime) {
      setError("กรุณาเลือกสัตว์เลี้ยง วันที่ และเวลาที่ต้องการจอง");
      return;
    }
    setError("");
    setSuccessMsg("");
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/public/appointments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ownerId: owner.id,
          petId: Number(selectedPetId),
          date: selectedDate,
          time: selectedTime,
          reason,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "จองคิวไม่สำเร็จ");

      setSuccessMsg(
        `จองคิวสำเร็จ! วันที่ ${selectedDate} เวลา ${selectedTime} น.`
      );
      setReason("");
      loadSlots(selectedDate);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/40 to-slate-100 px-4 py-8">
      <div className="mx-auto max-w-2xl space-y-5">
        {/* Back to Home */}
        <div>
          <a
            href="/"
            className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-medium text-slate-500 transition hover:bg-white/70 hover:text-slate-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            กลับหน้าหลัก
          </a>
        </div>

        {/* Header */}
        <div className="flex items-center justify-between gap-4 rounded-2xl bg-gradient-to-r from-slate-900 via-slate-900 to-blue-950 px-6 py-5 text-white shadow-xl shadow-slate-900/10 ring-1 ring-white/10">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-sky-400 to-blue-600 shadow-lg shadow-blue-500/30">
              <PawPrint className="h-6 w-6 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight">
                DogTorCat Veterinary Clinic
              </h1>
              <p className="text-xs text-slate-300">
                ระบบสมาชิกเจ้าของสัตว์เลี้ยง &amp; จองคิวตรวจออนไลน์
              </p>
            </div>
          </div>

          {step === "portal" && (
            <button
              type="button"
              onClick={handleLogoutOwner}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800/80 px-3 py-2 text-xs font-medium text-slate-200 transition hover:bg-slate-700"
            >
              <LogOut className="h-3.5 w-3.5" />
              ออกจากระบบ
            </button>
          )}
        </div>

        {/* Alerts */}
        {error && (
          <div className="flex items-center gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 shadow-xs">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}
        {successMsg && (
          <div className="flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700 shadow-xs">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* Step 1: Register / Login Tabs */}
        {step === "auth" && (
          <div className="space-y-4 rounded-2xl border border-slate-200/80 bg-white/95 p-6 shadow-xl shadow-slate-200/50 backdrop-blur-xs">
            {/* ซ่อนแท็บชั่วคราวเมื่ออยู่ในโหมดลืมรหัสผ่าน */}
            {!showForgot && (
              <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1">
                <button
                  type="button"
                  onClick={() => {
                    setAuthTab("register");
                    setShowForgot(false);
                    setForgotStep("phone");
                    setError("");
                  }}
                  className={`flex items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-semibold transition ${
                    authTab === "register"
                      ? "bg-white text-blue-600 shadow-sm"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  <UserPlus className="h-4 w-4" />
                  ลงทะเบียนใหม่
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthTab("login");
                    setError("");
                  }}
                  className={`flex items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-semibold transition ${
                    authTab === "login"
                      ? "bg-white text-blue-600 shadow-sm"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  <LogIn className="h-4 w-4" />
                  เข้าสู่ระบบ
                </button>
              </div>
            )}

            {authTab === "register" && !showForgot ? (
              <form onSubmit={handleRegister} className="space-y-5 pt-2">
                <div className="space-y-4">
                  <div className="flex items-center gap-2 border-b border-slate-100 pb-2 text-sm font-semibold text-slate-800">
                    <User className="h-4 w-4 text-blue-600" />
                    <span>ข้อมูลเจ้าของสัตว์เลี้ยง</span>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <input
                      required
                      placeholder="ชื่อ *"
                      value={registerForm.firstName}
                      onChange={(e) =>
                        setRegisterForm({
                          ...registerForm,
                          firstName: e.target.value,
                        })
                      }
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm transition focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
                    />
                    <input
                      required
                      placeholder="นามสกุล *"
                      value={registerForm.lastName}
                      onChange={(e) =>
                        setRegisterForm({
                          ...registerForm,
                          lastName: e.target.value,
                        })
                      }
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm transition focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
                    />
                    <input
                      required
                      placeholder="เบอร์โทรศัพท์ (ใช้สำหรับเข้าสู่ระบบ) *"
                      value={registerForm.phone}
                      onChange={(e) =>
                        setRegisterForm({
                          ...registerForm,
                          phone: e.target.value,
                        })
                      }
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm transition focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
                    />
                    <input
                      type="email"
                      placeholder="อีเมล (ถ้ามี)"
                      value={registerForm.email}
                      onChange={(e) =>
                        setRegisterForm({
                          ...registerForm,
                          email: e.target.value,
                        })
                      }
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm transition focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
                    />
                  </div>

                  <textarea
                    rows={2}
                    placeholder="ที่อยู่"
                    value={registerForm.address}
                    onChange={(e) =>
                      setRegisterForm({
                        ...registerForm,
                        address: e.target.value,
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm transition focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
                  />
                </div>

                {/* ตั้งรหัสผ่าน */}
                <div className="space-y-4">
                  <div className="flex items-center gap-2 border-b border-slate-100 pb-2 text-sm font-semibold text-slate-800">
                    <Lock className="h-4 w-4 text-blue-600" />
                    <span>ตั้งรหัสผ่านสำหรับเข้าใช้งานครั้งถัดไป</span>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="relative">
                      <input
                        type={showRegPassword ? "text" : "password"}
                        required
                        minLength={6}
                        placeholder="รหัสผ่าน (อย่างน้อย 6 ตัวอักษร) *"
                        value={registerForm.password}
                        onChange={(e) =>
                          setRegisterForm({
                            ...registerForm,
                            password: e.target.value,
                          })
                        }
                        className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 pr-10 text-sm transition focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
                      />
                      <button
                        type="button"
                        onClick={() => setShowRegPassword((v) => !v)}
                        aria-label={showRegPassword ? "ซ่อนรหัสผ่าน" : "แสดงรหัสผ่าน"}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                      >
                        {showRegPassword ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>

                    <div className="relative">
                      <input
                        type={showRegConfirm ? "text" : "password"}
                        required
                        minLength={6}
                        placeholder="ยืนยันรหัสผ่าน *"
                        value={registerForm.confirmPassword}
                        onChange={(e) =>
                          setRegisterForm({
                            ...registerForm,
                            confirmPassword: e.target.value,
                          })
                        }
                        className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 pr-10 text-sm transition focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
                      />
                      <button
                        type="button"
                        onClick={() => setShowRegConfirm((v) => !v)}
                        aria-label={showRegConfirm ? "ซ่อนรหัสผ่าน" : "แสดงรหัสผ่าน"}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                      >
                        {showRegConfirm ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white shadow-md shadow-blue-600/20 transition hover:bg-blue-700 disabled:opacity-60"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {loading
                    ? "กำลังบันทึก..."
                    : "ลงทะเบียนและไปเพิ่มสัตว์เลี้ยง"}
                </button>
              </form>
            ) : showForgot ? (
              <div className="space-y-4">
                <div className="space-y-1 border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-2 text-base font-bold text-slate-800">
                    <Lock className="h-4 w-4 text-blue-600" />
                    <span>รีเซ็ตรหัสผ่านด้วย OTP ทาง SMS</span>
                  </div>
                  <p className="text-xs text-slate-500">
                    ยืนยันตัวตนด้วยเบอร์โทรศัพท์ที่ลงทะเบียนไว้เพื่อตั้งรหัสผ่านใหม่
                  </p>
                </div>

                {forgotStep === "phone" ? (
                  <form onSubmit={handleRequestOtp} className="space-y-4">
                    <div>
                      <label className="mb-1.5 block text-xs font-medium text-slate-600">
                        เบอร์โทรศัพท์ที่ใช้ลงทะเบียน *
                      </label>
                      <div className="relative">
                        <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <input
                          required
                          type="tel"
                          placeholder="เช่น 0812345678"
                          value={forgotPhone}
                          onChange={(e) => setForgotPhone(e.target.value)}
                          className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2.5 pl-10 pr-3.5 text-sm transition focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100"
                        />
                      </div>
                      <p className="mt-1.5 text-xs text-slate-400">
                        ระบบจะส่งรหัส OTP 6 หลัก (หมดอายุภายใน 5 นาที)
                      </p>
                    </div>
                    <button
                      type="submit"
                      disabled={loading || cooldown > 0}
                      className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white shadow-md shadow-blue-600/20 transition hover:bg-blue-700 disabled:opacity-60"
                    >
                      {loading
                        ? "กำลังส่งรหัส OTP..."
                        : cooldown > 0
                        ? `รอส่งอีกครั้ง (${cooldown} วินาที)`
                        : "ขอรหัส OTP ทาง SMS"}
                    </button>
                  </form>
                ) : (
                  <form onSubmit={handleResetPassword} className="space-y-3">
                    <div>
                      <label className="mb-1 block text-xs text-slate-500">
                        รหัส OTP 6 หลัก (ส่งไปที่ {forgotPhone})
                      </label>
                      <input
                        required
                        maxLength={6}
                        placeholder="กรอกรหัส OTP 6 หลัก"
                        value={forgotOtp}
                        onChange={(e) => setForgotOtp(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm tracking-widest transition focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-xs text-slate-500">
                        รหัสผ่านใหม่ (อย่างน้อย 6 ตัวอักษร)
                      </label>
                      <div className="relative">
                        <input
                          type={showNewPassword ? "text" : "password"}
                          required
                          minLength={6}
                          placeholder="ตั้งรหัสผ่านใหม่"
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 pr-10 text-sm transition focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
                        />
                        <button
                          type="button"
                          onClick={() => setShowNewPassword((v) => !v)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                        >
                          {showNewPassword ? (
                            <EyeOff className="h-4 w-4" />
                          ) : (
                            <Eye className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="mb-1 block text-xs text-slate-500">
                        ยืนยันรหัสผ่านใหม่
                      </label>
                      <input
                        type={showNewPassword ? "text" : "password"}
                        required
                        minLength={6}
                        placeholder="กรอกรหัสผ่านใหม่อีกครั้ง"
                        value={confirmNewPassword}
                        onChange={(e) => setConfirmNewPassword(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm transition focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={loading}
                      className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white shadow-md shadow-blue-600/20 transition hover:bg-blue-700 disabled:opacity-60"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      {loading ? "กำลังบันทึก..." : "ยืนยันเปลี่ยนรหัสผ่าน"}
                    </button>

                    <button
                      type="button"
                      disabled={cooldown > 0 || loading}
                      onClick={() => handleRequestOtp()}
                      className="w-full text-center text-xs text-slate-500 hover:text-blue-600 disabled:cursor-not-allowed disabled:text-slate-400"
                    >
                      {cooldown > 0
                        ? `ขอรหัส OTP ใหม่อีกครั้งได้ใน ${cooldown} วินาที`
                        : "ไม่ได้รับรหัส? ขอรหัส OTP ใหม่อีกครั้ง"}
                    </button>
                  </form>
                )}

                <div className="border-t border-slate-100 pt-3 text-center">
                  <button
                    type="button"
                    onClick={() => {
                      setShowForgot(false);
                      setForgotStep("phone");
                      setError("");
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 transition hover:text-slate-900 hover:underline"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    กลับไปหน้าเข้าสู่ระบบ
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleLogin} className="space-y-4 pt-2">
                <div className="flex items-center gap-2 border-b border-slate-100 pb-2 text-sm font-semibold text-slate-800">
                  <LogIn className="h-4 w-4 text-blue-600" />
                  <span>เข้าสู่ระบบสำหรับสมาชิก</span>
                </div>

                <div className="space-y-3">
                  <div>
                    <label className="mb-1 block text-xs text-slate-500">
                      เบอร์โทรศัพท์ที่ใช้ลงทะเบียน
                    </label>
                    <div className="relative">
                      <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        required
                        type="tel"
                        placeholder="เช่น 0812345678"
                        value={loginForm.phone}
                        onChange={(e) =>
                          setLoginForm({ ...loginForm, phone: e.target.value })
                        }
                        className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-3.5 text-sm transition focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs text-slate-500">
                      รหัสผ่าน
                    </label>
                    <div className="relative">
                      <input
                        type={showLoginPassword ? "text" : "password"}
                        required
                        placeholder="กรอกรหัสผ่านของคุณ"
                        value={loginForm.password}
                        onChange={(e) =>
                          setLoginForm({ ...loginForm, password: e.target.value })
                        }
                        className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 pr-10 text-sm transition focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
                      />
                      <button
                        type="button"
                        onClick={() => setShowLoginPassword((v) => !v)}
                        aria-label={showLoginPassword ? "ซ่อนรหัสผ่าน" : "แสดงรหัสผ่าน"}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                      >
                        {showLoginPassword ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white shadow-md shadow-blue-600/20 transition hover:bg-blue-700 disabled:opacity-60"
                >
                  <LogIn className="h-4 w-4" />
                  {loading ? "กำลังตรวจสอบ..." : "เข้าสู่ระบบ"}
                </button>

                <div className="pt-1 text-center">
                  <button
                    type="button"
                    onClick={() => {
                      setForgotPhone(loginForm.phone);
                      setForgotStep("phone");
                      setShowForgot(true);
                      setError("");
                      setSuccessMsg("");
                    }}
                    className="text-xs font-medium text-blue-600 hover:underline"
                  >
                    ลืมรหัสผ่าน? รีเซ็ตด้วย OTP ทาง SMS
                  </button>
                </div>
              </form>
            )}
          </div>
        )}

        {/* Step 2: Client Portal & Booking */}
        {step === "portal" && owner && (
          <div className="space-y-5">
            {/* Owner Card + Pets chips + Toggle Add Pet */}
            <div className="rounded-2xl border border-slate-200/80 bg-white/95 p-6 shadow-lg shadow-slate-200/40 backdrop-blur-xs">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs text-slate-500">ยินดีต้อนรับคุณ</p>
                  <h2 className="text-lg font-bold text-slate-900">
                    {owner.firstName} {owner.lastName}
                  </h2>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {owner.pets.length === 0 ? (
                      <span className="text-xs text-amber-600">
                        ยังไม่มีข้อมูลสัตว์เลี้ยง กรุณากดเพิ่มสัตว์เลี้ยงด้านล่าง
                      </span>
                    ) : (
                      owner.pets.map((p) => (
                        <span
                          key={p.id}
                          className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700 ring-1 ring-inset ring-blue-200/60"
                        >
                          <PawPrint className="h-3 w-3" />
                          {p.name} ({p.species})
                        </span>
                      ))
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setShowAddPet((v) => !v)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition ${
                    showAddPet
                      ? "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                      : "bg-slate-900 text-white hover:bg-slate-800"
                  }`}
                >
                  {showAddPet ? (
                    <>
                      <X className="h-3.5 w-3.5" /> ยกเลิก
                    </>
                  ) : (
                    <>
                      <Plus className="h-3.5 w-3.5" /> เพิ่มสัตว์เลี้ยง
                    </>
                  )}
                </button>
              </div>

              {showAddPet && (
                <form
                  onSubmit={handleAddPet}
                  className="mt-4 space-y-3 rounded-xl border border-slate-100 bg-slate-50 p-4"
                >
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs text-slate-500">
                        ชื่อสัตว์เลี้ยง *
                      </label>
                      <input
                        required
                        placeholder="เช่น โมจิ, บราวนี่"
                        value={newPet.name}
                        onChange={(e) =>
                          setNewPet({ ...newPet, name: e.target.value })
                        }
                        className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs text-slate-500">
                        ชนิดสัตว์
                      </label>
                      <select
                        value={newPet.species}
                        onChange={(e) =>
                          setNewPet({ ...newPet, species: e.target.value })
                        }
                        className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 pr-8 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
                      >
                        <option value="สุนัข">สุนัข</option>
                        <option value="แมว">แมว</option>
                        <option value="กระต่าย">กระต่าย</option>
                        <option value="นก">นก</option>
                        <option value="อื่นๆ">อื่นๆ</option>
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs text-slate-500">
                        สายพันธุ์
                      </label>
                      <input
                        placeholder="เช่น ไทย, เปอร์เซีย"
                        value={newPet.breed}
                        onChange={(e) =>
                          setNewPet({ ...newPet, breed: e.target.value })
                        }
                        className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs text-slate-500">
                        เพศ
                      </label>
                      <select
                        value={newPet.gender}
                        onChange={(e) =>
                          setNewPet({ ...newPet, gender: e.target.value })
                        }
                        className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
                      >
                        <option value="UNKNOWN">ไม่ระบุเพศ</option>
                        <option value="MALE">เพศผู้</option>
                        <option value="FEMALE">เพศเมีย</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs text-slate-500">
                        วันเกิด (ถ้าทราบ)
                      </label>
                      <ThaiBirthDateSelect
                        value={newPet.birthDate}
                        onChange={(iso) =>
                          setNewPet({ ...newPet, birthDate: iso })
                        }
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs text-slate-500">
                        สี / ลักษณะเด่น
                      </label>
                      <input
                        placeholder="เช่น ขาว-น้ำตาล, มีจุดดำที่หู"
                        value={newPet.color}
                        onChange={(e) =>
                          setNewPet({ ...newPet, color: e.target.value })
                        }
                        className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs text-slate-500">
                      ประวัติการแพ้ยา / แพ้อาหาร (ถ้ามี)
                    </label>
                    <input
                      placeholder="เช่น แพ้ยาซัลฟา, แพ้ไก่"
                      value={newPet.allergyNote}
                      onChange={(e) =>
                        setNewPet({ ...newPet, allergyNote: e.target.value })
                      }
                      className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
                    />
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={loading}
                      className="rounded-xl bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-60"
                    >
                      บันทึกสัตว์เลี้ยง
                    </button>
                  </div>
                </form>
              )}
            </div>

            {/* Booking Form */}
            <form
              onSubmit={handleBookAppointment}
              className="space-y-5 rounded-2xl border border-slate-200/80 bg-white/95 p-6 shadow-lg shadow-slate-200/40 backdrop-blur-xs"
            >
              <div className="flex items-center gap-2 border-b border-slate-100 pb-2 text-sm font-semibold text-slate-800">
                <Calendar className="h-4 w-4 text-blue-600" />
                <span>จองคิวตรวจออนไลน์</span>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs text-slate-500">
                    เลือกสัตว์เลี้ยง
                  </label>
                  <select
                    required
                    disabled={owner.pets.length === 0}
                    value={selectedPetId}
                    onChange={(e) => setSelectedPetId(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100 disabled:bg-slate-100"
                  >
                    {owner.pets.length === 0 ? (
                      <option value="">กรุณาเพิ่มสัตว์เลี้ยงก่อน</option>
                    ) : (
                      owner.pets.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} ({p.species})
                        </option>
                      ))
                    )}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs text-slate-500">
                    เลือกวันที่ต้องการนัด
                  </label>
                  <input
                    type="date"
                    min={getTodayStr()}
                    value={selectedDate}
                    onChange={(e) => setSelectedDate(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
                  />
                </div>
              </div>

              <div>
                <div className="mb-2 flex items-center gap-1.5 text-xs text-slate-500">
                  <Clock className="h-3.5 w-3.5" />
                  <span>เลือกเวลาว่าง</span>
                </div>
                {loadingSlots ? (
                  <p className="text-sm text-slate-400">กำลังโหลดเวลาว่าง...</p>
                ) : (
                  <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                    {slots.map((slot) => {
                      const passed = isSlotInPast(selectedDate, slot.time);
                      const disabled = !slot.available || passed;
                      const active = selectedTime === slot.time;
                      return (
                        <button
                          key={slot.time}
                          type="button"
                          disabled={disabled}
                          onClick={() => setSelectedTime(slot.time)}
                          className={`rounded-xl border px-3 py-2.5 text-sm font-medium transition ${
                            disabled
                              ? "cursor-not-allowed border-slate-100 bg-slate-100 text-slate-400 line-through"
                              : active
                              ? "border-blue-600 bg-blue-600 text-white shadow-sm"
                              : "border-slate-200 bg-white text-slate-700 hover:border-blue-400 hover:bg-blue-50"
                          }`}
                        >
                          {slot.time}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div>
                <label className="mb-1 block text-xs text-slate-500">
                  อาการเบื้องต้น / สาเหตุที่นัด *
                </label>
                <textarea
                  required
                  rows={2}
                  placeholder="เช่น ฉีดวัคซีนประจำปี, ตรวจสุขภาพ, น้องซึมไม่กินอาหาร..."
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
                />
              </div>

              <button
                type="submit"
                disabled={loading || !selectedTime || owner.pets.length === 0}
                className="w-full rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white shadow-md shadow-blue-600/20 transition hover:bg-blue-700 disabled:opacity-50"
              >
                {loading ? "กำลังจองคิว..." : "ยืนยันการจองคิว"}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}