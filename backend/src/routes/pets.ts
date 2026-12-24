import { Router } from "express";
import { prisma } from "../lib/prisma.js";


const router = Router();

// GET /api/pets - ดึงรายการสัตว์เลี้ยงทั้งหมด (กรองตาม ?ownerId= หรือ ?search=ชื่อสัตว์เลี้ยง)
router.get("/", async (req, res) => {
  try {
    const ownerId = req.query.ownerId ? Number(req.query.ownerId) : undefined;
    const search = typeof req.query.search === "string" ? req.query.search.trim() : "";

    const pets = await prisma.pet.findMany({
      where: {
        ...(ownerId && !Number.isNaN(ownerId) ? { ownerId } : {}),
        ...(search ? { name: { contains: search } } : {}),
      },
      include: {
        owner: true,
      },
      orderBy: { id: "desc" },
    });

    res.json(pets);
  } catch (error) {
    console.error("Error fetching pets:", error);
    res.status(500).json({ error: "ไม่สามารถดึงข้อมูลสัตว์เลี้ยงได้" });
  }
});

// GET /api/pets/:id - ดึงข้อมูลสัตว์เลี้ยงรายตัว พร้อมประวัติการรักษา
router.get("/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (Number.isNaN(id)) {
      return res.status(400).json({ error: "รหัสสัตว์เลี้ยงไม่ถูกต้อง" });
    }

    const pet = await prisma.pet.findUnique({
      where: { id },
      include: {
        owner: true,
        medicalRecords: {
          include: {
            vet: { select: { id: true, fullName: true } },
            prescriptions: { include: { medicine: true } },
            invoice: true,
          },
          orderBy: { createdAt: "desc" },
        },
      },
    });

    if (!pet) {
      return res.status(404).json({ error: "ไม่พบข้อมูลสัตว์เลี้ยง" });
    }

    res.json(pet);
  } catch (error) {
    console.error("Error fetching pet:", error);
    res.status(500).json({ error: "ไม่สามารถดึงข้อมูลสัตว์เลี้ยงได้" });
  }
});

// POST /api/pets - เพิ่มสัตว์เลี้ยงใหม่
router.post("/", async (req, res) => {
  try {
    const { ownerId, name, species, breed, gender, birthDate, color, allergyNote } = req.body;

    if (!ownerId || !name || !species) {
      return res.status(400).json({
        error: "กรุณาระบุ ownerId, ชื่อสัตว์เลี้ยง (name) และชนิด (species)",
      });
    }

    const pet = await prisma.pet.create({
      data: {
        ownerId: Number(ownerId),
        name,
        species,
        breed: breed || null,
        gender: gender || "UNKNOWN",
        birthDate: birthDate ? new Date(birthDate) : null,
        color: color || null,
        allergyNote: allergyNote || null,
      },
      include: { owner: true },
    });

    res.status(201).json(pet);
  } catch (error: any) {
    if (error.code === "P2003") {
      return res.status(400).json({ error: "ไม่พบ ownerId ที่ระบุในระบบ" });
    }
    console.error("Error creating pet:", error);
    res.status(500).json({ error: "ไม่สามารถเพิ่มข้อมูลสัตว์เลี้ยงได้" });
  }
});

// PUT /api/pets/:id - แก้ไขข้อมูลสัตว์เลี้ยง
router.put("/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { name, species, breed, gender, birthDate, color, allergyNote } = req.body;

    if (Number.isNaN(id)) {
      return res.status(400).json({ error: "รหัสสัตว์เลี้ยงไม่ถูกต้อง" });
    }

    const pet = await prisma.pet.update({
      where: { id },
      data: {
        ...(name !== undefined && { name }),
        ...(species !== undefined && { species }),
        ...(breed !== undefined && { breed }),
        ...(gender !== undefined && { gender }),
        ...(birthDate !== undefined && {
          birthDate: birthDate ? new Date(birthDate) : null,
        }),
        ...(color !== undefined && { color }),
        ...(allergyNote !== undefined && { allergyNote }),
      },
      include: { owner: true },
    });

    res.json(pet);
  } catch (error: any) {
    if (error.code === "P2025") {
      return res.status(404).json({ error: "ไม่พบข้อมูลสัตว์เลี้ยงที่ต้องการแก้ไข" });
    }
    console.error("Error updating pet:", error);
    res.status(500).json({ error: "ไม่สามารถแก้ไขข้อมูลสัตว์เลี้ยงได้" });
  }
});

// DELETE /api/pets/:id - ลบข้อมูลสัตว์เลี้ยง
router.delete("/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (Number.isNaN(id)) {
      return res.status(400).json({ error: "รหัสสัตว์เลี้ยงไม่ถูกต้อง" });
    }

    await prisma.pet.delete({ where: { id } });
    res.json({ message: "ลบข้อมูลสัตว์เลี้ยงเรียบร้อยแล้ว" });
  } catch (error: any) {
    if (error.code === "P2025") {
      return res.status(404).json({ error: "ไม่พบข้อมูลสัตว์เลี้ยงที่ต้องการลบ" });
    }
    if (error.code === "P2003") {
      return res.status(400).json({
        error: "ไม่สามารถลบได้ เนื่องจากมีประวัติการรักษาผูกอยู่",
      });
    }
    console.error("Error deleting pet:", error);
    res.status(500).json({ error: "ไม่สามารถลบข้อมูลสัตว์เลี้ยงได้" });
  }
});

export default router;