import { Router } from "express";
import { prisma } from "../lib/prisma.js";

const router = Router();

// GET /api/owners - ดึงรายการเจ้าของทั้งหมด (รองรับค้นหา ?search=ชื่อ นามสกุล หรือเบอร์โทร)
router.get("/", async (req, res) => {
  try {
    const search = typeof req.query.search === "string" ? req.query.search.trim() : "";

    const owners = await prisma.owner.findMany({
      where: search
        ? {
            OR: [
              { firstName: { contains: search } },
              { lastName: { contains: search } },
              { phone: { contains: search } },
            ],
          }
        : undefined,
      include: {
        pets: { orderBy: { id: "asc" } },
      },
      orderBy: { id: "desc" },
    });

    res.json(owners);
  } catch (error) {
    console.error("Error fetching owners:", error);
    res.status(500).json({ error: "ไม่สามารถดึงข้อมูลเจ้าของสัตว์เลี้ยงได้" });
  }
});

// GET /api/owners/:id - ดึงข้อมูลเจ้าของรายคน พร้อมสัตว์เลี้ยงทั้งหมด
router.get("/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (Number.isNaN(id)) {
      return res.status(400).json({ error: "รหัสเจ้าของไม่ถูกต้อง" });
    }

    const owner = await prisma.owner.findUnique({
      where: { id },
      include: {
        pets: {
          include: {
            medicalRecords: { orderBy: { createdAt: "desc" } },
          },
        },
      },
    });

    if (!owner) {
      return res.status(404).json({ error: "ไม่พบข้อมูลเจ้าของสัตว์เลี้ยง" });
    }

    res.json(owner);
  } catch (error) {
    console.error("Error fetching owner:", error);
    res.status(500).json({ error: "ไม่สามารถดึงข้อมูลเจ้าของได้" });
  }
});

// POST /api/owners - เพิ่มข้อมูลเจ้าของใหม่
router.post("/", async (req, res) => {
  try {
    const { firstName, lastName, phone, email, address } = req.body;

    if (!firstName || !lastName || !phone) {
      return res.status(400).json({ error: "กรุณากรอกชื่อ, นามสกุล และเบอร์โทรศัพท์" });
    }

    const owner = await prisma.owner.create({
      data: {
        firstName,
        lastName,
        phone,
        email: email || null,
        address: address || null,
      },
    });

    res.status(201).json(owner);
  } catch (error: any) {
    if (error.code === "P2002") {
      return res.status(400).json({ error: "เบอร์โทรศัพท์นี้มีอยู่ในระบบแล้ว" });
    }
    console.error("Error creating owner:", error);
    res.status(500).json({ error: "ไม่สามารถเพิ่มข้อมูลเจ้าของได้" });
  }
});

// PUT /api/owners/:id - แก้ไขข้อมูลเจ้าของ
router.put("/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { firstName, lastName, phone, email, address } = req.body;

    if (Number.isNaN(id)) {
      return res.status(400).json({ error: "รหัสเจ้าของไม่ถูกต้อง" });
    }

    const owner = await prisma.owner.update({
      where: { id },
      data: {
        ...(firstName !== undefined && { firstName }),
        ...(lastName !== undefined && { lastName }),
        ...(phone !== undefined && { phone }),
        ...(email !== undefined && { email }),
        ...(address !== undefined && { address }),
      },
    });

    res.json(owner);
  } catch (error: any) {
    if (error.code === "P2025") {
      return res.status(404).json({ error: "ไม่พบข้อมูลเจ้าของที่ต้องการแก้ไข" });
    }
    if (error.code === "P2002") {
      return res.status(400).json({ error: "เบอร์โทรศัพท์นี้ซ้ำกับเจ้าของท่านอื่น" });
    }
    console.error("Error updating owner:", error);
    res.status(500).json({ error: "ไม่สามารถแก้ไขข้อมูลเจ้าของได้" });
  }
});

// DELETE /api/owners/:id - ลบข้อมูลเจ้าของ
router.delete("/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (Number.isNaN(id)) {
      return res.status(400).json({ error: "รหัสเจ้าของไม่ถูกต้อง" });
    }

    await prisma.owner.delete({ where: { id } });
    res.json({ message: "ลบข้อมูลเจ้าของเรียบร้อยแล้ว" });
  } catch (error: any) {
    if (error.code === "P2025") {
      return res.status(404).json({ error: "ไม่พบข้อมูลเจ้าของที่ต้องการลบ" });
    }
    if (error.code === "P2003") {
      return res.status(400).json({
        error: "ไม่สามารถลบได้ เนื่องจากมีข้อมูลสัตว์เลี้ยงหรือประวัติการรักษาผูกอยู่",
      });
    }
    console.error("Error deleting owner:", error);
    res.status(500).json({ error: "ไม่สามารถลบข้อมูลเจ้าของได้" });
  }
});

export default router;