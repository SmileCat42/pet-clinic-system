import { useEffect, useState } from "react";
import { api, setToken } from "../lib/api";

interface LoginPageProps {
  onLoginSuccess: (user: any) => void;
}

const API_BASE =
  (import.meta as any).env?.VITE_API_URL || "http://localhost:5000/api";

const VALID_INVITE_CODE =
  (import.meta as any).env?.VITE_STAFF_INVITE_CODE || "STAFF2026";

export default function LoginPage({ onLoginSuccess }: LoginPageProps) {
  const [mode, setMode] = useState<"login" | "invite" | "register" | "forgot">("login");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [inviteCode, setInviteCode] = useState("");
  const [role, setRole] = useState<"STAFF" | "VET">("STAFF");
  const [showPassword, setShowPassword] = useState(false);

  // สำหรับลืมรหัสผ่าน (OTP SMS)
  const [forgotStep, setForgotStep] = useState<"identify" | "otp">("identify");
  const [forgotPhone, setForgotPhone] = useState("");
  const [forgotOtp, setForgotOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const switchMode = (nextMode: "login" | "invite" | "register" | "forgot") => {
    setMode(nextMode);
    setError("");
    setSuccessMsg("");
    if (nextMode === "login") {
      setPassword("");
      setConfirmPassword("");
      setInviteCode("");
      setForgotStep("identify");
      setForgotOtp("");
      setNewPassword("");
      setConfirmNewPassword("");
    }
    if (nextMode === "forgot") {
      setForgotPhone("");
      setForgotStep("identify");
      setForgotOtp("");
      setNewPassword("");
      setConfirmNewPassword("");
    }
  };

  const handleVerifyInvite = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccessMsg("");

    const code = inviteCode.trim();
    if (!code) {
      setError("กรุณากรอกรหัสยืนยันคลินิก (Invite Code)");
      return;
    }

    if (code !== VALID_INVITE_CODE) {
      setError("รหัสยืนยันคลินิกไม่ถูกต้อง กรุณาขอรหัสจากผู้ดูแลระบบ");
      return;
    }

    setMode("register");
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
      const res = await fetch(`${API_BASE}/auth/forgot-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone: forgotPhone.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "ไม่สามารถส่งรหัส OTP ได้");

      setForgotStep("otp");
      setCooldown(60);
      setSuccessMsg(data.message || "ส่งรหัส OTP เรียบร้อยแล้ว");
    } catch (err: any) {
      setError(err.message || "ไม่สามารถส่งรหัส OTP ได้");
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
      setError("รหัสผ่านใหม่และการยืนยันรหัสผ่านไม่ตรงกัน");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/auth/reset-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone: forgotPhone.trim(),
          otp: forgotOtp.trim(),
          newPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "ไม่สามารถเปลี่ยนรหัสผ่านได้");

      setSuccessMsg(
        data.message || "เปลี่ยนรหัสผ่านสำเร็จ! สามารถเข้าสู่ระบบด้วยรหัสผ่านใหม่ได้เลย"
      );
      setMode("login");
      setPassword("");
      setForgotStep("identify");
      setForgotOtp("");
      setNewPassword("");
      setConfirmNewPassword("");
      setCooldown(0);
    } catch (err: any) {
      setError(err.message || "ไม่สามารถเปลี่ยนรหัสผ่านได้");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccessMsg("");

    if (mode === "register" && password !== confirmPassword) {
      setError("รหัสผ่านและการยืนยันรหัสผ่านไม่ตรงกัน");
      return;
    }

    setLoading(true);
    try {
      if (mode === "login") {
        const res = await api.login(username, password);
        setToken(res.token);
        onLoginSuccess(res.user);
      } else {
        await (api as any).registerStaff({
          fullName: fullName.trim(),
          phone: phone.trim(),
          email: email.trim(),
          address: address.trim(),
          username: username.trim(),
          password,
          role,
          inviteCode: inviteCode.trim(),
        });
        setSuccessMsg("สมัครบัญชีพนักงานสำเร็จ! กรุณาเข้าสู่ระบบด้วยบัญชีที่เพิ่งสร้าง");
        setMode("login");
        setPassword("");
        setConfirmPassword("");
        setInviteCode("");
        setPhone("");
        setEmail("");
        setAddress("");
      }
    } catch (err: any) {
      setError(
        err.message ||
          (mode === "login"
            ? "เกิดข้อผิดพลาดในการเข้าสู่ระบบ"
            : "ไม่สามารถสมัครบัญชีพนักงานได้")
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
      <div className="w-full max-w-4xl bg-white rounded-3xl shadow-xl border border-slate-200/80 overflow-hidden grid grid-cols-1 md:grid-cols-2">
        {/* ฝั่งซ้าย: Branding (เข้าธีม Sidebar สีกรมเข้ม) */}
        <div className="bg-slate-900 text-white p-10 flex flex-col justify-between relative overflow-hidden">
          <div className="absolute -top-20 -right-20 w-64 h-64 bg-blue-500/20 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute -bottom-20 -left-20 w-64 h-64 bg-sky-400/10 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10">
            <div className="flex items-center gap-3 mb-10">
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-blue-500 to-sky-400 flex items-center justify-center shadow-lg shadow-blue-500/30">
                <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12 10c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm-5.5-2c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm11 0c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zM9 5.5c0-1.1.9-2 2-2s2 .9 2 2-.9 2-2 2-2-.9-2-2zm6 0c0-1.1.9-2 2-2s2 .9 2 2-.9 2-2 2-2-.9-2-2zm-3 9c-2.67 0-5 1.79-5 4 0 .83.67 1.5 1.5 1.5h7c.83 0 1.5-.67 1.5-1.5 0-2.21-2.33-4-5-4z" />
                </svg>
              </div>
              <div>
                <h1 className="text-xl font-bold tracking-tight">DogTorCat</h1>
                <p className="text-xs text-slate-400">Veterinary Clinic System</p>
              </div>
            </div>

            <h2 className="text-2xl font-semibold leading-snug mb-4">
              ระบบจัดการคลินิกรักษาสัตว์
              <br />
              ครบจบในที่เดียว
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              จัดการข้อมูลเจ้าของและสัตว์เลี้ยง บันทึกการรักษา จ่ายยา ออกใบเสร็จ และนัดหมายได้อย่างรวดเร็วและเป็นระบบ
            </p>
          </div>

          <div className="relative z-10 mt-10 pt-6 border-t border-slate-800 flex items-center gap-3 text-xs text-slate-400">
            <span className="inline-block w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>พร้อมให้บริการสำหรับสัตวแพทย์และเจ้าหน้าที่</span>
          </div>
        </div>

        {/* ฝั่งขวา: ฟอร์มเข้าสู่ระบบ / ยืนยัน Invite Code / สมัครพนักงาน / ลืมรหัสผ่าน */}
        <div className="p-8 sm:p-10 flex flex-col justify-center max-h-[92vh] overflow-y-auto">
          <div className="mb-6">
            <h2 className="text-2xl font-bold text-slate-800">
              {mode === "login"
                ? "ยินดีต้อนรับกลับมา"
                : mode === "invite"
                ? "ยืนยันรหัสพนักงาน (Invite Code)"
                : mode === "forgot"
                ? "รีเซ็ตรหัสผ่านพนักงาน"
                : "สมัครบัญชีพนักงานใหม่"}
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              {mode === "login"
                ? "กรุณาเข้าสู่ระบบเพื่อเริ่มใช้งาน DogTorCat"
                : mode === "invite"
                ? "กรุณากรอกรหัสยืนยันคลินิกก่อนเข้าสู่หน้าสมัครบัญชี"
                : mode === "forgot"
                ? "ยืนยันตัวตนด้วยรหัส OTP ทาง SMS เพื่อตั้งรหัสผ่านใหม่"
                : "กรอกข้อมูลส่วนตัวและบัญชีสำหรับใช้งานภายในคลินิก"}
            </p>
          </div>

          {/* Step: ลืมรหัสผ่านด้วย OTP SMS */}
          {mode === "forgot" ? (
            forgotStep === "identify" ? (
              <form onSubmit={handleRequestOtp} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    เบอร์โทรศัพท์ *
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 6.75c0 8.284 6.716 15 15 15h2.25a2.25 2.25 0 002.25-2.25v-1.372c0-.516-.351-.966-.852-1.091l-4.423-1.106c-.44-.11-.902.055-1.173.417l-.97 1.293c-.282.376-.769.542-1.21.38a12.035 12.035 0 01-7.143-7.143c-.162-.441.004-.928.38-1.21l1.293-.97c.363-.271.527-.734.417-1.173L6.963 3.102a1.125 1.125 0 00-1.091-.852H4.5A2.25 2.25 0 002.25 4.5v2.25z" />
                      </svg>
                    </div>
                    <input
                      type="tel"
                      placeholder="เช่น 0812345678"
                      value={forgotPhone}
                      onChange={(e) => setForgotPhone(e.target.value)}
                      required
                      className="w-full pl-11 pr-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500 focus:bg-white transition"
                    />
                  </div>
                  <p className="mt-1.5 text-xs text-slate-400">
                    ระบบจะส่งรหัส OTP 6 หลัก (หมดอายุภายใน 5 นาที)
                  </p>
                </div>

                {error && (
                  <div className="flex items-start gap-2.5 p-3 rounded-xl bg-red-50 border border-red-200 text-red-600 text-sm">
                    <svg className="w-5 h-5 shrink-0 mt-0.5" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
                    </svg>
                    <span>{error}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading || cooldown > 0}
                  className="w-full py-3 px-4 bg-blue-600 hover:bg-blue-700 active:scale-[0.99] disabled:bg-blue-400 text-white font-semibold rounded-xl shadow-md shadow-blue-600/20 transition cursor-pointer"
                >
                  {loading
                    ? "กำลังส่งรหัส OTP..."
                    : cooldown > 0
                    ? `รอส่งอีกครั้ง (${cooldown} วินาที)`
                    : "ขอรหัส OTP ทาง SMS"}
                </button>
              </form>
            ) : (
              <form onSubmit={handleResetPassword} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    รหัส OTP 6 หลัก *
                  </label>
                  <input
                    type="text"
                    maxLength={6}
                    placeholder="กรอกรหัส OTP 6 หลัก"
                    value={forgotOtp}
                    onChange={(e) => setForgotOtp(e.target.value)}
                    required
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-slate-800 text-sm tracking-widest focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500 focus:bg-white transition"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    รหัสผ่านใหม่ (อย่างน้อย 6 ตัวอักษร) *
                  </label>
                  <div className="relative">
                    <input
                      type={showNewPassword ? "text" : "password"}
                      minLength={6}
                      placeholder="ตั้งรหัสผ่านใหม่"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      required
                      className="w-full pl-4 pr-11 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500 focus:bg-white transition"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword(!showNewPassword)}
                      className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600 transition cursor-pointer"
                      aria-label="แสดงหรือซ่อนรหัสผ่านใหม่"
                    >
                      {showNewPassword ? (
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 10-4.243-4.243m4.242 4.242L9.88 9.88" />
                        </svg>
                      ) : (
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" />
                          <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                        </svg>
                      )}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    ยืนยันรหัสผ่านใหม่ *
                  </label>
                  <input
                    type={showNewPassword ? "text" : "password"}
                    minLength={6}
                    placeholder="กรอกรหัสผ่านใหม่อีกครั้ง"
                    value={confirmNewPassword}
                    onChange={(e) => setConfirmNewPassword(e.target.value)}
                    required
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500 focus:bg-white transition"
                  />
                </div>

                {error && (
                  <div className="flex items-start gap-2.5 p-3 rounded-xl bg-red-50 border border-red-200 text-red-600 text-sm">
                    <svg className="w-5 h-5 shrink-0 mt-0.5" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
                    </svg>
                    <span>{error}</span>
                  </div>
                )}

                {successMsg && (
                  <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm font-medium">
                    {successMsg}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 px-4 bg-blue-600 hover:bg-blue-700 active:scale-[0.99] disabled:bg-blue-400 text-white font-semibold rounded-xl shadow-md shadow-blue-600/20 transition cursor-pointer"
                >
                  {loading ? "กำลังเปลี่ยนรหัสผ่าน..." : "ยืนยันเปลี่ยนรหัสผ่าน"}
                </button>

                <button
                  type="button"
                  disabled={cooldown > 0 || loading}
                  onClick={() => handleRequestOtp()}
                  className="w-full text-center text-xs text-slate-500 hover:text-blue-600 disabled:text-slate-400 transition cursor-pointer disabled:cursor-not-allowed"
                >
                  {cooldown > 0
                    ? `ขอรหัส OTP ใหม่อีกครั้งได้ใน ${cooldown} วินาที`
                    : "ไม่ได้รับรหัส? ขอรหัส OTP ใหม่อีกครั้ง"}
                </button>
              </form>
            )
          ) : mode === "invite" ? (
            <form onSubmit={handleVerifyInvite} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  รหัสยืนยันคลินิก (Invite Code)
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 5.25a3 3 0 013 3m3 0a6 6 0 01-7.029 5.912c-.563-.097-1.159.026-1.563.43L10.5 17.25H8.25v2.25H6v2.25H2.25v-2.818c0-.597.237-1.17.659-1.591l6.499-6.499c.404-.404.527-1 .43-1.563A6 6 0 1121.75 8.25z" />
                    </svg>
                  </div>
                  <input
                    type="text"
                    placeholder="ขอรหัสจากผู้ดูแลคลินิก เช่น STAFF2026"
                    value={inviteCode}
                    onChange={(e) => setInviteCode(e.target.value)}
                    required
                    className="w-full pl-11 pr-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500 focus:bg-white transition"
                  />
                </div>
              </div>

              {error && (
                <div className="flex items-start gap-2.5 p-3 rounded-xl bg-red-50 border border-red-200 text-red-600 text-sm">
                  <svg className="w-5 h-5 shrink-0 mt-0.5" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
                  </svg>
                  <span>{error}</span>
                </div>
              )}

              <button
                type="submit"
                className="w-full py-3 px-4 bg-blue-600 hover:bg-blue-700 active:scale-[0.99] text-white font-semibold rounded-xl shadow-md shadow-blue-600/20 transition cursor-pointer"
              >
                ยืนยันรหัสและไปหน้าสมัครบัญชี
              </button>
            </form>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === "register" && (
                <>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">
                      ชื่อ-นามสกุล *
                    </label>
                    <input
                      type="text"
                      placeholder="เช่น น.สพ. สมชาย ใจดี"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      required
                      className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500 focus:bg-white transition"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1.5">
                        เบอร์โทรศัพท์ *
                      </label>
                      <input
                        type="tel"
                        placeholder="08X-XXX-XXXX"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        required
                        className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500 focus:bg-white transition"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1.5">
                        อีเมล *
                      </label>
                      <input
                        type="email"
                        placeholder="name@clinic.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                        className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500 focus:bg-white transition"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">
                      ที่อยู่ *
                    </label>
                    <textarea
                      rows={2}
                      placeholder="บ้านเลขที่ ถนน ตำบล/แขวง อำเภอ/เขต จังหวัด รหัสไปรษณีย์"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      required
                      className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500 focus:bg-white transition"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">
                      ตำแหน่ง *
                    </label>
                    <div className="relative">
                      <select
                        value={role}
                        onChange={(e) => setRole(e.target.value as "STAFF" | "VET")}
                        className="w-full appearance-none px-4 pr-10 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500 focus:bg-white transition cursor-pointer"
                      >
                        <option value="STAFF">เจ้าหน้าที่คลินิก (STAFF)</option>
                        <option value="VET">สัตวแพทย์ (VET)</option>
                      </select>
                      <div className="absolute inset-y-0 right-0 pr-3.5 flex items-center pointer-events-none text-slate-400">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
                        </svg>
                      </div>
                    </div>
                  </div>
                </>
              )}

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  ชื่อผู้ใช้ (Username) *
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
                    </svg>
                  </div>
                  <input
                    type="text"
                    placeholder="กรอกชื่อผู้ใช้"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    required
                    className="w-full pl-11 pr-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500 focus:bg-white transition"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  รหัสผ่าน (Password) *
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" />
                    </svg>
                  </div>
                  <input
                    type={showPassword ? "text" : "password"}
                    placeholder={mode === "register" ? "ตั้งรหัสผ่าน (อย่างน้อย 6 ตัวอักษร)" : "กรอกรหัสผ่าน"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    minLength={mode === "register" ? 6 : undefined}
                    required
                    className="w-full pl-11 pr-11 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500 focus:bg-white transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600 transition cursor-pointer"
                    aria-label="แสดงหรือซ่อนรหัสผ่าน"
                  >
                    {showPassword ? (
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 10-4.243-4.243m4.242 4.242L9.88 9.88" />
                      </svg>
                    ) : (
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" />
                        <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                      </svg>
                    )}
                  </button>
                </div>

                {mode === "login" && (
                  <div className="mt-1.5 flex justify-end">
                    <button
                      type="button"
                      onClick={() => switchMode("forgot")}
                      className="text-xs font-medium text-blue-600 hover:text-blue-700 hover:underline transition cursor-pointer"
                    >
                      ลืมรหัสผ่าน?
                    </button>
                  </div>
                )}
              </div>

              {mode === "register" && (
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    ยืนยันรหัสผ่าน (Confirm Password) *
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
                      </svg>
                    </div>
                    <input
                      type={showPassword ? "text" : "password"}
                      placeholder="กรอกรหัสผ่านอีกครั้ง"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      minLength={6}
                      required
                      className="w-full pl-11 pr-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500 focus:bg-white transition"
                    />
                  </div>
                </div>
              )}

              {error && (
                <div className="flex items-start gap-2.5 p-3 rounded-xl bg-red-50 border border-red-200 text-red-600 text-sm">
                  <svg className="w-5 h-5 shrink-0 mt-0.5" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
                  </svg>
                  <span>{error}</span>
                </div>
              )}

              {successMsg && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm font-medium">
                  {successMsg}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 px-4 bg-blue-600 hover:bg-blue-700 active:scale-[0.99] disabled:bg-blue-400 text-white font-semibold rounded-xl shadow-md shadow-blue-600/20 transition flex items-center justify-center gap-2 cursor-pointer select-none"
              >
                {loading ? (
                  <>
                    <svg className="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
                    </svg>
                    <span>{mode === "login" ? "กำลังเข้าสู่ระบบ..." : "กำลังสมัครบัญชี..."}</span>
                  </>
                ) : mode === "login" ? (
                  "เข้าสู่ระบบ"
                ) : (
                  "สมัครบัญชีพนักงาน"
                )}
              </button>
            </form>
          )}

          <div className="mt-6 pt-5 border-t border-slate-100 text-center">
            {mode === "login" ? (
              <button
                type="button"
                onClick={() => switchMode("invite")}
                className="text-xs font-medium text-blue-600 hover:text-blue-700 hover:underline transition cursor-pointer"
              >
                สำหรับพนักงานใหม่: สมัครบัญชีพนักงาน →
              </button>
            ) : (
              <button
                type="button"
                onClick={() => switchMode("login")}
                className="text-xs font-medium text-slate-600 hover:text-slate-900 hover:underline transition cursor-pointer"
              >
                {mode === "forgot"
                  ? "← กลับไปหน้าเข้าสู่ระบบ"
                  : "← มีบัญชีอยู่แล้ว? กลับไปเข้าสู่ระบบ"}
              </button>
            )}
          </div>

          <p className="text-center text-xs text-slate-400 mt-4">
            © 2026 DogTorCat Veterinary Clinic
          </p>
        </div>
      </div>
    </div>
  );
}