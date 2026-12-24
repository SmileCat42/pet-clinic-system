import { Router } from "express";
import { prisma } from "../lib/prisma.js";

const router = Router();

// GET /api/medicines - ดึงรายการยาและบริการทั้งหมด (รองรับ ?search= และ ?category=)
router.get("/", async (req, res) => {
  try {
    const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
    const category =
      typeof req.query.category === "string" ? req.query.category.toUpperCase() : undefined;

    const medicines = await prisma.medicine.findMany({
      where: {
        ...(category ? { category: category as any } : {}),
        ...(search
          ? {
              OR: [
                { code: { contains: search } },
                { name: { contains: search } },
              ],
            }
          : {}),
      },
      orderBy: { code: "asc" },
    });

    res.json(medicines);
  } catch (error) {
    console.error("Error fetching medicines:", error);
    res.status(500).json({ error: "ไม่สามารถดึงข้อมูลรายการยาและบริการได้" });
  }
});

// GET /api/medicines/:id/batches - ดึงประวัติล็อตยาทั้งหมด (เรียงตาม FEFO: หมดอายุก่อนขึ้นก่อน)
router.get("/:id/batches", async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (Number.isNaN(id)) {
      return res.status(400).json({ error: "รหัสรายการไม่ถูกต้อง" });
    }

    const batches = await prisma.medicineBatch.findMany({
      where: { medicineId: id },
      orderBy: [
        { expireDate: "asc" },
        { receivedAt: "asc" },
      ],
    });

    res.json(batches);
  } catch (error) {
    console.error("Error fetching medicine batches:", error);
    res.status(500).json({ error: "ไม่สามารถดึงประวัติล็อตยาได้" });
  }
});

// GET /api/medicines/:id - ดึงรายละเอียดยา/บริการรายตัว (พร้อมล็อตที่ยังมีของเหลือ)
router.get("/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (Number.isNaN(id)) {
      return res.status(400).json({ error: "รหัสรายการไม่ถูกต้อง" });
    }

    const medicine = await prisma.medicine.findUnique({
      where: { id },
      include: {
        batches: {
          where: { qtyRemaining: { gt: 0 } },
          orderBy: [{ expireDate: "asc" }, { receivedAt: "asc" }],
        },
      },
    });
    if (!medicine) {
      return res.status(404).json({ error: "ไม่พบรายการยาหรือบริการที่ระบุ" });
    }

    res.json(medicine);
  } catch (error) {
    console.error("Error fetching medicine:", error);
    res.status(500).json({ error: "ไม่สามารถดึงข้อมูลรายการยาได้" });
  }
});

// POST /api/medicines - เพิ่มยาหรือบริการใหม่
router.post("/", async (req, res) => {
  try {
    const { code, name, category, unit, costPrice, sellPrice, stockQty, minStock, description } =
      req.body;

    if (!code || !name || !category || !unit || sellPrice === undefined) {
      return res.status(400).json({
        error: "กรุณาระบุ code, name, category, unit และ sellPrice ให้ครบถ้วน",
      });
    }

    const initialStock =
      stockQty !== undefined && stockQty !== null ? Number(stockQty) : null;
    const initialCost = costPrice !== undefined ? Number(costPrice) : 0;

    const medicine = await prisma.$transaction(async (tx) => {
      const created = await tx.medicine.create({
        data: {
          code: String(code).trim(),
          name: String(name).trim(),
          category,
          unit: String(unit).trim(),
          costPrice: initialCost,
          sellPrice: Number(sellPrice),
          stockQty: initialStock,
          minStock: minStock !== undefined && minStock !== null ? Number(minStock) : null,
          description: description || null,
        },
      });

      // ถ้าเป็นยาที่มีสต็อกตั้งต้น > 0 ให้สร้างล็อตแรกให้อัตโนมัติ
      if (initialStock !== null && initialStock > 0) {
        await tx.medicineBatch.create({
          data: {
            medicineId: created.id,
            lotNumber: `INIT-${created.code}`,
            costPrice: initialCost,
            qtyReceived: initialStock,
            qtyRemaining: initialStock,
            note: "สต็อกตั้งต้นเมื่อสร้างรายการ",
          },
        });
      }

      return created;
    });

    res.status(201).json(medicine);
  } catch (error: any) {
    if (error.code === "P2002") {
      return res.status(400).json({ error: "รหัสยา/บริการ (code) นี้มีอยู่ในระบบแล้ว" });
    }
    console.error("Error creating medicine:", error);
    res.status(500).json({ error: "ไม่สามารถเพิ่มรายการยาหรือบริการได้" });
  }
});

// POST /api/medicines/:id/restock - เติมสต็อกแบบแยกล็อต (LOT / ต้นทุนรอบใหม่ / วันหมดอายุ)
router.post("/:id/restock", async (req, res) => {
  try {
    const id = Number(req.params.id);
    const {
      quantity,
      costPrice,
      newSellPrice,
      lotNumber,
      expireDate,
      supplier,
      note,
    } = req.body;

    const qty = Number(quantity);
    if (Number.isNaN(id) || Number.isNaN(qty) || qty <= 0) {
      return res.status(400).json({ error: "กรุณาระบุจำนวน (quantity) ที่มากกว่า 0" });
    }

    const existing = await prisma.medicine.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ error: "ไม่พบรายการยาที่ระบุ" });
    }

    if (existing.stockQty === null) {
      return res.status(400).json({
        error: `"${existing.name}" เป็นรายการบริการที่ไม่ตัดสต็อก ไม่สามารถเติมสต็อกได้`,
      });
    }

    const currentStock = existing.stockQty;
    const batchCost =
      costPrice !== undefined && costPrice !== null && costPrice !== ""
        ? Number(costPrice)
        : Number(existing.costPrice);

    const result = await prisma.$transaction(async (tx) => {
      const batch = await tx.medicineBatch.create({
        data: {
          medicineId: id,
          lotNumber: lotNumber ? String(lotNumber).trim() : null,
          costPrice: batchCost,
          qtyReceived: qty,
          qtyRemaining: qty,
          expireDate: expireDate ? new Date(expireDate) : null,
          supplier: supplier ? String(supplier).trim() : null,
          note: note ? String(note).trim() : null,
        },
      });

      const updatedMedicine = await tx.medicine.update({
        where: { id },
        data: {
          stockQty: currentStock + qty,
          costPrice: batchCost, // อัปเดตต้นทุนล่าสุด
          ...(newSellPrice !== undefined && newSellPrice !== null && newSellPrice !== ""
            ? { sellPrice: Number(newSellPrice) }
            : {}),
        },
      });

      return { medicine: updatedMedicine, batch };
    });

    res.status(201).json(result);
  } catch (error) {
    console.error("Error restocking medicine:", error);
    res.status(500).json({ error: "ไม่สามารถรับเข้าล็อตยาได้" });
  }
});

// PUT /api/medicines/:id - แก้ไขข้อมูลยาหรือบริการ
router.put("/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (Number.isNaN(id)) {
      return res.status(400).json({ error: "รหัสรายการไม่ถูกต้อง" });
    }

    const { code, name, category, unit, costPrice, sellPrice, stockQty, minStock, description } =
      req.body;

    const medicine = await prisma.medicine.update({
      where: { id },
      data: {
        ...(code !== undefined && { code: String(code).trim() }),
        ...(name !== undefined && { name: String(name).trim() }),
        ...(category !== undefined && { category }),
        ...(unit !== undefined && { unit: String(unit).trim() }),
        ...(costPrice !== undefined && { costPrice: Number(costPrice) }),
        ...(sellPrice !== undefined && { sellPrice: Number(sellPrice) }),
        ...(stockQty !== undefined && {
          stockQty: stockQty === null ? null : Number(stockQty),
        }),
        ...(minStock !== undefined && {
          minStock: minStock === null ? null : Number(minStock),
        }),
        ...(description !== undefined && { description }),
      },
    });

    res.json(medicine);
  } catch (error: any) {
    if (error.code === "P2025") {
      return res.status(404).json({ error: "ไม่พบรายการยาหรือบริการที่ต้องการแก้ไข" });
    }
    if (error.code === "P2002") {
      return res.status(400).json({ error: "รหัสยา/บริการ (code) นี้ซ้ำกับรายการอื่น" });
    }
    console.error("Error updating medicine:", error);
    res.status(500).json({ error: "ไม่สามารถแก้ไขข้อมูลยาหรือบริการได้" });
  }
});

// PATCH /api/medicines/:id/stock - เติมหรือลดสต็อกยา (เช่น { amount: 50 } หรือ { amount: -5 })
router.patch("/:id/stock", async (req, res) => {
  try {
    const id = Number(req.params.id);
    const amount = Number(req.body.amount);

    if (Number.isNaN(id) || Number.isNaN(amount) || amount === 0) {
      return res.status(400).json({ error: "กรุณาระบุจำนวน (amount) ที่ต้องการเติมหรือปรับสต็อก" });
    }

    const existing = await prisma.medicine.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ error: "ไม่พบรายการยาที่ระบุ" });
    }

    if (existing.stockQty === null) {
      return res.status(400).json({
        error: `"${existing.name}" เป็นรายการบริการที่ไม่ตัดสต็อก ไม่สามารถเติมสต็อกได้`,
      });
    }

    const newStock = existing.stockQty + amount;
    if (newStock < 0) {
      return res.status(400).json({
        error: `สต็อกไม่สามารถติดลบได้ (คงเหลือปัจจุบัน ${existing.stockQty} ${existing.unit})`,
      });
    }

    const updated = await prisma.medicine.update({
      where: { id },
      data: { stockQty: newStock },
    });

    res.json(updated);
  } catch (error) {
    console.error("Error updating stock:", error);
    res.status(500).json({ error: "ไม่สามารถปรับปรุงสต็อกยาได้" });
  }
});

// DELETE /api/medicines/:id - ลบรายการยาหรือบริการ
router.delete("/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (Number.isNaN(id)) {
      return res.status(400).json({ error: "รหัสรายการไม่ถูกต้อง" });
    }

    await prisma.medicine.delete({ where: { id } });
    res.json({ message: "ลบรายการยา/บริการเรียบร้อยแล้ว" });
  } catch (error: any) {
    if (error.code === "P2025") {
      return res.status(404).json({ error: "ไม่พบรายการที่ต้องการลบ" });
    }
    if (error.code === "P2003") {
      return res.status(400).json({
        error: "ไม่สามารถลบได้ เนื่องจากรายการนี้ถูกใช้งานในประวัติการรักษาแล้ว",
      });
    }
    console.error("Error deleting medicine:", error);
    res.status(500).json({ error: "ไม่สามารถลบรายการยา/บริการได้" });
  }
});

export default router;