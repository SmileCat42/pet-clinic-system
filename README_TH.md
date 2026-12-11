# DogTorCat

**ระบบบริหารจัดการคลินิกสัตวแพทย์ (Veterinary Clinic Management System)**

โครงงานพัฒนาระบบบริหารจัดการคลินิกสัตวแพทย์ เป็นส่วนหนึ่งของรายวิชา Software Engineering โดยมีเป้าหมายเพื่อพัฒนาระบบที่ช่วยสนับสนุนการดำเนินงานภายในคลินิกสัตวแพทย์

## เทคโนโลยีที่ใช้ (Technologies)

### Frontend
- React
- Vite
- Tailwind CSS v4
- React Router
- Lucide React

### Backend
- Node.js
- Express.js
- Prisma ORM
- REST API

### Database
- MySQL 8.4

### Version Control
- Git
- GitHub

## โครงสร้างโปรเจกต์ (Project Structure)

```text
DogTorCat/
├── backend/       # ส่วนเซิร์ฟเวอร์และ API
├── database/      # เอกสารเกี่ยวกับฐานข้อมูล
├── docs/          # เอกสารประกอบการพัฒนาระบบ
├── frontend/      # ส่วนติดต่อผู้ใช้งาน
├── .gitignore
└── README.md
```

## สิ่งที่ต้องติดตั้งก่อนเริ่มใช้งาน (Prerequisites)

โปรดติดตั้งโปรแกรมต่อไปนี้ให้เรียบร้อยก่อนเริ่มต้น

- Node.js เวอร์ชัน 24.x
- MySQL เวอร์ชัน 8.4
- Git
- Visual Studio Code (แนะนำ)

## วิธีติดตั้งและเริ่มต้นใช้งาน (Getting Started)

### 1. ดาวน์โหลดโปรเจกต์ (Clone Repository)

เปิด Command Prompt (CMD) แล้วใช้คำสั่งต่อไปนี้

```cmd
git clone -b develop https://github.com/SmileCat42/pet-clinic-system.git
cd pet-clinic-system
```

คำสั่งนี้จะดาวน์โหลดโปรเจกต์จาก GitHub โดยใช้ Branch `develop` ซึ่งเป็น Branch หลักสำหรับการพัฒนาร่วมกันของทีม

### 2. สร้างฐานข้อมูล (Create Database)

เปิด MySQL แล้วสร้างฐานข้อมูลสำหรับโปรเจกต์ด้วยคำสั่ง

```sql
CREATE DATABASE dogtorcat;
```

### 3. ติดตั้ง Backend

เปิด Terminal ที่โฟลเดอร์หลักของโปรเจกต์ แล้วเข้าไปยังโฟลเดอร์ Backend

```cmd
cd backend
```

ติดตั้ง Dependencies ที่จำเป็น

```cmd
npm install
```

สร้างไฟล์สำหรับตั้งค่าการเชื่อมต่อฐานข้อมูล

```cmd
copy .env.example .env
```

เปิดไฟล์ `backend/.env` แล้วแก้ไขข้อมูลให้ตรงกับ MySQL ในเครื่องของตนเอง

```env
PORT=5000
CLIENT_URL=http://localhost:5173

DATABASE_URL="mysql://root:YOUR_PASSWORD@localhost:3306/dogtorcat"

DATABASE_HOST=localhost
DATABASE_PORT=3306
DATABASE_USER=root
DATABASE_PASSWORD=YOUR_PASSWORD
DATABASE_NAME=dogtorcat
```

เปลี่ยน `YOUR_PASSWORD` ให้เป็นรหัสผ่าน MySQL ของตนเอง

จากนั้นเริ่มต้นเซิร์ฟเวอร์ Backend

```cmd
npm run dev
```

เมื่อเซิร์ฟเวอร์ทำงานแล้ว สามารถตรวจสอบได้จาก URL ต่อไปนี้

- Backend API: `http://localhost:5000`
- Health Check: `http://localhost:5000/api/health`

หากระบบทำงานปกติ จะได้รับข้อความยืนยันว่า API กำลังทำงานอยู่

### 4. ติดตั้ง Frontend

เปิด Terminal อีกหน้าต่างหนึ่ง โดยเริ่มจากโฟลเดอร์หลักของโปรเจกต์ แล้วเข้าไปยังโฟลเดอร์ Frontend

```cmd
cd frontend
```

ติดตั้ง Dependencies

```cmd
npm install
```

เริ่มต้นเซิร์ฟเวอร์สำหรับ Frontend

```cmd
npm run dev
```

เปิดเว็บไซต์ผ่าน Browser ที่

`http://localhost:5173`

**หมายเหตุ:** ต้องเปิด Terminal สำหรับ Backend และ Frontend แยกกัน โดยให้ทั้งสองส่วนทำงานพร้อมกัน

## คำสั่งที่ใช้ในการพัฒนา (Development Commands)

### Frontend

ใช้คำสั่งเหล่านี้ภายในโฟลเดอร์ `frontend`

| คำสั่ง | รายละเอียด |
|---|---|
| `npm run dev` | เริ่มต้นเซิร์ฟเวอร์สำหรับพัฒนา |
| `npm run build` | สร้างไฟล์สำหรับใช้งานจริง (Production Build) |
| `npm run lint` | ตรวจสอบคุณภาพและรูปแบบของโค้ดด้วย ESLint |
| `npm run preview` | ทดลองแสดงผลไฟล์ Production Build |

### Backend

ใช้คำสั่งเหล่านี้ภายในโฟลเดอร์ `backend`

| คำสั่ง | รายละเอียด |
|---|---|
| `npm run dev` | เริ่มต้นเซิร์ฟเวอร์ Backend พร้อมตรวจจับการเปลี่ยนแปลงของไฟล์ |
| `npm start` | เริ่มต้นเซิร์ฟเวอร์ Backend โดยไม่ใช้ Watch Mode |

## ข้อควรทราบในการพัฒนา (Important Notes)

- ห้ามนำไฟล์ `.env` ขึ้น GitHub เนื่องจากมีข้อมูลการตั้งค่าและรหัสผ่านส่วนตัว
- ใช้ไฟล์ `.env.example` เป็นต้นแบบสำหรับสร้างไฟล์ `.env` บนเครื่องของตนเอง
- ห้าม Commit โฟลเดอร์ `node_modules`, ไฟล์ Prisma Client ที่ Generate แล้ว หรือไฟล์ Build Output
- ต้องเปิดใช้งาน Frontend และ Backend ใน Terminal แยกกัน
- ใช้ Branch `develop` สำหรับการพัฒนาร่วมกันของทีม
- ควรปรึกษาและตกลงโครงสร้างฐานข้อมูลร่วมกันก่อนแก้ไข Schema หรือสร้าง Migration ที่เกี่ยวข้องกับฐานข้อมูล

## สถานะโครงงาน (Project Status)

โครงงานนี้อยู่ระหว่างการพัฒนา

การออกแบบฐานข้อมูล การสร้าง Models และ Migrations การพัฒนาโมดูลต่าง ๆ ของระบบ ตลอดจนการจัดทำเอกสาร จะดำเนินการไปตามแผนงานและความคืบหน้าของทีม

## ผู้พัฒนา (Contributors)

โครงงานกลุ่มรายวิชา Software Engineering