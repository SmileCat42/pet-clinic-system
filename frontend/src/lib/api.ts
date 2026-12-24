const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

export function getToken(): string | null {
  return localStorage.getItem("dogtorcat_token");
}

export function setToken(token: string | null) {
  if (token) {
    localStorage.setItem("dogtorcat_token", token);
  } else {
    localStorage.removeItem("dogtorcat_token");
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    throw new Error(data.error || `เกิดข้อผิดพลาด (${res.status})`);
  }

  return data as T;
}

export const api = {
  // Auth
  login: (username: string, password: string) =>
    request<{ token: string; user: any }>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ username, password }),
    }),
  registerStaff: (body: {
    fullName?: string;
    name?: string;
    phone?: string;
    email?: string;
    address?: string;
    role: string;
    username: string;
    password: string;
    inviteCode: string;
  }) =>
    request<{ token?: string; user?: any; message?: string }>(
      "/auth/register",
      {
        method: "POST",
        body: JSON.stringify(body),
      }
    ),
  me: () => request<{ user: any }>("/auth/me"),
  logout: () => request("/auth/logout", { method: "POST" }),
  getSessions: () => request<any[]>("/auth/sessions"),
  deleteSession: (id: number) =>
    request(`/auth/sessions/${id}`, { method: "DELETE" }),

  // Owners & Pets
  getOwners: (search?: string) =>
    request<any[]>(`/owners${search ? `?search=${encodeURIComponent(search)}` : ""}`),
  createOwner: (body: {
    firstName: string;
    lastName: string;
    phone: string;
    email?: string;
    address?: string;
  }) => request("/owners", { method: "POST", body: JSON.stringify(body) }),
  updateOwner: (
    id: number,
    body: {
      firstName?: string;
      lastName?: string;
      phone?: string;
      email?: string;
      address?: string;
    }
  ) => request(`/owners/${id}`, { method: "PUT", body: JSON.stringify(body) }),
  deleteOwner: (id: number) =>
    request(`/owners/${id}`, { method: "DELETE" }),

  getPets: (ownerId?: number) =>
    request<any[]>(`/pets${ownerId ? `?ownerId=${ownerId}` : ""}`),
  createPet: (body: {
    ownerId: number;
    name: string;
    species: string;
    breed?: string;
    gender?: string;
    birthDate?: string; // รูปแบบ YYYY-MM-DD หรือ ISO string
    color?: string;
    allergyNote?: string;
  }) => request("/pets", { method: "POST", body: JSON.stringify(body) }),
  updatePet: (
    id: number,
    body: {
      name?: string;
      species?: string;
      breed?: string;
      gender?: string;
      birthDate?: string | null;
      color?: string;
      allergyNote?: string;
    }
  ) => request(`/pets/${id}`, { method: "PUT", body: JSON.stringify(body) }),
  deletePet: (id: number) =>
    request(`/pets/${id}`, { method: "DELETE" }),

  // Medicines
  getMedicines: (search?: string) =>
    request<any[]>(`/medicines${search ? `?search=${encodeURIComponent(search)}` : ""}`),
  createMedicine: (body: {
    code: string;
    name: string;
    category: "ORAL" | "INJECTION" | "TOPICAL" | "LAB" | "OTHER";
    unit: string;
    sellPrice: number;
    stockQty?: number | null;
  }) => request("/medicines", { method: "POST", body: JSON.stringify(body) }),
  updateMedicine: (
    id: number,
    body: {
      code?: string;
      name?: string;
      category?: "ORAL" | "INJECTION" | "TOPICAL" | "LAB" | "OTHER";
      unit?: string;
      sellPrice?: number;
      stockQty?: number | null;
    }
  ) => request(`/medicines/${id}`, { method: "PUT", body: JSON.stringify(body) }),
  updateStock: (id: number, amount: number) =>
    request(`/medicines/${id}/stock`, {
      method: "PATCH",
      body: JSON.stringify({ amount }),
    }),
  deleteMedicine: (id: number) =>
    request(`/medicines/${id}`, { method: "DELETE" }),

  // Treatments
  getTreatments: () => request<any[]>("/treatments"),
  createTreatment: (body: {
    petId: number;
    vetId: number;
    appointmentId?: number;
    weightKg?: number;
    temperatureC?: number;
    symptoms?: string;
    diagnosis?: string;
    treatmentNote?: string;
    labNote?: string;
    nextFollowUp?: string;
    items: { medicineId: number; quantity: number; dosageNote?: string }[];
  }) => request("/treatments", { method: "POST", body: JSON.stringify(body) }),

  // Invoices
  getInvoices: (status?: string) =>
    request<any[]>(`/invoices${status ? `?status=${status}` : ""}`),
  payInvoice: (
    id: number,
    body: { paymentMethod: string; cashierId?: number; discount?: number }
  ) =>
    request(`/invoices/${id}/pay`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),

  // Appointments
  getAppointments: () => request<any[]>("/appointments"),
  createAppointment: (body: {
    petId: number;
    vetId?: number;
    scheduledAt: string;
    reason: string;
  }) =>
    request("/appointments", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  updateAppointmentStatus: (
    id: number,
    body: { status: "PENDING" | "CONFIRMED" | "COMPLETED" | "CANCELLED" }
  ) =>
    request(`/appointments/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),
  deleteAppointment: (id: number) =>
    request(`/appointments/${id}`, {
      method: "DELETE",
    }),
};