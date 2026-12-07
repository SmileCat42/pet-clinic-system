
import { Link, Outlet } from 'react-router-dom'
import {
  LayoutDashboard,
  Users,
  PawPrint,
  CalendarDays,
  Stethoscope,
  Package,
  Receipt
} from 'lucide-react'

function MainLayout() {
  return (
    <div className="min-h-screen bg-slate-100 flex">

      {/* Sidebar */}
      <aside className="w-64 bg-slate-900 text-white p-5">
        <h1 className="text-2xl font-bold mb-10">
          DogTorCat
        </h1>

        <nav className="space-y-3">
          <Link to="/dashboard" className="flex items-center gap-3 p-3 rounded-lg hover:bg-slate-700">
            <LayoutDashboard size={20} />
            Dashboard
          </Link>

          <Link to="/customers" className="flex items-center gap-3 p-3 rounded-lg hover:bg-slate-700">
            <Users size={20} />
            Customers
          </Link>

          <Link to="/pets" className="flex items-center gap-3 p-3 rounded-lg hover:bg-slate-700">
            <PawPrint size={20} />
            Pets
          </Link>

          <Link to="/appointments" className="flex items-center gap-3 p-3 rounded-lg hover:bg-slate-700">
            <CalendarDays size={20} />
            Appointments
          </Link>

          <Link to="/medical-records" className="flex items-center gap-3 p-3 rounded-lg hover:bg-slate-700">
            <Stethoscope size={20} />
            Medical Records
          </Link>

          <Link to="/inventory" className="flex items-center gap-3 p-3 rounded-lg hover:bg-slate-700">
            <Package size={20} />
            Inventory
          </Link>

          <Link to="/billing" className="flex items-center gap-3 p-3 rounded-lg hover:bg-slate-700">
            <Receipt size={20} />
            Billing
          </Link>
        </nav>
      </aside>

      {/* Main Content */}
      <div className="flex-1">
        <header className="bg-white shadow-sm px-8 py-5 flex justify-between">
          <h2 className="font-semibold text-slate-700">
            Veterinary Clinic Management
          </h2>

          <span className="text-slate-500">
            Admin
          </span>
        </header>

        <main className="p-8">
          <Outlet />
        </main>
      </div>

    </div>
  )
}

export default MainLayout
