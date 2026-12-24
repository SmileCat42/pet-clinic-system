import { useEffect, useMemo, useState } from "react";
import {
  PawPrint,
  Weight,
  Thermometer,
  Stethoscope,
  FileText,
  FlaskConical,
  Pill,
  Plus,
  Minus,
  Trash2,
  AlertTriangle,
  CheckCircle2,
  Receipt,
  Loader2,
  CalendarDays,
  Search,
  ArrowRight,
  ArrowLeft,
  Syringe,
  Droplets,
  Sparkles,
} from "lucide-react";
import { api } from "../lib/api";

interface Pet {
  id: number;
  name: string;
  species: string;
  breed?: string | null;
  allergyNote?: string | null;
  owner?: {
    firstName: string;
    lastName: string;
    phone?: string;
  };
}

interface Medicine {
  id: number;
  code: string;
  name: string;
  category: "ORAL" | "INJECTION" | "TOPICAL" | "LAB" | "OTHER";
  unit: string;
  sellPrice: number | string;
  stockQty: number | null;
}

interface PrescriptionDraft {
  medicineId: number;
  quantity: number;
  dosageNote: string;
}

interface TreatmentPageProps {
  vetId: number;
  initialPetId?: number | null;
  onConsumeInitialPet?: () => void;
}

const isStockable = (cat: Medicine["category"]) =>
  cat === "ORAL" || cat === "INJECTION" || cat === "TOPICAL";

const CATEGORY_META: Record<
  Medicine["category"] | "ALL",
  { label: string; badge: string }
> = {
  ALL: { label: "ทั้งหมด", badge: "bg-slate-100 text-slate-700" },
  ORAL: { label: "ยากิน", badge: "bg-blue-50 text-blue-700" },
  INJECTION: { label: "ยาฉีด", badge: "bg-purple-50 text-purple-700" },
  TOPICAL: { label: "ยาหยอด/ทา", badge: "bg-emerald-50 text-emerald-700" },
  LAB: { label: "Lab", badge: "bg-amber-50 text-amber-700" },
  OTHER: { label: "บริการ/อื่นๆ", badge: "bg-slate-100 text-slate-600" },
};

export default function TreatmentPage({
  vetId,
  initialPetId,
  onConsumeInitialPet,
}: TreatmentPageProps) {
  const [pets, setPets] = useState<Pet[]>([]);
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  // Stepper State: 1 = เวชระเบียน, 2 = สั่งยา & คิดเงิน (POS)
  const [activeStep, setActiveStep] = useState<1 | 2>(1);

  // ค้นหาสัตว์เลี้ยง
  const [petSearch, setPetSearch] = useState("");
  const [showPetDropdown, setShowPetDropdown] = useState(false);

  // ค้นหา/กรองคลังยาในโหมด POS
  const [medSearch, setMedSearch] = useState("");
  const [medCategory, setMedCategory] = useState<Medicine["category"] | "ALL">("ALL");

  // ข้อมูลฟอร์มการรักษา
  const [petId, setPetId] = useState<number | "">("");
  const [followUpReason, setFollowUpReason] = useState("");
  const [weightKg, setWeightKg] = useState("");
  const [temperatureC, setTemperatureC] = useState("");
  const [symptoms, setSymptoms] = useState("");
  const [diagnosis, setDiagnosis] = useState("");
  const [treatmentNote, setTreatmentNote] = useState("");
  const [labNote, setLabNote] = useState("");
  const [nextFollowUp, setNextFollowUp] = useState("");

  // รายการยา/บริการที่เลือก (ตะกร้า POS)
  const [items, setItems] = useState<PrescriptionDraft[]>([]);

  const loadData = async () => {
    setLoading(true);
    setError("");
    try {
      const [ownersData, medsData] = await Promise.all([
        api.getOwners(),
        api.getMedicines(),
      ]);

      const allPets: Pet[] = [];
      for (const owner of ownersData) {
        for (const pet of owner.pets || []) {
          allPets.push({
            ...pet,
            owner: {
              firstName: owner.firstName,
              lastName: owner.lastName,
              phone: owner.phone,
            },
          });
        }
      }
      setPets(allPets);
      setMedicines(medsData);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // รับค่า petId ที่ส่งมาจากปุ่มลัดหน้า OwnersPage
  useEffect(() => {
    if (initialPetId && pets.length > 0) {
      setPetId(initialPetId);
      setActiveStep(1);
      onConsumeInitialPet?.();
    }
  }, [initialPetId, pets]);

  const selectedPet = pets.find((p) => p.id === Number(petId));

  const filteredPets = useMemo(() => {
    const q = petSearch.trim().toLowerCase();
    if (!q) return pets.slice(0, 10);
    return pets
      .filter((p) => {
        const ownerName = `${p.owner?.firstName ?? ""} ${p.owner?.lastName ?? ""}`.toLowerCase();
        return (
          p.name.toLowerCase().includes(q) ||
          p.species.toLowerCase().includes(q) ||
          ownerName.includes(q) ||
          (p.owner?.phone ?? "").includes(q)
        );
      })
      .slice(0, 12);
  }, [pets, petSearch]);

  const filteredMedicines = useMemo(() => {
    const q = medSearch.trim().toLowerCase();
    return medicines.filter((m) => {
      const matchCat = medCategory === "ALL" || m.category === medCategory;
      const matchText =
        !q ||
        m.name.toLowerCase().includes(q) ||
        m.code.toLowerCase().includes(q);
      return matchCat && matchText;
    });
  }, [medicines, medSearch, medCategory]);

  // เพิ่มยาจากคลังเข้าตะกร้า (ถ้ามีอยู่แล้วให้บวกจำนวน)
  const addMedicineToCart = (med: Medicine) => {
    const maxStock =
      isStockable(med.category) && med.stockQty !== null
        ? med.stockQty
        : undefined;
    if (maxStock !== undefined && maxStock <= 0) return;

    setItems((prev) => {
      const existingIdx = prev.findIndex((i) => i.medicineId === med.id);
      if (existingIdx >= 0) {
        return prev.map((item, idx) => {
          if (idx !== existingIdx) return item;
          const nextQty = item.quantity + 1;
          return {
            ...item,
            quantity: maxStock !== undefined ? Math.min(nextQty, maxStock) : nextQty,
          };
        });
      }
      return [...prev, { medicineId: med.id, quantity: 1, dosageNote: "" }];
    });
  };

  const updateItem = <K extends keyof PrescriptionDraft>(
    index: number,
    field: K,
    value: PrescriptionDraft[K]
  ) => {
    setItems((prev) =>
      prev.map((item, i) => (i === index ? { ...item, [field]: value } : item))
    );
  };

  const removeItem = (index: number) => {
    setItems((prev) => prev.filter((_, i) => i !== index));
  };

  const detailedItems = items.map((item) => {
    const med = medicines.find((m) => m.id === Number(item.medicineId));
    const unitPrice = med ? Number(med.sellPrice) : 0;
    const subtotal = unitPrice * Number(item.quantity);
    return { ...item, med, unitPrice, subtotal };
  });

  const totalAmount = detailedItems.reduce((sum, d) => sum + d.subtotal, 0);

  const canGoStep2 = Boolean(petId && symptoms.trim() && diagnosis.trim());

  const handleGoStep2 = () => {
    setError("");
    if (!petId) {
      setError("กรุณาเลือกสัตว์เลี้ยงก่อนไปขั้นตอนถัดไป");
      return;
    }
    if (!symptoms.trim() || !diagnosis.trim()) {
      setError("กรุณากรอกอาการเบื้องต้นและการวินิจฉัยให้ครบถ้วน");
      return;
    }
    setActiveStep(2);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!petId) {
      setActiveStep(1);
      setError("กรุณาเลือกสัตว์เลี้ยง");
      return;
    }
    if (!symptoms.trim() || !diagnosis.trim()) {
      setActiveStep(1);
      setError("กรุณากรอกอาการเบื้องต้นและการวินิจฉัย");
      return;
    }

    setError("");
    setSuccessMsg("");
    setSubmitting(true);

    try {
      const combinedNote = [
        treatmentNote.trim(),
        followUpReason.trim() ? `นัดครั้งถัดไป: ${followUpReason.trim()}` : "",
      ]
        .filter(Boolean)
        .join(" | ");

      const payload = {
        petId: Number(petId),
        vetId,
        weightKg: weightKg ? Number(weightKg) : undefined,
        temperatureC: temperatureC ? Number(temperatureC) : undefined,
        symptoms: symptoms.trim(),
        diagnosis: diagnosis.trim(),
        treatmentNote: combinedNote || undefined,
        labNote: labNote.trim() || undefined,
        nextFollowUp: nextFollowUp
          ? new Date(nextFollowUp).toISOString()
          : undefined,
        items: items.map((item) => ({
          medicineId: Number(item.medicineId),
          quantity: Number(item.quantity),
          dosageNote: item.dosageNote.trim() || undefined,
        })),
      };

      const res: any = await api.createTreatment(payload);

      setSuccessMsg(
        `บันทึกการรักษาสำเร็จ! ออกใบเสร็จเลขที่ ${res?.invoice?.invoiceNumber ?? res?.invoice?.id ?? "-"} ยอดรวม ${totalAmount.toLocaleString()} บาท`
      );

      setPetId("");
      setPetSearch("");
      setFollowUpReason("");
      setWeightKg("");
      setTemperatureC("");
      setSymptoms("");
      setDiagnosis("");
      setTreatmentNote("");
      setLabNote("");
      setNextFollowUp("");
      setItems([]);
      setActiveStep(1);
      await loadData();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 py-20 text-slate-500">
        <Loader2 className="h-7 w-7 animate-spin text-blue-600" />
        <span className="text-sm font-medium">
          กำลังโหลดข้อมูลสัตว์เลี้ยงและคลังยา...
        </span>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {/* Stepper Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white p-3 shadow-sm">
        <div className="flex flex-1 items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveStep(1)}
            className={`flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition sm:flex-none sm:text-sm ${
              activeStep === 1
                ? "bg-blue-600 text-white shadow-sm shadow-blue-600/20"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            <span
              className={`flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-bold ${
                activeStep === 1
                  ? "bg-white/25 text-white"
                  : canGoStep2
                  ? "bg-emerald-500 text-white"
                  : "bg-slate-300 text-white"
              }`}
            >
              {canGoStep2 && activeStep !== 1 ? "✓" : "1"}
            </span>
            ตรวจร่างกาย & เวชระเบียน
          </button>

          <ArrowRight className="hidden h-4 w-4 shrink-0 text-slate-300 sm:block" />

          <button
            type="button"
            onClick={() => {
              if (activeStep === 2) return;
              handleGoStep2();
            }}
            className={`flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition sm:flex-none sm:text-sm ${
              activeStep === 2
                ? "bg-blue-600 text-white shadow-sm shadow-blue-600/20"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            <span
              className={`flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-bold ${
                activeStep === 2
                  ? "bg-white/25 text-white"
                  : "bg-slate-300 text-white"
              }`}
            >
              2
            </span>
            สั่งยา / บริการ & คิดเงิน
            {items.length > 0 && (
              <span
                className={`ml-0.5 rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                  activeStep === 2
                    ? "bg-white text-blue-700"
                    : "bg-blue-600 text-white"
                }`}
              >
                {items.length}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Alerts */}
      {error && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {successMsg && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* 2-Column Layout */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        {/* ฝั่งซ้าย: 8 คอลัมน์ */}
        <div className="min-w-0 space-y-5 lg:col-span-8">
          {activeStep === 1 ? (
            <>
              {/* Step 1A: เลือกสัตว์เลี้ยง & สัญญาณชีพ */}
              <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
                <div className="mb-4 flex items-center gap-2.5 border-b border-slate-100 pb-3.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                    <PawPrint className="h-4.5 w-4.5" />
                  </div>
                  <div>
                    <h2 className="text-sm font-bold text-slate-900">
                      1. เลือกสัตว์เลี้ยง & สัญญาณชีพ
                    </h2>
                    <p className="text-xs text-slate-500">
                      ค้นหาจากชื่อน้อง ชื่อเจ้าของ หรือเบอร์โทร
                    </p>
                  </div>
                </div>

                <div className="space-y-4">
                  {/* Searchable Pet Picker */}
                  <div className="relative">
                    <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                      สัตว์เลี้ยง <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        type="text"
                        placeholder={
                          selectedPet
                            ? `${selectedPet.name} (${selectedPet.species}) — เจ้าของ: ${selectedPet.owner?.firstName} ${selectedPet.owner?.lastName}`
                            : "พิมพ์ชื่อสัตว์เลี้ยง, ชื่อเจ้าของ หรือเบอร์โทร..."
                        }
                        value={petSearch}
                        onFocus={() => setShowPetDropdown(true)}
                        onChange={(e) => {
                          setPetSearch(e.target.value);
                          setShowPetDropdown(true);
                        }}
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-20 text-sm text-slate-800 transition focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-500/10"
                      />
                      {selectedPet && (
                        <button
                          type="button"
                          onClick={() => {
                            setPetId("");
                            setPetSearch("");
                            setShowPetDropdown(true);
                          }}
                          className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer rounded-lg bg-slate-200/80 px-2 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-300"
                        >
                          เปลี่ยน
                        </button>
                      )}
                    </div>

                    {showPetDropdown && (
                      <div className="absolute z-20 mt-1.5 max-h-64 w-full overflow-y-auto rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl">
                        {filteredPets.length === 0 ? (
                          <p className="py-4 text-center text-xs text-slate-400">
                            ไม่พบสัตว์เลี้ยงที่ตรงกับคำค้นหา
                          </p>
                        ) : (
                          filteredPets.map((p) => (
                            <button
                              key={p.id}
                              type="button"
                              onClick={() => {
                                setPetId(p.id);
                                setPetSearch("");
                                setShowPetDropdown(false);
                              }}
                              className={`flex w-full cursor-pointer items-center justify-between rounded-lg px-3 py-2 text-left text-xs transition hover:bg-blue-50 ${
                                p.id === Number(petId) ? "bg-blue-50" : ""
                              }`}
                            >
                              <div>
                                <div className="font-bold text-slate-900">
                                  {p.name}{" "}
                                  <span className="font-normal text-slate-500">
                                    ({p.species}
                                    {p.breed ? ` • ${p.breed}` : ""})
                                  </span>
                                </div>
                                <div className="text-[11px] text-slate-500">
                                  เจ้าของ: {p.owner?.firstName} {p.owner?.lastName}
                                  {p.owner?.phone ? ` • ${p.owner.phone}` : ""}
                                </div>
                              </div>
                              {p.allergyNote && (
                                <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-red-100 px-2 py-0.5 text-[10px] font-bold text-red-700">
                                  <AlertTriangle className="h-3 w-3" />
                                  แพ้ยา
                                </span>
                              )}
                            </button>
                          ))
                        )}
                      </div>
                    )}

                    {selectedPet?.allergyNote && (
                      <div className="mt-2.5 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-700">
                        <AlertTriangle className="h-4 w-4 shrink-0 text-red-500" />
                        <span>ประวัติแพ้ยา: {selectedPet.allergyNote}</span>
                      </div>
                    )}
                  </div>

                  {/* Vitals */}
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                        น้ำหนัก (กก.)
                      </label>
                      <div className="relative">
                        <Weight className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <input
                          type="number"
                          step="0.1"
                          placeholder="เช่น 4.5"
                          value={weightKg}
                          onChange={(e) => setWeightKg(e.target.value)}
                          className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-3.5 text-sm tabular-nums transition focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-500/10"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                        อุณหภูมิ (°C)
                      </label>
                      <div className="relative">
                        <Thermometer className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <input
                          type="number"
                          step="0.1"
                          placeholder="เช่น 38.5"
                          value={temperatureC}
                          onChange={(e) => setTemperatureC(e.target.value)}
                          className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-3.5 text-sm tabular-nums transition focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-500/10"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </section>

              {/* Step 1B: อาการ วินิจฉัย หมายเหตุ */}
              <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
                <div className="mb-4 flex items-center gap-2.5 border-b border-slate-100 pb-3.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
                    <Stethoscope className="h-4.5 w-4.5" />
                  </div>
                  <div>
                    <h2 className="text-sm font-bold text-slate-900">
                      2. การตรวจร่างกายและวินิจฉัย
                    </h2>
                    <p className="text-xs text-slate-500">
                      บันทึกอาการ ผลการวินิจฉัย ผล Lab และนัดติดตามอาการ
                    </p>
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                        อาการเบื้องต้น <span className="text-red-500">*</span>
                      </label>
                      <textarea
                        rows={3}
                        placeholder="เช่น ซึม ไม่กินอาหาร มีไข้..."
                        value={symptoms}
                        onChange={(e) => setSymptoms(e.target.value)}
                        required
                        className="min-h-[88px] w-full resize-y rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm transition focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-500/10"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                        การวินิจฉัย <span className="text-red-500">*</span>
                      </label>
                      <textarea
                        rows={3}
                        placeholder="เช่น ติดเชื้อทางเดินหายใจส่วนบน..."
                        value={diagnosis}
                        onChange={(e) => setDiagnosis(e.target.value)}
                        required
                        className="min-h-[88px] w-full resize-y rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm transition focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-500/10"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div>
                      <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                        <FileText className="h-3.5 w-3.5 text-slate-400" />
                        หมายเหตุการรักษา
                      </label>
                      <textarea
                        rows={2}
                        placeholder="เช่น นัดดูอาการอีก 7 วัน"
                        value={treatmentNote}
                        onChange={(e) => setTreatmentNote(e.target.value)}
                        className="w-full resize-y rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm transition focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-500/10"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                        <FlaskConical className="h-3.5 w-3.5 text-slate-400" />
                        ผลตรวจ Lab (ถ้ามี)
                      </label>
                      <textarea
                        rows={2}
                        placeholder="เช่น CBC ปกติ, ค่าตับ, ค่าไต..."
                        value={labNote}
                        onChange={(e) => setLabNote(e.target.value)}
                        className="w-full resize-y rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm transition focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-500/10"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div>
                      <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                        <CalendarDays className="h-3.5 w-3.5 text-slate-400" />
                        วันนัดติดตามอาการครั้งถัดไป (ถ้ามี)
                      </label>
                      <input
                        type="date"
                        min={new Date().toISOString().slice(0, 10)}
                        value={nextFollowUp}
                        onChange={(e) => setNextFollowUp(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm transition focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-500/10"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                        <CalendarDays className="h-3.5 w-3.5 text-slate-400" />
                        นัดครั้งถัดไปมาทำอะไร (ถ้ามี)
                      </label>
                      <input
                        type="text"
                        placeholder="เช่น ฉีดวัคซีนเข็มกระตุ้น, ตัดไหม, ดูอาการซ้ำ..."
                        value={followUpReason}
                        onChange={(e) => setFollowUpReason(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm transition focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-500/10"
                      />
                    </div>
                  </div>
                </div>
              </section>
            </>
          ) : (
            <>
              {/* Step 2: คลังยา / บริการ แบบ POS */}
              <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3.5">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                      <Pill className="h-4.5 w-4.5" />
                    </div>
                    <div>
                      <h2 className="text-sm font-bold text-slate-900">
                        เลือกยา / ค่าบริการ (POS)
                      </h2>
                      <p className="text-xs text-slate-500">
                        คลิกที่รายการเพื่อเพิ่มเข้าใบเสร็จฝั่งขวาได้ทันที
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveStep(1)}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-50"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    กลับไปแก้เวชระเบียน
                  </button>
                </div>

                {/* ค้นหา + กรองหมวดหมู่ */}
                <div className="mb-4 space-y-3">
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      placeholder="ค้นหาชื่อยา รหัสยา หรือบริการ..."
                      value={medSearch}
                      onChange={(e) => setMedSearch(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm transition focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-500/10"
                    />
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {(
                      ["ALL", "ORAL", "INJECTION", "TOPICAL", "LAB", "OTHER"] as const
                    ).map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setMedCategory(cat)}
                        className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                          medCategory === cat
                            ? "bg-slate-900 text-white"
                            : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                        }`}
                      >
                        {CATEGORY_META[cat].label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Grid การ์ดยาแบบ POS */}
                {filteredMedicines.length === 0 ? (
                  <p className="py-8 text-center text-xs text-slate-400">
                    ไม่พบรายการยาหรือบริการที่ค้นหา
                  </p>
                ) : (
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                    {filteredMedicines.map((med) => {
                      const stockable = isStockable(med.category);
                      const outOfStock =
                        stockable && med.stockQty !== null && med.stockQty <= 0;
                      const inCart = items.find((i) => i.medicineId === med.id);
                      const CatIcon =
                        med.category === "INJECTION"
                          ? Syringe
                          : med.category === "TOPICAL"
                          ? Droplets
                          : med.category === "LAB"
                          ? FlaskConical
                          : med.category === "OTHER"
                          ? Sparkles
                          : Pill;

                      return (
                        <button
                          key={med.id}
                          type="button"
                          disabled={outOfStock}
                          onClick={() => addMedicineToCart(med)}
                          className={`group flex flex-col justify-between rounded-xl border p-3.5 text-left transition ${
                            outOfStock
                              ? "cursor-not-allowed border-slate-100 bg-slate-50 opacity-50"
                              : inCart
                              ? "cursor-pointer border-blue-400 bg-blue-50/40 ring-1 ring-blue-200"
                              : "cursor-pointer border-slate-200 bg-white hover:border-blue-400 hover:bg-blue-50/30"
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span
                              className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-semibold ${CATEGORY_META[med.category].badge}`}
                            >
                              <CatIcon className="h-3 w-3" />
                              {CATEGORY_META[med.category].label}
                            </span>
                            {inCart && (
                              <span className="rounded-full bg-blue-600 px-2 py-0.5 text-[10px] font-bold text-white">
                                × {inCart.quantity}
                              </span>
                            )}
                          </div>

                          <div className="mt-2">
                            <div className="line-clamp-2 text-xs font-bold text-slate-900">
                              {med.name}
                            </div>
                            <div className="mt-0.5 font-mono text-[10px] text-slate-400">
                              {med.code}
                            </div>
                          </div>

                          <div className="mt-3 flex items-baseline justify-between border-t border-slate-100 pt-2">
                            <span className="text-sm font-bold tabular-nums text-blue-600">
                              {Number(med.sellPrice).toLocaleString()} ฿
                              <span className="text-[10px] font-normal text-slate-400">
                                /{med.unit}
                              </span>
                            </span>
                            <span
                              className={`text-[10px] font-medium ${
                                stockable
                                  ? outOfStock
                                    ? "text-red-500"
                                    : "text-slate-500"
                                  : "text-emerald-600"
                              }`}
                            >
                              {stockable
                                ? outOfStock
                                  ? "หมดสต็อก"
                                  : `เหลือ ${med.stockQty ?? 0}`
                                : "ไม่ตัดสต็อก"}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </section>

              {/* รายการที่เลือกไว้ (แก้จำนวน & วิธีใช้) */}
              {items.length > 0 && (
                <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
                  <h3 className="mb-3 text-sm font-bold text-slate-900">
                    ระบุวิธีใช้ยา ({items.length} รายการ)
                  </h3>
                  <div className="space-y-2.5">
                    {items.map((item, idx) => {
                      const med = medicines.find(
                        (m) => m.id === Number(item.medicineId)
                      );
                      const maxStock =
                        med && isStockable(med.category) && med.stockQty !== null
                          ? med.stockQty
                          : undefined;
                      return (
                        <div
                          key={item.medicineId}
                          className="flex flex-col gap-2.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3 sm:flex-row sm:items-center"
                        >
                          <div className="min-w-0 sm:w-44">
                            <div className="truncate text-xs font-bold text-slate-900">
                              {med?.name}
                            </div>
                            <div className="text-[11px] tabular-nums text-slate-500">
                              {Number(med?.sellPrice ?? 0).toLocaleString()} บ./
                              {med?.unit}
                            </div>
                          </div>

                          <input
                            type="text"
                            placeholder="วิธีใช้ เช่น กินหลังอาหาร 1 เม็ด เช้า-เย็น"
                            value={item.dosageNote}
                            onChange={(e) =>
                              updateItem(idx, "dosageNote", e.target.value)
                            }
                            className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                          />

                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                item.quantity <= 1
                                  ? removeItem(idx)
                                  : updateItem(idx, "quantity", item.quantity - 1)
                              }
                              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <span className="w-8 text-center text-xs font-bold tabular-nums text-slate-900">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              disabled={
                                maxStock !== undefined && item.quantity >= maxStock
                              }
                              onClick={() =>
                                updateItem(idx, "quantity", item.quantity + 1)
                              }
                              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-40"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => removeItem(idx)}
                              className="ml-1 flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-red-200 bg-red-50 text-red-500 hover:bg-red-100"
                              title="ลบรายการนี้"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}
            </>
          )}
        </div>

        {/* ฝั่งขวา: Sticky Summary Card (4 คอลัมน์) */}
        <aside className="min-w-0 lg:sticky lg:top-6 lg:col-span-4">
          <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
            {/* Header สรุป */}
            <div className="bg-slate-900 px-5 py-4 text-white">
              <div className="flex items-center gap-2 text-xs font-medium text-sky-400">
                <Receipt className="h-3.5 w-3.5" />
                สรุปใบเสร็จ & การรักษา
              </div>
              <div className="mt-2 truncate text-base font-bold">
                {selectedPet ? selectedPet.name : "ยังไม่ได้เลือกสัตว์เลี้ยง"}
              </div>
              <p className="truncate text-xs text-slate-400">
                {selectedPet
                  ? `${selectedPet.species}${selectedPet.breed ? ` • ${selectedPet.breed}` : ""} — ${selectedPet.owner?.firstName} ${selectedPet.owner?.lastName}`
                  : "เลือกสัตว์เลี้ยงฝั่งซ้ายเพื่อเริ่มบันทึก"}
              </p>
              {selectedPet?.allergyNote && (
                <div className="mt-2 inline-flex items-center gap-1 rounded-lg bg-red-500/20 px-2.5 py-1 text-[11px] font-semibold text-red-200">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  แพ้: {selectedPet.allergyNote}
                </div>
              )}
            </div>

            {/* สัญญาณชีพ */}
            <div className="grid grid-cols-2 divide-x divide-slate-100 border-b border-slate-100 bg-slate-50/70 text-center">
              <div className="py-2.5">
                <div className="text-[11px] text-slate-400">น้ำหนัก</div>
                <div className="text-sm font-bold tabular-nums text-slate-800">
                  {weightKg ? `${weightKg} กก.` : "—"}
                </div>
              </div>
              <div className="py-2.5">
                <div className="text-[11px] text-slate-400">อุณหภูมิ</div>
                <div className="text-sm font-bold tabular-nums text-slate-800">
                  {temperatureC ? `${temperatureC} °C` : "—"}
                </div>
              </div>
            </div>

            {(nextFollowUp || followUpReason.trim()) && (
              <div className="border-b border-slate-100 bg-blue-50/60 px-5 py-2.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 font-medium text-blue-700">
                    <CalendarDays className="h-3.5 w-3.5" />
                    นัดติดตามอาการ
                  </span>
                  {nextFollowUp && (
                    <span className="font-bold text-blue-900">
                      {new Date(nextFollowUp).toLocaleDateString("th-TH", {
                        dateStyle: "medium",
                      })}
                    </span>
                  )}
                </div>
                {followUpReason.trim() && (
                  <p className="mt-1 truncate text-[11px] text-blue-800/80">
                    {followUpReason.trim()}
                  </p>
                )}
              </div>
            )}

            {/* ตะกร้ารายการ */}
            <div className="p-5">
              <div className="mb-3 flex items-center justify-between text-xs font-semibold text-slate-500">
                <span>รายการยา / ค่าบริการ</span>
                <span>{items.length} รายการ</span>
              </div>

              {detailedItems.length === 0 ? (
                <p className="py-4 text-center text-xs text-slate-400">
                  ยังไม่มีรายการค่าใช้จ่าย
                </p>
              ) : (
                <ul className="max-h-60 space-y-2.5 overflow-y-auto pr-1">
                  {detailedItems.map((d, i) => (
                    <li
                      key={i}
                      className="flex items-start justify-between gap-2 border-b border-slate-100 pb-2 text-xs last:border-0 last:pb-0"
                    >
                      <div className="min-w-0">
                        <div className="truncate font-semibold text-slate-800">
                          {d.med?.name ?? "ไม่ทราบรายการ"}
                        </div>
                        <div className="text-[11px] tabular-nums text-slate-400">
                          {d.quantity} × {d.unitPrice.toLocaleString()} บาท
                        </div>
                      </div>
                      <div className="shrink-0 font-bold tabular-nums text-slate-900">
                        {d.subtotal.toLocaleString()}
                      </div>
                    </li>
                  ))}
                </ul>
              )}

              {/* ยอดรวมสุทธิ */}
              <div className="mt-4 border-t border-slate-200 pt-4">
                <div className="flex items-baseline justify-between">
                  <span className="text-sm font-medium text-slate-600">
                    ยอดรวมสุทธิ
                  </span>
                  <div className="text-right">
                    <span className="text-2xl font-bold tabular-nums text-slate-900">
                      {totalAmount.toLocaleString()}
                    </span>
                    <span className="ml-1 text-xs font-medium text-slate-500">
                      บาท
                    </span>
                  </div>
                </div>
              </div>

              {/* ปุ่มหลักตามขั้นตอน */}
              {activeStep === 1 ? (
                <button
                  type="button"
                  onClick={handleGoStep2}
                  className="mt-5 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white shadow-md shadow-blue-600/20 transition hover:bg-blue-700 active:scale-[0.99]"
                >
                  ถัดไป: สั่งยา & คิดเงิน
                  <ArrowRight className="h-4 w-4" />
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={submitting}
                  className="mt-5 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white shadow-md shadow-emerald-600/20 transition hover:bg-emerald-700 active:scale-[0.99] disabled:bg-slate-300"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      กำลังบันทึก...
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="h-4 w-4" />
                      บันทึกการรักษา & ออกใบเสร็จ
                    </>
                  )}
                </button>
              )}
            </div>
          </div>
        </aside>
      </div>
    </form>
  );
}