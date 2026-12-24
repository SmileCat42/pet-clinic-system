import "dotenv/config";
import express from "express";
import cors from "cors";
import authRoutes from "./routes/auth.js";
import treatmentRoutes from "./routes/treatments.js";
import ownerRoutes from "./routes/owners.js";
import petRoutes from "./routes/pets.js";
import invoiceRoutes from "./routes/invoices.js";
import medicineRoutes from "./routes/medicines.js";
import { requireAuth } from "./middleware/auth.js";
import appointmentsRoutes from "./routes/appointments.js";
import publicRouter from "./routes/public.js";
const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// ทดสอบว่าเซิร์ฟเวอร์ทำงานปกติ
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", message: "DogTorCat API is running!" });
});

app.use("/api/auth", authRoutes);
app.use("/api/treatments", treatmentRoutes);
app.use("/api/owners", ownerRoutes);
app.use("/api/pets", petRoutes);
app.use("/api/invoices", invoiceRoutes);
app.use("/api/medicines", medicineRoutes);
app.use("/api/appointments", requireAuth, appointmentsRoutes);
app.use("/api/public", publicRouter);
app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});