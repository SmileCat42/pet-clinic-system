import { X, QrCode, Copy, Check, ExternalLink, Printer } from "lucide-react";
import { useState } from "react";

interface ClinicQrModalProps {
  open: boolean;
  onClose: () => void;
  registerCode?: string;
}

export default function ClinicQrModal({
  open,
  onClose,
  registerCode = "DOG2026",
}: ClinicQrModalProps) {
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  if (!open) return null;

  const registerUrl = `${window.location.origin}/register?code=${encodeURIComponent(
    registerCode
  )}`;
  const qrImgUrl = `https://api.qrserver.com/v1/create-qr-code/?size=320x320&data=${encodeURIComponent(
    registerUrl
  )}`;

  const handleCopyUrl = async () => {
    await navigator.clipboard.writeText(registerUrl);
    setCopiedUrl(true);
    setTimeout(() => setCopiedUrl(false), 2000);
  };

  const handleCopyCode = async () => {
    await navigator.clipboard.writeText(registerCode);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm overflow-hidden rounded-2xl bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 bg-slate-900 px-5 py-4 text-white">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-sky-500/20 text-sky-400">
              <QrCode className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold">QR Code ลงทะเบียนลูกค้าใหม่</h3>
              <p className="text-[11px] text-slate-400">
                DogTorCat Veterinary Clinic
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex flex-col items-center p-6 text-center">
          <div className="rounded-2xl border-2 border-slate-100 bg-white p-3.5 shadow-sm">
            <img
              src={qrImgUrl}
              alt={`Clinic Registration QR Code (${registerCode})`}
              className="h-56 w-56 rounded-xl bg-slate-50"
            />
          </div>

          {/* Code Badge */}
          <div className="mt-4 flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-3.5 py-1.5">
            <span className="text-[11px] font-medium text-blue-700">
              รหัสลงทะเบียน:
            </span>
            <span className="font-mono text-xs font-bold tracking-wider text-blue-900">
              {registerCode}
            </span>
            <button
              type="button"
              onClick={handleCopyCode}
              className="ml-0.5 cursor-pointer rounded-md p-0.5 text-blue-600 transition hover:bg-blue-100"
              title="คัดลอกรหัส"
            >
              {copiedCode ? (
                <Check className="h-3.5 w-3.5 text-emerald-600" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
            </button>
          </div>

          <p className="mt-3 text-xs leading-relaxed text-slate-500">
            ให้ลูกค้าสแกน QR Code นี้เพื่อกรอกข้อมูลเจ้าของ สัตว์เลี้ยง
            และจองคิวตรวจได้ทันที
          </p>

          {/* Copy URL Box */}
          <div className="mt-4 flex w-full items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
            <span className="min-w-0 flex-1 truncate font-mono text-[11px] text-slate-600">
              {registerUrl}
            </span>
            <button
              type="button"
              onClick={handleCopyUrl}
              className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg bg-slate-900 px-2.5 py-1.5 text-[11px] font-semibold text-white transition hover:bg-slate-800"
            >
              {copiedUrl ? (
                <>
                  <Check className="h-3 w-3" />
                  คัดลอกแล้ว
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3" />
                  คัดลอก
                </>
              )}
            </button>
          </div>

          {/* Bottom Actions */}
          <div className="mt-4 grid w-full grid-cols-2 gap-2">
            <a
              href={registerUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              เปิดหน้าลงทะเบียน
            </a>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-3 py-2 text-xs font-semibold text-white shadow-sm shadow-blue-600/20 transition hover:bg-blue-700"
            >
              <Printer className="h-3.5 w-3.5" />
              พิมพ์ป้าย QR
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}