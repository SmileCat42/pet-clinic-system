import { Router } from "express";
import { prisma } from "../lib/prisma.js";
import type { AuthRequest } from "../middleware/auth.js";

const router = Router();

// GET /api/appointments - ดึงรายการนัดหมายทั้งหมด
router.get("/", async (_req, res) => {
  try {
    const appointments = await prisma.appointment.findMany({
      include: {
        pet: {
          include: {
            owner: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                phone: true,
              },
            },
          },
        },
        vet: {
          select: {
            id: true,
            fullName: true,
          },
        },
      },
      orderBy: { scheduledAt: "asc" },
    });

    res.json(appointments);
  } catch (error) {
    console.error("GET /appointments error:", error);
    res.status(500).json({ error: "ไม่สามารถโหลดข้อมูลนัดหมายได้" });
  }
});

// POST /api/appointments - สร้างนัดหมายใหม่
router.post("/", async (req: AuthRequest, res) => {
  try {
    const { petId, vetId, scheduledAt, appointmentDate, reason } = req.body;
    const dateValue = scheduledAt || appointmentDate;

    if (!petId || !dateValue || !reason) {
      return res
        .status(400)
        .json({ error: "กรุณาระบุสัตว์เลี้ยง วันเวลานัดหมาย และเหตุผลให้ครบถ้วน" });
    }

    const parsedDate = new Date(dateValue);
    if (Number.isNaN(parsedDate.getTime())) {
      return res.status(400).json({ error: "รูปแบบวันเวลานัดหมายไม่ถูกต้อง" });
    }

    const created = await prisma.appointment.create({
      data: {
        petId: Number(petId),
        vetId: vetId ? Number(vetId) : req.user?.id ?? null,
        scheduledAt: parsedDate,
        reason: String(reason).trim(),
        status: "PENDING",
      },
      include: {
        pet: {
          include: {
            owner: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                phone: true,
              },
            },
          },
        },
        vet: {
          select: {
            id: true,
            fullName: true,
          },
        },
      },
    });

    res.status(201).json(created);
  } catch (error) {
    console.error("POST /appointments error:", error);
    res.status(500).json({ error: "ไม่สามารถสร้างนัดหมายได้" });
  }
});

// PATCH /api/appointments/:id/status - อัปเดตสถานะนัดหมาย
router.patch("/:id/status", async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { status } = req.body;
    const allowed = ["PENDING", "CONFIRMED", "COMPLETED", "CANCELLED"];

    if (Number.isNaN(id)) {
      return res.status(400).json({ error: "รหัสนัดหมายไม่ถูกต้อง" });
    }

    if (!allowed.includes(status)) {
      return res.status(400).json({ error: "สถานะนัดหมายไม่ถูกต้อง" });
    }

    const updated = await prisma.appointment.update({
      where: { id },
      data: { status },
    });

    res.json(updated);
  } catch (error) {
    console.error("PATCH /appointments/:id/status error:", error);
    res.status(500).json({ error: "ไม่สามารถอัปเดตสถานะนัดหมายได้" });
  }
});

// DELETE /api/appointments/:id - ลบนัดหมาย
router.delete("/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (Number.isNaN(id)) {
      return res.status(400).json({ error: "รหัสนัดหมายไม่ถูกต้อง" });
    }

    await prisma.appointment.delete({ where: { id } });
    res.json({ message: "ลบนัดหมายเรียบร้อยแล้ว" });
  } catch (error) {
    console.error("DELETE /appointments/:id error:", error);
    res.status(500).json({ error: "ไม่สามารถลบนัดหมายได้" });
  }
});

export default router;