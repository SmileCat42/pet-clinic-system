import { Router } from "express";
import { prisma } from "../lib/prisma.js";

const router = Router();

// GET /api/treatments - ดึงประวัติการรักษาทั้งหมด (พร้อมยาและใบเสร็จ)
router.get("/", async (req, res) => {
  try {
    const records = await prisma.medicalRecord.findMany({
      include: {
        pet: { include: { owner: true } },
        vet: { select: { id: true, fullName: true, role: true } },
        prescriptions: { include: { medicine: true } },
        invoice: true,
      },
      orderBy: { createdAt: "desc" },
    });
    res.json(records);
  } catch (error) {
    console.error("Error fetching treatments:", error);
    res.status(500).json({ error: "ไม่สามารถดึงประวัติการรักษาได้" });
  }
});

// POST /api/treatments - บันทึกการรักษา + ตัดสต็อกยา + ออกใบเสร็จ
router.post("/", async (req, res) => {
  try {
    const {
      petId,
      vetId,
      appointmentId,
      weightKg,
      temperatureC,
      symptoms,
      diagnosis,
      treatmentNote,
      labNote,
      items, // [{ medicineId: number, quantity: number, dosageNote?: string }]
    } = req.body;

    if (!petId || !vetId || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        error: "กรุณาระบุ petId, vetId และรายการยา/บริการ (items) อย่างน้อย 1 รายการ",
      });
    }

    const result = await prisma.$transaction(async (tx) => {
      let totalAmount = 0;
      const prescriptionData: {
        medicineId: number;
        quantity: number;
        unitPrice: number;
        dosageNote?: string;
      }[] = [];

      // 1. ตรวจสอบรายการยา/บริการ และตัดสต็อกเฉพาะรายการที่มี stockQty
      for (const item of items) {
        const med = await tx.medicine.findUnique({
          where: { id: Number(item.medicineId) },
        });

        if (!med) {
          throw new Error(`ไม่พบรายการยา/บริการ รหัส ${item.medicineId}`);
        }

        const qty = Number(item.quantity);

        // ถ้ามี stockQty (ไม่เป็น null) แปลว่าต้องตัดสต็อก
        if (med.stockQty !== null) {
          if (med.stockQty < qty) {
            throw new Error(
              `สต็อกไม่พอสำหรับ "${med.name}" (คงเหลือ ${med.stockQty} ${med.unit})`
            );
          }

          await tx.medicine.update({
            where: { id: med.id },
            data: { stockQty: { decrement: qty } },
          });
        }

        const unitPrice = Number(med.sellPrice);
        totalAmount += unitPrice * qty;

        prescriptionData.push({
          medicineId: med.id,
          quantity: qty,
          unitPrice,
          dosageNote: item.dosageNote || undefined,
        });
      }

      // 2. สร้าง MedicalRecord + Prescription
      const medicalRecord = await tx.medicalRecord.create({
        data: {
          petId: Number(petId),
          vetId: Number(vetId),
          appointmentId: appointmentId ? Number(appointmentId) : null,
          weightKg: weightKg !== undefined && weightKg !== null ? Number(weightKg) : null,
          temperatureC:
            temperatureC !== undefined && temperatureC !== null
              ? Number(temperatureC)
              : null,
          symptoms,
          diagnosis,
          treatmentNote: treatmentNote || null,
          labNote: labNote || null,
          prescriptions: {
            create: prescriptionData,
          },
        },
        include: {
          prescriptions: { include: { medicine: true } },
        },
      });

      // 3. สร้าง Invoice
      const invoiceNumber = `RC${Date.now().toString().slice(-6)}`;

      const invoice = await tx.invoice.create({
        data: {
          invoiceNumber,
          medicalRecordId: medicalRecord.id,
          totalAmount,
          netAmount: totalAmount,
          balanceDue: totalAmount,
          paymentStatus: "UNPAID",
        },
      });

      return { medicalRecord, invoice };
    });

    res.status(201).json(result);
  } catch (error: any) {
    console.error("Create treatment error:", error);
    res.status(400).json({ error: error.message || "บันทึกการรักษาไม่สำเร็จ" });
  }
});

export default router;