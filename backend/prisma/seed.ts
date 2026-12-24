import "dotenv/config";
import { PrismaClient, Role, Gender, MedicineCategory } from "@prisma/client";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import bcrypt from "bcryptjs";

const adapter = new PrismaMariaDb(process.env.DATABASE_URL!);
const prisma = new PrismaClient({ adapter });
async function main() {
  console.log("Seeding DogTorCat database...");

  // 1. บัญชีผู้ใช้งานตัวอย่าง (รหัสผ่านทดสอบ: 123456)
  const passwordHash = await bcrypt.hash("123456", 10);

  await prisma.user.upsert({
    where: { username: "admin" },
    update: {},
    create: {
      username: "admin",
      passwordHash,
      fullName: "แอดมิน ระบบ",
      phone: "0800000001",
      role: Role.ADMIN,
    },
  });

  await prisma.user.upsert({
    where: { username: "vet01" },
    update: {},
    create: {
      username: "vet01",
      passwordHash,
      fullName: "น.สพ. สมชาย ใจดี",
      phone: "0800000002",
      role: Role.VET,
    },
  });

  await prisma.user.upsert({
    where: { username: "staff01" },
    update: {},
    create: {
      username: "staff01",
      passwordHash,
      fullName: "สมหญิง ต้อนรับ",
      phone: "0800000003",
      role: Role.STAFF,
    },
  });

  // 2. รายการยา & ค่าบริการ (Oral/Injection/Topical มีสต็อก, Lab/Other เป็น null)
  const medicines = [
    {
      code: "MED-001",
      name: "ฆ่าเชื้อ (ยากิน)",
      category: MedicineCategory.ORAL,
      unit: "เม็ด",
      costPrice: 5.0,
      sellPrice: 15.0,
      stockQty: 100,
      minStock: 20,
      description: "ยาปฏิชีวนะชนิดเม็ดสำหรับสัตว์เลี้ยง",
    },
    {
      code: "MED-002",
      name: "ฆ่าเชื้อ (ยาฉีด)",
      category: MedicineCategory.INJECTION,
      unit: "เข็ม",
      costPrice: 35.0,
      sellPrice: 120.0,
      stockQty: 30,
      minStock: 10,
      description: "ยาปฏิชีวนะชนิดฉีดใช้รักษาที่คลินิก",
    },
    {
      code: "MED-003",
      name: "ยาหยอดเห็บหมัด",
      category: MedicineCategory.TOPICAL,
      unit: "หลอด",
      costPrice: 80.0,
      sellPrice: 200.0,
      stockQty: 15,
      minStock: 5,
      description: "ยาหยอดหลังป้องกันเห็บหมัด",
    },
    {
      code: "LAB-001",
      name: "ตรวจเลือด (CBC)",
      category: MedicineCategory.LAB,
      unit: "ครั้ง",
      costPrice: 150.0,
      sellPrice: 350.0,
      stockQty: null,
      minStock: null,
      description: "ค่าบริการตรวจความสมบูรณ์ของเม็ดเลือด (ไม่ตัดสต็อก)",
    },
    {
      code: "LAB-002",
      name: "X-ray",
      category: MedicineCategory.LAB,
      unit: "ครั้ง",
      costPrice: 200.0,
      sellPrice: 500.0,
      stockQty: null,
      minStock: null,
      description: "ค่าบริการเอกซเรย์ (ไม่ตัดสต็อก)",
    },
    {
      code: "SRV-001",
      name: "Doctor fee",
      category: MedicineCategory.OTHER,
      unit: "ครั้ง",
      costPrice: 0.0,
      sellPrice: 200.0,
      stockQty: null,
      minStock: null,
      description: "ค่าธรรมเนียมสัตวแพทย์ (ไม่ตัดสต็อก)",
    },
  ];

  for (const med of medicines) {
    await prisma.medicine.upsert({
      where: { code: med.code },
      update: {},
      create: med,
    });
  }

  // 3. เจ้าของและสัตว์เลี้ยงตัวอย่าง
  const owner = await prisma.owner.upsert({
    where: { phone: "0891234567" },
    update: {},
    create: {
      firstName: "กิตติ",
      lastName: "รักสัตว์",
      phone: "0891234567",
      email: "kitti@example.com",
      address: "123 ถ.รามอินทรา กทม.",
    },
  });

  const existingPets = await prisma.pet.findMany({ where: { ownerId: owner.id } });
  if (existingPets.length === 0) {
    await prisma.pet.createMany({
      data: [
        {
          ownerId: owner.id,
          name: "โมจิ",
          species: "สุนัข",
          breed: "ปอมเมอเรเนียน",
          gender: Gender.FEMALE,
          color: "ขาว",
        },
        {
          ownerId: owner.id,
          name: "ถุงทอง",
          species: "แมว",
          breed: "สกอตติชโฟลด์",
          gender: Gender.MALE,
          color: "ส้ม",
        },
      ],
    });
  }

  console.log("Seeding completed successfully!");
}

main()
  .catch((e) => {
    console.error("Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });