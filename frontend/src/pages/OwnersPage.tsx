import { useEffect, useState } from "react";
import {
  Users,
  PawPrint,
  AlertTriangle,
  Search,
  Plus,
  Phone,
  Mail,
  MapPin,
  X,
  Loader2,
  Dog,
  Cat,
  Rabbit,
  CheckCircle2,
  Pencil,
  Trash2,
  QrCode,
  Stethoscope,
  CalendarDays,
  History,
  Pill,
  FlaskConical,
  FileText,
  Weight,
  Thermometer,
} from "lucide-react";
import { api } from "../lib/api";
import ClinicQrModal from "../components/ClinicQrModal";

interface OwnersPageProps {
  onQuickTreat?: (petId: number) => void;
  onQuickAppoint?: (petId: number) => void;
}

interface Pet {
  id: number;
  ownerId: number;
  name: string;
  species: string;
  breed?: string | null;
  gender: string;
  birthDate?: string | null;
  color?: string | null;
  allergyNote?: string | null;
}

interface Owner {
  id: number;
  firstName: string;
  lastName: string;
  phone: string;
  email?: string | null;
  address?: string | null;
  pets: Pet[];
}

interface MedicalRecordItem {
  id: number;
  petId: number;
  createdAt?: string;
  visitDate?: string;
  weightKg?: number | null;
  temperatureC?: number | null;
  symptoms?: string | null;
  diagnosis?: string | null;
  treatmentNote?: string | null;
  labNote?: string | null;
  nextFollowUp?: string | null;
  vet?: { fullName?: string } | null;
  prescriptions?: {
    id: number;
    quantity: number;
    dosageNote?: string | null;
    medicine?: { name: string; unit: string } | null;
  }[];
  items?: {
    id?: number;
    quantity: number;
    dosageNote?: string | null;
    medicine?: { name: string; unit: string } | null;
  }[];
}

function getAvatarInitial(name?: string): string {
  if (!name) return "O";
  const trimmed = name.trim();
  const withoutLeadingVowel = trimmed.replace(/^[เแโไใ]+/, "");
  return (withoutLeadingVowel.charAt(0) || trimmed.charAt(0) || "O").toUpperCase();
}

function calcAge(birthDate?: string | null): string {
  if (!birthDate) return "";
  const birth = new Date(birthDate);
  if (Number.isNaN(birth.getTime())) return "";

  const now = new Date();
  let years = now.getFullYear() - birth.getFullYear();
  let months = now.getMonth() - birth.getMonth();

  if (now.getDate() < birth.getDate()) months -= 1;
  if (months < 0) {
    years -= 1;
    months += 12;
  }

  if (years < 0) return "";
  if (years === 0 && months === 0) return "น้อยกว่า 1 เดือน";
  if (years === 0) return `${months} เดือน`;
  if (months === 0) return `${years} ปี`;
  return `${years} ปี ${months} เดือน`;
}

function toDateInputValue(dateStr?: string | null): string {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString().slice(0, 10);
}

const getPetStyle = (species: string) => {
  if (species.includes("สุนัข") || species.includes("หมา")) {
    return {
      bg: "bg-sky-50 border-sky-200/80 text-sky-900",
      iconBg: "bg-sky-100 text-sky-600",
      Icon: Dog,
    };
  }
  if (species.includes("แมว")) {
    return {
      bg: "bg-amber-50 border-amber-200/80 text-amber-900",
      iconBg: "bg-amber-100 text-amber-600",
      Icon: Cat,
    };
  }
  if (species.includes("กระต่าย")) {
    return {
      bg: "bg-pink-50 border-pink-200/80 text-pink-900",
      iconBg: "bg-pink-100 text-pink-600",
      Icon: Rabbit,
    };
  }
  return {
    bg: "bg-slate-50 border-slate-200 text-slate-800",
    iconBg: "bg-slate-200/80 text-slate-600",
    Icon: PawPrint,
  };
};

const getGenderLabel = (gender: string) => {
  if (gender === "MALE") return "ผู้";
  if (gender === "FEMALE") return "เมีย";
  return "";
};

const emptyOwnerForm = {
  firstName: "",
  lastName: "",
  phone: "",
  email: "",
  address: "",
};

const emptyPetForm = {
  name: "",
  species: "สุนัข",
  breed: "",
  gender: "UNKNOWN",
  birthDate: "",
  color: "",
  allergyNote: "",
};

export default function OwnersPage({
  onQuickTreat,
  onQuickAppoint,
}: OwnersPageProps) {
  const [owners, setOwners] = useState<Owner[]>([]);
  const [search, setSearch] = useState("");
  const [filterAllergyOnly, setFilterAllergyOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Modal แสดง QR Code ให้ลูกค้าสแกน
  const [showQrModal, setShowQrModal] = useState(false);

  // Modal เพิ่ม/แก้ไขเจ้าของ
  const [showOwnerModal, setShowOwnerModal] = useState(false);
  const [editingOwner, setEditingOwner] = useState<Owner | null>(null);
  const [submittingOwner, setSubmittingOwner] = useState(false);
  const [ownerForm, setOwnerForm] = useState(emptyOwnerForm);

  // ฟอร์มเพิ่มสัตว์เลี้ยง (Inline)
  const [addingPetForOwnerId, setAddingPetForOwnerId] = useState<number | null>(null);
  const [submittingPet, setSubmittingPet] = useState(false);
  const [petForm, setPetForm] = useState(emptyPetForm);

  // Modal แก้ไขสัตว์เลี้ยง
  const [editingPet, setEditingPet] = useState<Pet | null>(null);
  const [submittingEditPet, setSubmittingEditPet] = useState(false);
  const [editPetForm, setEditPetForm] = useState(emptyPetForm);

  // Modal ประวัติการรักษา
  const [historyPet, setHistoryPet] = useState<Pet | null>(null);
  const [historyRecords, setHistoryRecords] = useState<MedicalRecordItem[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  const loadOwners = async (keyword = search) => {
    setLoading(true);
    setError("");
    try {
      const data = await api.getOwners(keyword.trim() || undefined);
      setOwners(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOwners("");
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    loadOwners(search);
  };

  // --- History Handler ---
  const openPetHistory = async (pet: Pet) => {
    setHistoryPet(pet);
    setLoadingHistory(true);
    setHistoryRecords([]);
    try {
      const allTreatments: MedicalRecordItem[] = await api.getTreatments();
      const filtered = allTreatments.filter((t) => Number(t.petId) === pet.id);
      setHistoryRecords(filtered);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoadingHistory(false);
    }
  };

  // --- Owner Handlers ---
  const openCreateOwnerModal = () => {
    setEditingOwner(null);
    setOwnerForm(emptyOwnerForm);
    setError("");
    setShowOwnerModal(true);
  };

  const openEditOwnerModal = (owner: Owner) => {
    setEditingOwner(owner);
    setOwnerForm({
      firstName: owner.firstName,
      lastName: owner.lastName,
      phone: owner.phone,
      email: owner.email || "",
      address: owner.address || "",
    });
    setError("");
    setShowOwnerModal(true);
  };

  const handleSaveOwner = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmittingOwner(true);
    try {
      const payload = {
        firstName: ownerForm.firstName.trim(),
        lastName: ownerForm.lastName.trim(),
        phone: ownerForm.phone.trim(),
        email: ownerForm.email.trim() || undefined,
        address: ownerForm.address.trim() || undefined,
      };

      if (editingOwner) {
        await api.updateOwner(editingOwner.id, payload);
      } else {
        await api.createOwner(payload);
      }

      setOwnerForm(emptyOwnerForm);
      setEditingOwner(null);
      setShowOwnerModal(false);
      await loadOwners();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSubmittingOwner(false);
    }
  };

  const handleDeleteOwner = async (owner: Owner) => {
    const ok = window.confirm(
      `ต้องการลบข้อมูลเจ้าของ "${owner.firstName} ${owner.lastName}" และสัตว์เลี้ยงทั้งหมดของรายนี้ใช่หรือไม่?`
    );
    if (!ok) return;

    setError("");
    try {
      await api.deleteOwner(owner.id);
      await loadOwners();
    } catch (err: any) {
      setError(err.message);
    }
  };

  // --- Pet Handlers ---
  const handleCreatePet = async (e: React.FormEvent, ownerId: number) => {
    e.preventDefault();
    setError("");
    setSubmittingPet(true);
    try {
      await api.createPet({
        ownerId,
        name: petForm.name.trim(),
        species: petForm.species.trim(),
        breed: petForm.breed.trim() || undefined,
        gender: petForm.gender,
        birthDate: petForm.birthDate || undefined,
        color: petForm.color.trim() || undefined,
        allergyNote: petForm.allergyNote.trim() || undefined,
      });
      setPetForm(emptyPetForm);
      setAddingPetForOwnerId(null);
      await loadOwners();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSubmittingPet(false);
    }
  };

  const openEditPetModal = (pet: Pet) => {
    setEditingPet(pet);
    setEditPetForm({
      name: pet.name,
      species: pet.species,
      breed: pet.breed || "",
      gender: pet.gender || "UNKNOWN",
      birthDate: toDateInputValue(pet.birthDate),
      color: pet.color || "",
      allergyNote: pet.allergyNote || "",
    });
    setError("");
  };

  const handleUpdatePet = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPet) return;
    setError("");
    setSubmittingEditPet(true);
    try {
      await api.updatePet(editingPet.id, {
        name: editPetForm.name.trim(),
        species: editPetForm.species.trim(),
        breed: editPetForm.breed.trim() || undefined,
        gender: editPetForm.gender,
        birthDate: editPetForm.birthDate || null,
        color: editPetForm.color.trim() || undefined,
        allergyNote: editPetForm.allergyNote.trim() || undefined,
      });
      setEditingPet(null);
      await loadOwners();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSubmittingEditPet(false);
    }
  };

  const handleDeletePet = async (pet: Pet) => {
    const ok = window.confirm(`ต้องการลบข้อมูลสัตว์เลี้ยง "${pet.name}" ใช่หรือไม่?`);
    if (!ok) return;

    setError("");
    try {
      await api.deletePet(pet.id);
      await loadOwners();
    } catch (err: any) {
      setError(err.message);
    }
  };

  // สรุปสถิติ
  const totalOwners = owners.length;
  const totalPets = owners.reduce((sum, o) => sum + o.pets.length, 0);
  const allergyPets = owners.reduce(
    (sum, o) =>
      sum + o.pets.filter((p) => p.allergyNote && p.allergyNote.trim() !== "").length,
    0
  );

  // กรองรายการตามสถานะแพ้ยา (ถ้ากดการ์ดด้านบน)
  const displayedOwners = filterAllergyOnly
    ? owners.filter((o) =>
        o.pets.some((p) => p.allergyNote && p.allergyNote.trim() !== "")
      )
    : owners;

  return (
    <div className="space-y-6">
      {/* Quick Stats Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="flex items-center gap-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
            <Users className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">เจ้าของทั้งหมด</p>
            <p className="text-2xl font-bold tabular-nums text-slate-900">
              {totalOwners.toLocaleString()}{" "}
              <span className="text-xs font-normal text-slate-400">ราย</span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-sky-50 text-sky-600">
            <PawPrint className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">สัตว์เลี้ยงในระบบ</p>
            <p className="text-2xl font-bold tabular-nums text-slate-900">
              {totalPets.toLocaleString()}{" "}
              <span className="text-xs font-normal text-slate-400">ตัว</span>
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setFilterAllergyOnly((v) => !v)}
          className={`flex w-full cursor-pointer items-center gap-4 rounded-2xl border p-5 text-left shadow-sm transition ${
            filterAllergyOnly
              ? "border-red-400 bg-red-50/70 ring-2 ring-red-200"
              : "border-slate-200/80 bg-white hover:border-red-200"
          }`}
        >
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-red-50 text-red-500">
            <AlertTriangle className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">
              มีประวัติแพ้ยา {filterAllergyOnly ? "(กำลังกรอง)" : ""}
            </p>
            <p className="text-2xl font-bold tabular-nums text-slate-900">
              {allergyPets.toLocaleString()}{" "}
              <span className="text-xs font-normal text-slate-400">ตัว</span>
            </p>
          </div>
        </button>
      </div>

      {/* แถบค้นหา + ปุ่ม QR Code + ปุ่มเพิ่มเจ้าของใหม่ */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <form onSubmit={handleSearch} className="flex flex-1 items-center gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              placeholder="ค้นหาชื่อ, นามสกุล หรือเบอร์โทร..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-800 shadow-sm transition focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-500/10"
            />
          </div>
          <button
            type="submit"
            className="cursor-pointer rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50"
          >
            ค้นหา
          </button>
          {(search || filterAllergyOnly) && (
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setFilterAllergyOnly(false);
                loadOwners("");
              }}
              className="cursor-pointer rounded-xl border border-slate-200 bg-slate-100 px-3.5 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-200"
            >
              ล้าง
            </button>
          )}
        </form>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => setShowQrModal(true)}
            className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50"
          >
            <QrCode className="h-4 w-4 text-blue-600" />
            QR Code
          </button>

          <button
            onClick={openCreateOwnerModal}
            className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-blue-600/20 transition hover:bg-blue-700 active:scale-[0.99]"
          >
            <Plus className="h-4 w-4" />
            เพิ่มเจ้าของใหม่
          </button>
        </div>
      </div>

      {/* Alert Error */}
      {error && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* รายการเจ้าของ */}
      {loading ? (
        <div className="flex flex-col items-center justify-center gap-3 py-16 text-slate-500">
          <Loader2 className="h-7 w-7 animate-spin text-blue-600" />
          <span className="text-sm font-medium">
            กำลังโหลดข้อมูลเจ้าของและสัตว์เลี้ยง...
          </span>
        </div>
      ) : displayedOwners.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white p-14 text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
            <Users className="h-6 w-6" />
          </div>
          <h3 className="text-base font-semibold text-slate-800">
            {filterAllergyOnly
              ? "ไม่พบเจ้าของที่มีสัตว์เลี้ยงแพ้ยา"
              : "ยังไม่มีข้อมูลเจ้าของสัตว์เลี้ยง"}
          </h3>
          <p className="mt-1 text-sm text-slate-500">
            {filterAllergyOnly
              ? "กดปุ่ม \"ล้าง\" หรือคลิกที่การ์ดมีประวัติแพ้ยาอีกครั้งเพื่อดูทั้งหมด"
              : "กดปุ่ม \"+ เพิ่มเจ้าของใหม่\" เพื่อเริ่มบันทึกข้อมูลลูกค้าคนแรก"}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {displayedOwners.map((owner) => {
            const initial = getAvatarInitial(owner.firstName);
            const isAddingPet = addingPetForOwnerId === owner.id;
            return (
              <div
                key={owner.id}
                className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm transition hover:border-slate-300"
              >
                {/* Header เจ้าของ */}
                <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-start sm:justify-between">
                  <div className="flex items-start gap-3.5">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-slate-800 to-slate-900 text-base font-bold text-white shadow-sm">
                      {initial}
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-base font-bold text-slate-900">
                        {owner.firstName} {owner.lastName}
                      </h3>
                      <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                        <span className="inline-flex items-center gap-1.5">
                          <Phone className="h-3.5 w-3.5 text-slate-400" />
                          {owner.phone}
                        </span>
                        {owner.email && (
                          <span className="inline-flex items-center gap-1.5">
                            <Mail className="h-3.5 w-3.5 text-slate-400" />
                            {owner.email}
                          </span>
                        )}
                      </div>
                      {owner.address && (
                        <div className="mt-1 inline-flex items-center gap-1.5 text-xs text-slate-400">
                          <MapPin className="h-3.5 w-3.5 shrink-0" />
                          <span>{owner.address}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* ปุ่มจัดการเจ้าของ */}
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openEditOwnerModal(owner)}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50"
                      title="แก้ไขข้อมูลเจ้าของ"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      แก้ไข
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteOwner(owner)}
                      className="inline-flex cursor-pointer items-center justify-center rounded-xl border border-red-200 bg-red-50 p-2 text-red-600 transition hover:bg-red-100"
                      title="ลบข้อมูลเจ้าของ"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setAddingPetForOwnerId(isAddingPet ? null : owner.id)
                      }
                      className={`inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                        isAddingPet
                          ? "border border-slate-200 bg-slate-100 text-slate-600 hover:bg-slate-200"
                          : "bg-slate-900 text-white shadow-sm hover:bg-slate-800"
                      }`}
                    >
                      {isAddingPet ? (
                        <>
                          <X className="h-3.5 w-3.5" />
                          ยกเลิก
                        </>
                      ) : (
                        <>
                          <Plus className="h-3.5 w-3.5" />
                          เพิ่มสัตว์เลี้ยง
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* ฟอร์มเพิ่มสัตว์เลี้ยง (Inline Slide) */}
                {isAddingPet && (
                  <form
                    onSubmit={(e) => handleCreatePet(e, owner.id)}
                    className="space-y-3 border-t border-blue-100 bg-blue-50/50 p-5"
                  >
                    <div className="text-xs font-bold text-blue-900">
                      เพิ่มสัตว์เลี้ยงใหม่ให้คุณ {owner.firstName}
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                      <input
                        placeholder="ชื่อสัตว์เลี้ยง *"
                        value={petForm.name}
                        onChange={(e) =>
                          setPetForm({ ...petForm, name: e.target.value })
                        }
                        required
                        className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                      />
                      <select
                        value={petForm.species}
                        onChange={(e) =>
                          setPetForm({ ...petForm, species: e.target.value })
                        }
                        className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                      >
                        <option value="สุนัข">สุนัข</option>
                        <option value="แมว">แมว</option>
                        <option value="กระต่าย">กระต่าย</option>
                        <option value="อื่นๆ">อื่นๆ</option>
                      </select>
                      <input
                        placeholder="สายพันธุ์ (เช่น ปอมเมอเรเนียน)"
                        value={petForm.breed}
                        onChange={(e) =>
                          setPetForm({ ...petForm, breed: e.target.value })
                        }
                        className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                      />
                      <select
                        value={petForm.gender}
                        onChange={(e) =>
                          setPetForm({ ...petForm, gender: e.target.value })
                        }
                        className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                      >
                        <option value="UNKNOWN">ไม่ระบุเพศ</option>
                        <option value="MALE">เพศผู้</option>
                        <option value="FEMALE">เพศเมีย</option>
                      </select>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                      <div>
                        <label className="mb-1 block text-[11px] font-medium text-slate-600">
                          วันเกิด{" "}
                          {petForm.birthDate && (
                            <span className="font-semibold text-blue-600">
                              ({calcAge(petForm.birthDate)})
                            </span>
                          )}
                        </label>
                        <input
                          type="date"
                          max={new Date().toISOString().slice(0, 10)}
                          value={petForm.birthDate}
                          onChange={(e) =>
                            setPetForm({ ...petForm, birthDate: e.target.value })
                          }
                          className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                        />
                      </div>

                      <div>
                        <label className="mb-1 block text-[11px] font-medium text-slate-600">
                          สี / ลักษณะเด่น
                        </label>
                        <input
                          placeholder="เช่น ขาว-น้ำตาล"
                          value={petForm.color}
                          onChange={(e) =>
                            setPetForm({ ...petForm, color: e.target.value })
                          }
                          className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                        />
                      </div>

                      <div className="sm:col-span-2 lg:col-span-2">
                        <label className="mb-1 block text-[11px] font-medium text-slate-600">
                          ประวัติการแพ้ยา (ถ้ามี)
                        </label>
                        <div className="flex gap-2">
                          <input
                            placeholder="เช่น แพ้ยา Amoxicillin"
                            value={petForm.allergyNote}
                            onChange={(e) =>
                              setPetForm({ ...petForm, allergyNote: e.target.value })
                            }
                            className="w-full min-w-0 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                          />
                          <button
                            type="submit"
                            disabled={submittingPet}
                            className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:bg-slate-300"
                          >
                            {submittingPet ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <CheckCircle2 className="h-3.5 w-3.5" />
                            )}
                            บันทึกสัตว์เลี้ยง
                          </button>
                        </div>
                      </div>
                    </div>
                  </form>
                )}

                {/* รายชื่อสัตว์เลี้ยง */}
                <div className="border-t border-slate-100 bg-slate-50/50 px-5 py-3.5">
                  <div className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                    <PawPrint className="h-3.5 w-3.5" />
                    สัตว์เลี้ยง ({owner.pets.length})
                  </div>
                  {owner.pets.length === 0 ? (
                    <p className="text-xs text-slate-400">ยังไม่มีข้อมูลสัตว์เลี้ยง</p>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {owner.pets.map((pet) => {
                        const { bg, iconBg, Icon } = getPetStyle(pet.species);
                        const genderLabel = getGenderLabel(pet.gender);
                        const ageText = calcAge(pet.birthDate);
                        return (
                          <div
                            key={pet.id}
                            className={`flex flex-wrap items-center gap-2.5 rounded-xl border px-3 py-2 text-xs ${bg}`}
                          >
                            <button
                              type="button"
                              onClick={() => openPetHistory(pet)}
                              className="flex cursor-pointer items-center gap-2.5 text-left transition hover:opacity-80"
                              title="คลิกเพื่อดูประวัติการรักษา"
                            >
                              <div
                                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${iconBg}`}
                              >
                                <Icon className="h-4 w-4" />
                              </div>
                              <div>
                                <div className="flex items-center gap-1.5 font-bold underline-offset-2 hover:underline">
                                  <span>{pet.name}</span>
                                  {genderLabel && (
                                    <span className="rounded bg-white/70 px-1.5 py-0.5 text-[10px] font-medium text-slate-600 no-underline">
                                      {genderLabel}
                                    </span>
                                  )}
                                </div>
                                <div className="text-[11px] opacity-80">
                                  {pet.species}
                                  {pet.breed ? ` • ${pet.breed}` : ""}
                                  {pet.color ? ` • สี${pet.color}` : ""}
                                  {ageText ? ` • อายุ ${ageText}` : ""}
                                </div>
                              </div>
                            </button>

                            {pet.allergyNote && (
                              <span className="inline-flex items-center gap-1 rounded-lg bg-red-100 px-2 py-1 text-[10px] font-semibold text-red-700">
                                <AlertTriangle className="h-3 w-3" />
                                แพ้: {pet.allergyNote}
                              </span>
                            )}

                            {/* ปุ่มลัด & จัดการสัตว์เลี้ยง */}
                            <div className="ml-auto flex items-center gap-1 border-l border-current/15 pl-2">
                              <button
                                type="button"
                                onClick={() => openPetHistory(pet)}
                                className="cursor-pointer rounded-lg bg-white/80 p-1 text-slate-600 transition hover:bg-white hover:text-indigo-600"
                                title="ดูประวัติการรักษา"
                              >
                                <History className="h-3.5 w-3.5" />
                              </button>
                              {onQuickTreat && (
                                <button
                                  type="button"
                                  onClick={() => onQuickTreat(pet.id)}
                                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-blue-600 px-2 py-1 text-[10px] font-semibold text-white transition hover:bg-blue-700"
                                  title="ส่งตรวจ / บันทึกการรักษา"
                                >
                                  <Stethoscope className="h-3 w-3" />
                                  รักษา
                                </button>
                              )}
                              {onQuickAppoint && (
                                <button
                                  type="button"
                                  onClick={() => onQuickAppoint(pet.id)}
                                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-white/90 px-2 py-1 text-[10px] font-semibold text-slate-700 transition hover:bg-white hover:text-blue-600"
                                  title="จองนัดหมาย"
                                >
                                  <CalendarDays className="h-3 w-3" />
                                  นัด
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => openEditPetModal(pet)}
                                className="cursor-pointer rounded-lg bg-white/80 p-1 text-slate-600 transition hover:bg-white hover:text-blue-600"
                                title="แก้ไขข้อมูลสัตว์เลี้ยง"
                              >
                                <Pencil className="h-3 w-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeletePet(pet)}
                                className="cursor-pointer rounded-lg bg-white/80 p-1 text-red-500 transition hover:bg-red-50 hover:text-red-700"
                                title="ลบสัตว์เลี้ยง"
                              >
                                <Trash2 className="h-3 w-3" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal เพิ่ม / แก้ไขเจ้าของ */}
      {showOwnerModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs"
          onClick={() => setShowOwnerModal(false)}
        >
          <div
            className="w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                  <Users className="h-4.5 w-4.5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    {editingOwner
                      ? "แก้ไขข้อมูลเจ้าของสัตว์เลี้ยง"
                      : "เพิ่มเจ้าของสัตว์เลี้ยงใหม่"}
                  </h3>
                  <p className="text-xs text-slate-500">
                    กรอกข้อมูลติดต่อสำหรับลงทะเบียนและออกใบเสร็จ
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowOwnerModal(false)}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveOwner} className="space-y-4 p-6">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    ชื่อ <span className="text-red-500">*</span>
                  </label>
                  <input
                    placeholder="เช่น กิตติ"
                    value={ownerForm.firstName}
                    onChange={(e) =>
                      setOwnerForm({ ...ownerForm, firstName: e.target.value })
                    }
                    required
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-500/10"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    นามสกุล <span className="text-red-500">*</span>
                  </label>
                  <input
                    placeholder="เช่น รักสัตว์"
                    value={ownerForm.lastName}
                    onChange={(e) =>
                      setOwnerForm({ ...ownerForm, lastName: e.target.value })
                    }
                    required
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-500/10"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    เบอร์โทรศัพท์ <span className="text-red-500">*</span>
                  </label>
                  <input
                    placeholder="เช่น 0891234567"
                    value={ownerForm.phone}
                    onChange={(e) =>
                      setOwnerForm({ ...ownerForm, phone: e.target.value })
                    }
                    required
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-500/10"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    อีเมล (ไม่บังคับ)
                  </label>
                  <input
                    type="email"
                    placeholder="เช่น kitti@example.com"
                    value={ownerForm.email}
                    onChange={(e) =>
                      setOwnerForm({ ...ownerForm, email: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-500/10"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  ที่อยู่ (แสดงบนใบเสร็จ)
                </label>
                <textarea
                  rows={2}
                  placeholder="กรอกที่อยู่สำหรับออกใบเสร็จ..."
                  value={ownerForm.address}
                  onChange={(e) =>
                    setOwnerForm({ ...ownerForm, address: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-500/10"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setShowOwnerModal(false)}
                  className="cursor-pointer rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  disabled={submittingOwner}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-blue-600/20 transition hover:bg-blue-700 disabled:bg-slate-300"
                >
                  {submittingOwner ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <CheckCircle2 className="h-4 w-4" />
                  )}
                  {editingOwner ? "บันทึกการแก้ไข" : "บันทึกเจ้าของใหม่"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal แก้ไขสัตว์เลี้ยง */}
      {editingPet && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs"
          onClick={() => setEditingPet(null)}
        >
          <div
            className="w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
                  <PawPrint className="h-4.5 w-4.5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    แก้ไขข้อมูลสัตว์เลี้ยง: {editingPet.name}
                  </h3>
                  <p className="text-xs text-slate-500">
                    อัปเดตวันเกิด สีขน สายพันธุ์ หรือประวัติแพ้ยา
                  </p>
                </div>
              </div>
              <button
                onClick={() => setEditingPet(null)}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleUpdatePet} className="space-y-4 p-6">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    ชื่อสัตว์เลี้ยง <span className="text-red-500">*</span>
                  </label>
                  <input
                    value={editPetForm.name}
                    onChange={(e) =>
                      setEditPetForm({ ...editPetForm, name: e.target.value })
                    }
                    required
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-500/10"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    ชนิดสัตว์ <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={editPetForm.species}
                    onChange={(e) =>
                      setEditPetForm({ ...editPetForm, species: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-500/10"
                  >
                    <option value="สุนัข">สุนัข</option>
                    <option value="แมว">แมว</option>
                    <option value="กระต่าย">กระต่าย</option>
                    <option value="อื่นๆ">อื่นๆ</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    สายพันธุ์
                  </label>
                  <input
                    placeholder="เช่น ปอมเมอเรเนียน"
                    value={editPetForm.breed}
                    onChange={(e) =>
                      setEditPetForm({ ...editPetForm, breed: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-500/10"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    เพศ
                  </label>
                  <select
                    value={editPetForm.gender}
                    onChange={(e) =>
                      setEditPetForm({ ...editPetForm, gender: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-500/10"
                  >
                    <option value="UNKNOWN">ไม่ระบุเพศ</option>
                    <option value="MALE">เพศผู้</option>
                    <option value="FEMALE">เพศเมีย</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    วันเกิด{" "}
                    {editPetForm.birthDate && (
                      <span className="font-semibold text-blue-600">
                        ({calcAge(editPetForm.birthDate)})
                      </span>
                    )}
                  </label>
                  <input
                    type="date"
                    max={new Date().toISOString().slice(0, 10)}
                    value={editPetForm.birthDate}
                    onChange={(e) =>
                      setEditPetForm({ ...editPetForm, birthDate: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-500/10"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    สี / ลักษณะเด่น
                  </label>
                  <input
                    placeholder="เช่น ขาว-น้ำตาล"
                    value={editPetForm.color}
                    onChange={(e) =>
                      setEditPetForm({ ...editPetForm, color: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-500/10"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  ประวัติการแพ้ยา (ถ้ามี)
                </label>
                <input
                  placeholder="เช่น แพ้ยา Amoxicillin"
                  value={editPetForm.allergyNote}
                  onChange={(e) =>
                    setEditPetForm({ ...editPetForm, allergyNote: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-500/10"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setEditingPet(null)}
                  className="cursor-pointer rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  disabled={submittingEditPet}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-blue-600/20 transition hover:bg-blue-700 disabled:bg-slate-300"
                >
                  {submittingEditPet ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <CheckCircle2 className="h-4 w-4" />
                  )}
                  บันทึกการแก้ไข
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal ประวัติการรักษา (Medical History Timeline) */}
      {historyPet && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs"
          onClick={() => setHistoryPet(null)}
        >
          <div
            className="flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                  <History className="h-4.5 w-4.5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    ประวัติการรักษา: {historyPet.name}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {historyPet.species}
                    {historyPet.breed ? ` • ${historyPet.breed}` : ""}
                    {historyPet.allergyNote
                      ? ` • แพ้ยา: ${historyPet.allergyNote}`
                      : ""}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setHistoryPet(null)}
                className="cursor-pointer rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6">
              {loadingHistory ? (
                <div className="flex flex-col items-center justify-center gap-2 py-12 text-slate-500">
                  <Loader2 className="h-6 w-6 animate-spin text-blue-600" />
                  <span className="text-xs">กำลังโหลดประวัติการรักษา...</span>
                </div>
              ) : historyRecords.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 py-12 text-center">
                  <Stethoscope className="mx-auto mb-2 h-8 w-8 text-slate-300" />
                  <p className="text-sm font-medium text-slate-600">
                    ยังไม่มีประวัติการรักษา
                  </p>
                  {onQuickTreat && (
                    <button
                      type="button"
                      onClick={() => {
                        const id = historyPet.id;
                        setHistoryPet(null);
                        onQuickTreat(id);
                      }}
                      className="mt-3 inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                    >
                      <Stethoscope className="h-3.5 w-3.5" />
                      เริ่มบันทึกการรักษาครั้งแรก
                    </button>
                  )}
                </div>
              ) : (
                <div className="relative space-y-5 border-l-2 border-slate-200 pl-5">
                  {historyRecords.map((rec) => {
                    const dateVal = rec.visitDate || rec.createdAt;
                    const meds = rec.prescriptions || rec.items || [];
                    return (
                      <div key={rec.id} className="relative">
                        <span className="absolute -left-[27px] top-1.5 h-3 w-3 rounded-full border-2 border-white bg-blue-600 ring-2 ring-blue-100" />
                        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-xs">
                          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/70 pb-2">
                            <span className="font-bold text-slate-900">
                              {dateVal
                                ? new Date(dateVal).toLocaleDateString("th-TH", {
                                    dateStyle: "medium",
                                  })
                                : "ไม่ระบุวันที่"}
                            </span>
                            <div className="flex items-center gap-3 text-[11px] text-slate-500">
                              {rec.weightKg != null && (
                                <span className="inline-flex items-center gap-1">
                                  <Weight className="h-3 w-3" /> {rec.weightKg} กก.
                                </span>
                              )}
                              {rec.temperatureC != null && (
                                <span className="inline-flex items-center gap-1">
                                  <Thermometer className="h-3 w-3" /> {rec.temperatureC} °C
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="mt-2.5 space-y-1.5 text-slate-700">
                            {rec.symptoms && (
                              <p>
                                <span className="font-semibold text-slate-900">อาการ:</span>{" "}
                                {rec.symptoms}
                              </p>
                            )}
                            {rec.diagnosis && (
                              <p>
                                <span className="font-semibold text-slate-900">วินิจฉัย:</span>{" "}
                                {rec.diagnosis}
                              </p>
                            )}
                            {rec.treatmentNote && (
                              <p className="inline-flex items-start gap-1">
                                <FileText className="mt-0.5 h-3 w-3 shrink-0 text-slate-400" />
                                <span>{rec.treatmentNote}</span>
                              </p>
                            )}
                            {rec.labNote && (
                              <p className="inline-flex items-start gap-1 text-indigo-700">
                                <FlaskConical className="mt-0.5 h-3 w-3 shrink-0" />
                                <span>Lab: {rec.labNote}</span>
                              </p>
                            )}
                          </div>

                          {meds.length > 0 && (
                            <div className="mt-3 rounded-lg border border-slate-200 bg-white p-2.5">
                              <div className="mb-1.5 flex items-center gap-1 text-[11px] font-semibold text-slate-500">
                                <Pill className="h-3 w-3" /> รายการยา / บริการ
                              </div>
                              <ul className="space-y-1">
                                {meds.map((m, idx) => (
                                  <li key={idx} className="flex justify-between gap-2 text-[11px]">
                                    <span className="font-medium text-slate-800">
                                      {m.medicine?.name || "รายการ"}
                                      {m.dosageNote ? ` (${m.dosageNote})` : ""}
                                    </span>
                                    <span className="shrink-0 text-slate-500">
                                      × {m.quantity} {m.medicine?.unit || ""}
                                    </span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}

                          {rec.nextFollowUp && (
                            <div className="mt-2.5 inline-flex items-center gap-1.5 rounded-lg bg-blue-50 px-2.5 py-1 text-[11px] font-semibold text-blue-700">
                              <CalendarDays className="h-3 w-3" />
                              นัดติดตาม:{" "}
                              {new Date(rec.nextFollowUp).toLocaleDateString("th-TH", {
                                dateStyle: "medium",
                              })}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal QR Code สำหรับให้ลูกค้าสแกน */}
      <ClinicQrModal
        open={showQrModal}
        onClose={() => setShowQrModal(false)}
        registerCode="DOG2026"
      />
    </div>
  );
}