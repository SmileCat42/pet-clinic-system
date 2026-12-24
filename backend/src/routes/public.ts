import { Router } from "express";
import bcrypt from "bcryptjs";
import { prisma } from "../lib/prisma.js";

const router = Router();

// ช่วงเวลาเปิดให้จองนัดหมาย (ปรับแก้ได้ตามเวลาคลินิก)
const TIME_SLOTS = [
  "09:00",
  "10:00",
  "11:00",
  "13:00",
  "14:00",
  "15:00",
  "16:00",
  "17:00",
  "18:00",
  "19:00",
  "20:00",
];

// ช่วยตัด passwordHash และข้อมูล OTP ออกจาก object Owner ก่อนส่งกลับให้ Frontend
function sanitizeOwner(owner: any) {
  if (!owner) return null;
  const { passwordHash, resetOtp, resetOtpExpiresAt, ...safeOwner } = owner;
  return safeOwner;
}

// Helper ส่ง SMS ผ่าน ThaiBulkSMS API
async function sendOtpSms(phone: string, otp: string) {
  const apiKey = process.env.THAIBULKSMS_API_KEY;
  const apiSecret = process.env.THAIBULKSMS_API_SECRET;
  const sender = process.env.THAIBULKSMS_SENDER || "Demo";

  // ถ้ายังไม่ได้ตั้งค่า API Key ให้แสดงใน Terminal แทน (โหมดทดสอบ)
  if (!apiKey || !apiSecret) {
    console.log(`[DEV OTP] ส่งรหัส OTP ไปที่เบอร์ ${phone}: ${otp}`);
    return { mode: "dev" };
  }

  const authHeader = Buffer.from(`${apiKey}:${apiSecret}`).toString("base64");
  const body = new URLSearchParams({
    msisdn: phone.replace(/\D/g, ""), // เอาเฉพาะตัวเลข เช่น 0812345678
    message: `รหัส OTP สำหรับรีเซ็ตรหัสผ่าน DogTorCat Clinic คือ ${otp} (หมดอายุใน 5 นาที)`,
    sender,
    force: "standard",
  });

  const response = await fetch("https://api-v2.thaibulksms.com/sms", {
    method: "POST",
    headers: {
      Authorization: `Basic ${authHeader}`,
      "Content-Type": "application/x-www-form-urlencoded",
      Accept: "application/json",
    },
    body: body.toString(),
  });

  if (!response.ok) {
    const errText = await response.text();
    console.error("ThaiBulkSMS Error:", errText);
    throw new Error("ส่ง SMS ไม่สำเร็จ กรุณาตรวจสอบเบอร์โทรศัพท์หรือเครดิต SMS");
  }

  return { mode: "sms" };
}

// POST /api/public/register - ลูกค้าลงทะเบียนสมาชิกใหม่ (เฉพาะข้อมูลเจ้าของ + รหัสผ่าน)
router.post("/register", async (req, res) => {
  try {
    const {
      registerCode,
      firstName,
      lastName,
      phone,
      email,
      address,
      password,
    } = req.body;

    const validCode = process.env.CLINIC_REGISTER_CODE || "DOG2026";
    if (!registerCode || String(registerCode).trim() !== validCode) {
      return res.status(400).json({ error: "รหัสลงทะเบียนคลินิกไม่ถูกต้อง" });
    }

    if (!firstName || !lastName || !phone || !password) {
      return res.status(400).json({
        error: "กรุณากรอกชื่อ นามสกุล เบอร์โทรศัพท์ และรหัสผ่านให้ครบถ้วน",
      });
    }

    if (String(password).length < 6) {
      return res.status(400).json({
        error: "รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร",
      });
    }

    const cleanPhone = String(phone).trim();

    // เช็กว่าเบอร์โทรนี้เคยลงทะเบียนไว้หรือยัง
    const existingOwner = await prisma.owner.findUnique({
      where: { phone: cleanPhone },
      include: { pets: true },
    });

    if (existingOwner) {
      // กรณีมีข้อมูลเก่าที่พนักงานเคยคีย์ไว้ให้ แต่ยังไม่เคยตั้งรหัสผ่าน
      if (!existingOwner.passwordHash) {
        const passwordHash = await bcrypt.hash(String(password), 10);
        const updatedOwner = await prisma.owner.update({
          where: { id: existingOwner.id },
          data: {
            firstName: String(firstName).trim(),
            lastName: String(lastName).trim(),
            email: email ? String(email).trim() : existingOwner.email,
            address: address ? String(address).trim() : existingOwner.address,
            passwordHash,
          },
          include: { pets: true },
        });
        return res.status(200).json({ owner: sanitizeOwner(updatedOwner) });
      }

      return res.status(409).json({
        error: "เบอร์โทรศัพท์นี้ลงทะเบียนแล้ว กรุณาไปที่แท็บ 'เข้าสู่ระบบ'",
      });
    }

    const passwordHash = await bcrypt.hash(String(password), 10);

    const owner = await prisma.owner.create({
      data: {
        firstName: String(firstName).trim(),
        lastName: String(lastName).trim(),
        phone: cleanPhone,
        email: email ? String(email).trim() : null,
        address: address ? String(address).trim() : null,
        passwordHash,
      },
      include: { pets: true },
    });

    res.status(201).json({ owner: sanitizeOwner(owner) });
  } catch (error) {
    console.error("POST /public/register error:", error);
    res.status(500).json({ error: "ไม่สามารถลงทะเบียนได้ กรุณาลองใหม่อีกครั้ง" });
  }
});

// POST /api/public/login - ลูกค้าเก่าเข้าสู่ระบบด้วยเบอร์โทร + รหัสผ่าน
router.post("/login", async (req, res) => {
  try {
    const { phone, password } = req.body;
    const cleanPhone = String(phone || "").trim();

    if (!cleanPhone || !password) {
      return res.status(400).json({ error: "กรุณากรอกเบอร์โทรศัพท์และรหัสผ่าน" });
    }

    const owner = await prisma.owner.findUnique({
      where: { phone: cleanPhone },
      include: { pets: true },
    });

    if (!owner) {
      return res.status(401).json({ error: "ไม่พบเบอร์โทรศัพท์นี้ในระบบ" });
    }

    if (!owner.passwordHash) {
      return res.status(401).json({
        error: "บัญชีนี้ยังไม่เคยตั้งรหัสผ่าน กรุณาไปที่แท็บ 'ลงทะเบียนใหม่' เพื่อตั้งรหัสผ่าน",
      });
    }

    const isMatch = await bcrypt.compare(String(password), owner.passwordHash);
    if (!isMatch) {
      return res.status(401).json({ error: "เบอร์โทรศัพท์หรือรหัสผ่านไม่ถูกต้อง" });
    }

    res.json({ owner: sanitizeOwner(owner) });
  } catch (error) {
    console.error("POST /public/login error:", error);
    res.status(500).json({ error: "ไม่สามารถเข้าสู่ระบบได้ กรุณาลองใหม่อีกครั้ง" });
  }
});

// POST /api/public/forgot-password - ขอรหัส OTP ทาง SMS
router.post("/forgot-password", async (req, res) => {
  try {
    const cleanPhone = String(req.body.phone || "").trim();
    if (!cleanPhone) {
      return res.status(400).json({ error: "กรุณากรอกเบอร์โทรศัพท์" });
    }

    const owner = await prisma.owner.findUnique({
      where: { phone: cleanPhone },
    });

    if (!owner) {
      return res.status(404).json({ error: "ไม่พบเบอร์โทรศัพท์นี้ในระบบ" });
    }

    // สุ่ม OTP 6 หลัก และตั้งเวลาหมดอายุ 5 นาที
    const otp = String(Math.floor(100000 + Math.random() * 900000));
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000);

    await prisma.owner.update({
      where: { id: owner.id },
      data: {
        resetOtp: otp,
        resetOtpExpiresAt: expiresAt,
      },
    });

    const smsResult = await sendOtpSms(cleanPhone, otp);

    res.json({
      message:
        smsResult.mode === "sms"
          ? "ส่งรหัส OTP ไปยังเบอร์โทรศัพท์ของคุณเรียบร้อยแล้ว"
          : "สร้างรหัส OTP แล้ว (โหมดทดสอบ: ดูรหัสได้ใน Terminal ของ Backend)",
      mode: smsResult.mode,
    });
  } catch (error: any) {
    console.error("POST /public/forgot-password error:", error);
    res.status(500).json({ error: error.message || "ไม่สามารถส่งรหัส OTP ได้" });
  }
});

// POST /api/public/reset-password - ยืนยัน OTP และตั้งรหัสผ่านใหม่
router.post("/reset-password", async (req, res) => {
  try {
    const cleanPhone = String(req.body.phone || "").trim();
    const otp = String(req.body.otp || "").trim();
    const newPassword = String(req.body.newPassword || "");

    if (!cleanPhone || !otp || !newPassword) {
      return res.status(400).json({ error: "กรุณากรอกเบอร์โทร รหัส OTP และรหัสผ่านใหม่ให้ครบ" });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({ error: "รหัสผ่านใหม่ต้องมีอย่างน้อย 6 ตัวอักษร" });
    }

    const owner = await prisma.owner.findUnique({
      where: { phone: cleanPhone },
    });

    if (!owner || !owner.resetOtp || !owner.resetOtpExpiresAt) {
      return res.status(400).json({ error: "ไม่พบคำขอรีเซ็ตรหัสผ่าน กรุณาขอรหัส OTP ใหม่" });
    }

    if (new Date() > owner.resetOtpExpiresAt) {
      return res.status(400).json({ error: "รหัส OTP หมดอายุแล้ว กรุณาขอรหัสใหม่" });
    }

    if (owner.resetOtp !== otp) {
      return res.status(400).json({ error: "รหัส OTP ไม่ถูกต้อง" });
    }

    const passwordHash = await bcrypt.hash(newPassword, 10);

    await prisma.owner.update({
      where: { id: owner.id },
      data: {
        passwordHash,
        resetOtp: null,
        resetOtpExpiresAt: null,
      },
    });

    res.json({ message: "เปลี่ยนรหัสผ่านสำเร็จ! สามารถเข้าสู่ระบบด้วยรหัสผ่านใหม่ได้เลย" });
  } catch (error) {
    console.error("POST /public/reset-password error:", error);
    res.status(500).json({ error: "ไม่สามารถเปลี่ยนรหัสผ่านได้ กรุณาลองใหม่อีกครั้ง" });
  }
});

// POST /api/public/pets - ลูกค้าเพิ่มสัตว์เลี้ยงเพิ่มเติม
router.post("/pets", async (req, res) => {
  try {
    const { ownerId, name, species, breed, gender, birthDate, color, allergyNote } = req.body;

    if (!ownerId || !name || !species) {
      return res.status(400).json({ error: "กรุณาระบุชื่อสัตว์เลี้ยงและชนิดสัตว์" });
    }

    const pet = await prisma.pet.create({
      data: {
        ownerId: Number(ownerId),
        name: String(name).trim(),
        species: String(species).trim(),
        breed: breed ? String(breed).trim() : null,
        gender: gender || "UNKNOWN",
        birthDate: birthDate ? new Date(birthDate) : null,
        color: color ? String(color).trim() : null,
        allergyNote: allergyNote ? String(allergyNote).trim() : null,
      },
    });

    res.status(201).json(pet);
  } catch (error) {
    console.error("POST /public/pets error:", error);
    res.status(500).json({ error: "ไม่สามารถเพิ่มสัตว์เลี้ยงได้" });
  }
});

// GET /api/public/slots?date=YYYY-MM-DD - ดูช่วงเวลาว่างของวันที่เลือก
router.get("/slots", async (req, res) => {
  try {
    const dateStr = String(req.query.date || "");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
      return res.status(400).json({ error: "กรุณาระบุวันที่รูปแบบ YYYY-MM-DD" });
    }

    const start = new Date(`${dateStr}T00:00:00+07:00`);
    const end = new Date(`${dateStr}T23:59:59+07:00`);

    const appointments = await prisma.appointment.findMany({
      where: {
        scheduledAt: { gte: start, lte: end },
        status: { not: "CANCELLED" },
      },
      select: { scheduledAt: true },
    });

    const bookedTimes = new Set(
      appointments.map((a) => {
        const d = new Date(a.scheduledAt);
        return d.toLocaleTimeString("en-GB", {
          timeZone: "Asia/Bangkok",
          hour: "2-digit",
          minute: "2-digit",
          hour12: false,
        });
      })
    );

    const slots = TIME_SLOTS.map((time) => ({
      time,
      available: !bookedTimes.has(time),
    }));

    res.json({ date: dateStr, slots });
  } catch (error) {
    console.error("GET /public/slots error:", error);
    res.status(500).json({ error: "ไม่สามารถตรวจสอบคิวว่างได้" });
  }
});

// POST /api/public/appointments - ลูกค้ากดจองนัดหมายเอง
router.post("/appointments", async (req, res) => {
  try {
    const { petId, date, time, reason } = req.body;
    if (!petId || !date || !time || !reason) {
      return res.status(400).json({ error: "กรุณาเลือกสัตว์เลี้ยง วัน เวลา และอาการ/สาเหตุที่นัด" });
    }

    const scheduledAt = new Date(`${date}T${time}:00+07:00`);
    if (Number.isNaN(scheduledAt.getTime())) {
      return res.status(400).json({ error: "วันหรือเวลาไม่ถูกต้อง" });
    }

    // เช็กว่าคิวเวลานั้นถูกจองไปหรือยัง
    const existing = await prisma.appointment.findFirst({
      where: {
        scheduledAt,
        status: { not: "CANCELLED" },
      },
    });
    if (existing) {
      return res.status(409).json({ error: "ขออภัย เวลานี้มีผู้จองแล้ว กรุณาเลือกเวลาอื่น" });
    }

    const appointment = await prisma.appointment.create({
      data: {
        petId: Number(petId),
        scheduledAt,
        reason: String(reason).trim(),
        status: "PENDING",
      },
      include: { pet: true },
    });

    res.status(201).json(appointment);
  } catch (error) {
    console.error("POST /public/appointments error:", error);
    res.status(500).json({ error: "ไม่สามารถสร้างนัดหมายได้" });
  }
});

export default router;