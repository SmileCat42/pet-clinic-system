import React from "react";
import { PawPrint, Stethoscope, User, Clock, MapPin, Phone, ShieldCheck, ArrowRight, HeartPulse, Syringe } from "lucide-react";

interface LandingPageProps {
  onNavigate?: (path: string) => void;
}

export default function LandingPage({ onNavigate }: LandingPageProps) {
  const go = (path: string) => {
    if (onNavigate) {
      onNavigate(path);
    } else {
      window.location.href = path;
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Navbar */}
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm">
              <PawPrint className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-bold leading-tight text-slate-900">
                DogTorCat Hospital
              </h1>
              <p className="text-[11px] text-slate-500">
                โรงพยาบาลสัตว์และคลินิกเฉพาะทาง
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => go("/register?code=DOG2026")}
              className="rounded-xl px-3.5 py-2 text-xs font-semibold text-blue-600 transition hover:bg-blue-50 sm:text-sm"
            >
              สำหรับลูกค้า
            </button>
            <button
              onClick={() => go("/login")}
              className="rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-slate-800 sm:text-sm"
            >
              สำหรับพนักงาน
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="mx-auto max-w-6xl px-4 pb-16 pt-12 sm:px-6 sm:pt-16">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-2">
          <div className="space-y-6">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3.5 py-1.5 text-xs font-semibold text-blue-700">
              <ShieldCheck className="h-3.5 w-3.5" />
              ดูแลสัตว์เลี้ยงที่คุณรักด้วยทีมสัตวแพทย์มืออาชีพ
            </span>

            <h2 className="text-3xl font-extrabold leading-tight tracking-tight text-slate-900 sm:text-5xl">
              ดูแลทุกชีวิตเล็กๆ <br />
              <span className="text-blue-600">อย่างอบอุ่นและใส่ใจ</span>
            </h2>

            <p className="max-w-lg text-sm leading-relaxed text-slate-600 sm:text-base">
              โรงพยาบาลสัตว์ DogTorCat ให้บริการตรวจรักษา ฉีดวัคซีน ตรวจสุขภาพประจำปี
              และดูแลอาการเจ็บป่วยอย่างครบวงจร พร้อมระบบลงทะเบียนและจองคิวออนไลน์ที่สะดวกรวดเร็ว
            </p>

            {/* 2 ปุ่ม Login แยกชัดเจน */}
            <div className="flex flex-col gap-3 pt-2 sm:flex-row">
              <button
                onClick={() => go("/register?code=DOG2026")}
                className="flex items-center justify-center gap-2 rounded-2xl bg-blue-600 px-6 py-4 text-sm font-bold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700"
              >
                <User className="h-4 w-4" />
                เข้าสู่ระบบ / จองคิว (ลูกค้า)
                <ArrowRight className="h-4 w-4" />
              </button>

              <button
                onClick={() => go("/login")}
                className="flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-6 py-4 text-sm font-bold text-slate-800 shadow-sm transition hover:border-slate-300 hover:bg-slate-50"
              >
                <Stethoscope className="h-4 w-4 text-slate-700" />
                เข้าสู่ระบบ (พนักงาน / สัตวแพทย์)
              </button>
            </div>
          </div>

          {/* Info Card ด้านขวา */}
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xl shadow-slate-200/50 sm:p-8">
            <h3 className="text-base font-bold text-slate-900">
              บริการของเรา
            </h3>
            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-2xl bg-slate-50 p-4">
                <HeartPulse className="mb-2 h-6 w-6 text-blue-600" />
                <h4 className="text-sm font-bold text-slate-900">
                  ตรวจรักษาโรคทั่วไป
                </h4>
                <p className="mt-1 text-xs text-slate-500">
                  วินิจฉัยและรักษาโดยทีมสัตวแพทย์พร้อมเครื่องมือทันสมัย
                </p>
              </div>
              <div className="rounded-2xl bg-slate-50 p-4">
                <Syringe className="mb-2 h-6 w-6 text-emerald-600" />
                <h4 className="text-sm font-bold text-slate-900">
                  วัคซีน &amp; ตรวจสุขภาพ
                </h4>
                <p className="mt-1 text-xs text-slate-500">
                  โปรแกรมวัคซีนประจำปีและป้องกันปรสิตสำหรับสุนัขและแมว
                </p>
              </div>
            </div>

            <div className="mt-6 space-y-3 border-t border-slate-100 pt-5 text-xs text-slate-600 sm:text-sm">
              <div className="flex items-center gap-2.5">
                <Clock className="h-4 w-4 text-blue-600" />
                <span>เปิดให้บริการทุกวัน 09:00 - 20:00 น.</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 text-blue-600" />
                <span>โทรติดต่อสอบถาม: 02-XXX-XXXX</span>
              </div>
              <div className="flex items-center gap-2.5">
                <MapPin className="h-4 w-4 text-blue-600" />
                <span>DogTorCat Veterinary Hospital, กรุงเทพมหานคร</span>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}