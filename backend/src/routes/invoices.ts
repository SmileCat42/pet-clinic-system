import { Router } from "express";
import { prisma } from "../lib/prisma.js";

const router = Router();

// GET /api/invoices - ดึงรายการใบเสร็จทั้งหมด (รองรับกรอง ?status=UNPAID หรือ PAID)
router.get("/", async (req, res) => {
  try {
    const status =
      typeof req.query.status === "string" ? req.query.status.toUpperCase() : undefined;

    const invoices = await prisma.invoice.findMany({
      where:
        status && ["UNPAID", "PAID", "CANCELLED"].includes(status)
          ? { paymentStatus: status as any }
          : undefined,
      include: {
        medicalRecord: {
          include: {
            pet: { include: { owner: true } },
            vet: { select: { id: true, fullName: true } },
            prescriptions: { include: { medicine: true } },
          },
        },
        cashier: { select: { id: true, fullName: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    res.json(invoices);
  } catch (error) {
    console.error("Error fetching invoices:", error);
    res.status(500).json({ error: "ไม่สามารถดึงรายการใบเสร็จได้" });
  }
});

// GET /api/invoices/:id - ดึงรายละเอียดใบเสร็จรายใบ (สำหรับพิมพ์ใบเสร็จ)
router.get("/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (Number.isNaN(id)) {
      return res.status(400).json({ error: "รหัสใบเสร็จไม่ถูกต้อง" });
    }

    const invoice = await prisma.invoice.findUnique({
      where: { id },
      include: {
        medicalRecord: {
          include: {
            pet: { include: { owner: true } },
            vet: { select: { id: true, fullName: true } },
            prescriptions: { include: { medicine: true } },
          },
        },
        cashier: { select: { id: true, fullName: true } },
      },
    });

    if (!invoice) {
      return res.status(404).json({ error: "ไม่พบใบเสร็จที่ระบุ" });
    }

    res.json(invoice);
  } catch (error) {
    console.error("Error fetching invoice:", error);
    res.status(500).json({ error: "ไม่สามารถดึงรายละเอียดใบเสร็จได้" });
  }
});

// PATCH /api/invoices/:id/pay - รับชำระเงินและอัปเดตสถานะเป็น PAID
router.patch("/:id/pay", async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (Number.isNaN(id)) {
      return res.status(400).json({ error: "รหัสใบเสร็จไม่ถูกต้อง" });
    }

    const { paymentMethod, cashierId, discount = 0, deposit = 0 } = req.body;

    if (!paymentMethod) {
      return res.status(400).json({
        error: "กรุณาระบุวิธีการชำระเงิน (paymentMethod เช่น CASH, TRANSFER, CREDIT_CARD)",
      });
    }

    const existing = await prisma.invoice.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ error: "ไม่พบใบเสร็จที่ระบุ" });
    }

    if (existing.paymentStatus === "PAID") {
      return res.status(400).json({ error: "ใบเสร็จนี้ชำระเงินเรียบร้อยแล้ว" });
    }

    const total = Number(existing.totalAmount);
    const discountNum = Number(discount) || 0;
    const depositNum = Number(deposit) || 0;
    const netAmount = Math.max(0, total - discountNum);

    const updated = await prisma.invoice.update({
      where: { id },
      data: {
        discount: discountNum,
        deposit: depositNum,
        netAmount,
        balanceDue: 0,
        paymentStatus: "PAID",
        paymentMethod,
        cashierId: cashierId ? Number(cashierId) : null,
        paidAt: new Date(),
      },
      include: {
        medicalRecord: {
          include: {
            pet: { include: { owner: true } },
            prescriptions: { include: { medicine: true } },
          },
        },
        cashier: { select: { id: true, fullName: true } },
      },
    });

    res.json(updated);
  } catch (error) {
    console.error("Error paying invoice:", error);
    res.status(500).json({ error: "ไม่สามารถบันทึกการชำระเงินได้" });
  }
});

export default router;