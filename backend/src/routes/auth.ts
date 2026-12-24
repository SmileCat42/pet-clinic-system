import { Router } from "express";
import crypto from "crypto";
import bcrypt from "bcryptjs";
import { prisma } from "../lib/prisma.js";
import { requireAuth, type AuthRequest } from "../middleware/auth.js";

const router = Router();
const SESSION_DAYS = 7;
const STAFF_INVITE_CODE = process.env.STAFF_INVITE_CODE || "STAFF2026";

// Helper ส่ง SMS ผ่าน ThaiBulkSMS (ใช้ค่า .env ชุดเดียวกับของลูกค้า)
async function sendStaffOtpSms(phone: string, otp: string) {
  const apiKey = process.env.THAIBULKSMS_API_KEY;
  const apiSecret = process.env.THAIBULKSMS_API_SECRET;
  const sender = process.env.THAIBULKSMS_SENDER || "Demo";

  if (!apiKey || !apiSecret) {
    console.log(`[DEV STAFF OTP] เบอร์ ${phone}: ${otp}`);
    return { mode: "dev" };
  }

  const authHeader = Buffer.from(`${apiKey}:${apiSecret}`).toString("base64");
  const body = new URLSearchParams({
    msisdn: phone.replace(/\D/g, ""),
    message: `รหัส OTP สำหรับรีเซ็ตรหัสผ่านพนักงาน DogTorCat Clinic คือ ${otp} (หมดอายุใน 5 นาที)`,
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
    console.error("ThaiBulkSMS Error (Staff):", errText);
    throw new Error("ส่ง SMS ไม่สำเร็จ กรุณาตรวจสอบเบอร์โทรศัพท์หรือเครดิต SMS");
  }

  return { mode: "sms" };
}

// POST /api/auth/register - สมัครบัญชีพนักงานใหม่
router.post("/register", async (req, res) => {
  try {
    const { fullName, username, password, role, phone, email, address, inviteCode } = req.body;
    const cleanFullName = (fullName || "").trim();
    const cleanUsername = (username || "").trim();
    const cleanInviteCode = (inviteCode || "").trim();
    const allowedRoles = ["STAFF", "VET"];
    const userRole = allowedRoles.includes(role) ? role : "STAFF";

    // ตรวจสอบรหัสยืนยันคลินิก (Invite Code)
    if (!cleanInviteCode || cleanInviteCode !== STAFF_INVITE_CODE) {
      return res.status(403).json({ error: "รหัสยืนยันคลินิก (Invite Code) ไม่ถูกต้อง" });
    }

    if (!cleanFullName || !cleanUsername || !password) {
      return res.status(400).json({ error: "กรุณากรอกข้อมูลให้ครบถ้วน" });
    }

    if (password.length < 6) {
      return res.status(400).json({ error: "รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร" });
    }

    const existingUser = await prisma.user.findUnique({
      where: { username: cleanUsername },
    });

    if (existingUser) {
      return res.status(409).json({ error: "ชื่อผู้ใช้นี้มีอยู่ในระบบแล้ว" });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const user = await prisma.user.create({
      data: {
        fullName: cleanFullName,
        username: cleanUsername,
        passwordHash,
        role: userRole,
        phone: phone ? String(phone).trim() : null,
        email: email ? String(email).trim() : null,
        address: address ? String(address).trim() : null,
        isActive: true,
      },
      select: {
        id: true,
        username: true,
        fullName: true,
        phone: true,
        email: true,
        address: true,
        role: true,
        isActive: true,
      },
    });

    res.status(201).json({
      message: "สมัครบัญชีพนักงานสำเร็จ",
      user,
    });
  } catch (error) {
    console.error("Register error:", error);
    res.status(500).json({ error: "เกิดข้อผิดพลาดในการสมัครบัญชีพนักงาน" });
  }
});

// POST /api/auth/login - เข้าสู่ระบบ
router.post("/login", async (req, res) => {
  try {
    const { username, password } = req.body;
    const cleanUsername = (username || "").trim();

    if (!cleanUsername || !password) {
      return res.status(400).json({ error: "กรุณากรอก username และ password" });
    }

    const user = await prisma.user.findUnique({ where: { username: cleanUsername } });
    if (!user || !user.isActive) {
      return res.status(401).json({ error: "ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง" });
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return res.status(401).json({ error: "ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง" });
    }

    // สร้าง Session token อายุ 7 วัน
    const token = crypto.randomUUID();
    const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);

    await prisma.session.create({
      data: {
        token,
        userId: user.id,
        expiresAt,
        userAgent: req.headers["user-agent"] || null,
        ipAddress: req.ip || null,
      },
    });

    res.json({
      token,
      user: {
        id: user.id,
        username: user.username,
        fullName: user.fullName,
        phone: user.phone,
        email: user.email,
        address: user.address,
        role: user.role,
      },
    });
  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({ error: "เกิดข้อผิดพลาดในการเข้าสู่ระบบ" });
  }
});

// POST /api/auth/forgot-password - พนักงานขอรหัส OTP ทาง SMS
router.post("/forgot-password", async (req, res) => {
  try {
    const identifier = String(req.body.username || req.body.phone || "").trim();
    if (!identifier) {
      return res.status(400).json({ error: "กรุณากรอก Username หรือเบอร์โทรศัพท์" });
    }

    const user = await prisma.user.findFirst({
      where: {
        OR: [{ username: identifier }, { phone: identifier }],
      },
    });

    if (!user) {
      return res.status(404).json({ error: "ไม่พบบัญชีพนักงานนี้ในระบบ" });
    }

    if (!user.phone) {
      return res.status(400).json({
        error: "บัญชีนี้ยังไม่ได้ผูกเบอร์โทรศัพท์ กรุณาติดต่อ Admin เพื่อรีเซ็ตรหัสผ่าน",
      });
    }

    const otp = String(Math.floor(100000 + Math.random() * 900000));
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000);

    await prisma.user.update({
      where: { id: user.id },
      data: {
        resetOtp: otp,
        resetOtpExpiresAt: expiresAt,
      },
    });

    const smsResult = await sendStaffOtpSms(user.phone, otp);

    res.json({
      message:
        smsResult.mode === "sms"
          ? `ส่งรหัส OTP ไปยังเบอร์ ${user.phone} เรียบร้อยแล้ว`
          : "สร้างรหัส OTP แล้ว (โหมดทดสอบ: ดูรหัสได้ใน Terminal ของ Backend)",
      phone: user.phone,
      mode: smsResult.mode,
    });
  } catch (error: any) {
    console.error("POST /auth/forgot-password error:", error);
    res.status(500).json({ error: error.message || "ไม่สามารถส่งรหัส OTP ได้" });
  }
});

// POST /api/auth/reset-password - พนักงานยืนยัน OTP และตั้งรหัสผ่านใหม่
router.post("/reset-password", async (req, res) => {
  try {
    const identifier = String(req.body.username || req.body.phone || "").trim();
    const otp = String(req.body.otp || "").trim();
    const newPassword = String(req.body.newPassword || "");

    if (!identifier || !otp || !newPassword) {
      return res.status(400).json({ error: "กรุณากรอกข้อมูล รหัส OTP และรหัสผ่านใหม่ให้ครบ" });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({ error: "รหัสผ่านใหม่ต้องมีอย่างน้อย 6 ตัวอักษร" });
    }

    const user = await prisma.user.findFirst({
      where: {
        OR: [{ username: identifier }, { phone: identifier }],
      },
    });

    if (!user || !user.resetOtp || !user.resetOtpExpiresAt) {
      return res.status(400).json({ error: "ไม่พบคำขอรีเซ็ตรหัสผ่าน กรุณาขอรหัส OTP ใหม่" });
    }

    if (new Date() > user.resetOtpExpiresAt) {
      return res.status(400).json({ error: "รหัส OTP หมดอายุแล้ว กรุณาขอรหัสใหม่" });
    }

    if (user.resetOtp !== otp) {
      return res.status(400).json({ error: "รหัส OTP ไม่ถูกต้อง" });
    }

    const passwordHash = await bcrypt.hash(newPassword, 10);

    await prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash,
        resetOtp: null,
        resetOtpExpiresAt: null,
      },
    });

    res.json({ message: "เปลี่ยนรหัสผ่านสำเร็จ! สามารถเข้าสู่ระบบได้เลย" });
  } catch (error) {
    console.error("POST /auth/reset-password error:", error);
    res.status(500).json({ error: "ไม่สามารถเปลี่ยนรหัสผ่านได้" });
  }
});

// GET /api/auth/me - ตรวจสอบผู้ใช้ปัจจุบันจาก Token
router.get("/me", requireAuth, (req: AuthRequest, res) => {
  res.json({ user: req.user });
});

// POST /api/auth/logout - ออกจากระบบ
router.post("/logout", requireAuth, async (req: AuthRequest, res) => {
  try {
    if (req.sessionToken) {
      await prisma.session.deleteMany({ where: { token: req.sessionToken } });
    }
    res.json({ message: "ออกจากระบบเรียบร้อยแล้ว" });
  } catch (error) {
    console.error("Logout error:", error);
    res.status(500).json({ error: "ไม่สามารถออกจากระบบได้" });
  }
});

// GET /api/auth/sessions - ดูรายการ Session ที่กำลังใช้งานอยู่ทั้งหมด
router.get("/sessions", requireAuth, async (req: AuthRequest, res) => {
  try {
    const sessions = await prisma.session.findMany({
      where: { expiresAt: { gt: new Date() } },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        token: true,
        userAgent: true,
        ipAddress: true,
        createdAt: true,
        expiresAt: true,
        user: {
          select: { id: true, fullName: true, username: true, role: true },
        },
      },
    });

    const data = sessions.map((s) => ({
      id: s.id,
      user: s.user,
      userAgent: s.userAgent,
      ipAddress: s.ipAddress,
      createdAt: s.createdAt,
      expiresAt: s.expiresAt,
      isCurrent: s.token === req.sessionToken,
    }));

    res.json(data);
  } catch (error) {
    console.error("Get sessions error:", error);
    res.status(500).json({ error: "ไม่สามารถดึงข้อมูล Session ได้" });
  }
});

// DELETE /api/auth/sessions/:id - ยกเลิก/บังคับออกจากระบบ Session ที่เลือก
router.delete("/sessions/:id", requireAuth, async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    await prisma.session.delete({ where: { id } });
    res.json({ message: "ลบ Session เรียบร้อยแล้ว" });
  } catch (error) {
    console.error("Delete session error:", error);
    res.status(500).json({ error: "ไม่สามารถลบ Session ได้" });
  }
});

export default router;