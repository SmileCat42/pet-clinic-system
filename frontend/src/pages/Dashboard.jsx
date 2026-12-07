import { Link } from 'react-router-dom'
import { PawPrint, Users, CalendarDays } from 'lucide-react'

function Dashboard() {
  return (
    <div className="min-h-screen bg-gray-100 p-8">
      <h1 className="text-3xl font-bold text-gray-800">
        Dashboard
      </h1>

      <p className="mt-2 text-gray-500">
        Welcome to DogTorCat Management System
      </p>

      <div className="mt-8 grid gap-6 md:grid-cols-3">
        <div className="rounded-xl bg-white p-6 shadow">
          <PawPrint size={32} className="text-blue-600" />
          <h2 className="mt-4 font-semibold">Pets</h2>
          <p className="text-sm text-gray-500">Manage pet information</p>
        </div>

        <div className="rounded-xl bg-white p-6 shadow">
          <Users size={32} className="text-green-600" />
          <h2 className="mt-4 font-semibold">Customers</h2>
          <p className="text-sm text-gray-500">Manage customer information</p>
        </div>

        <div className="rounded-xl bg-white p-6 shadow">
          <CalendarDays size={32} className="text-orange-600" />
          <h2 className="mt-4 font-semibold">Appointments</h2>
          <p className="text-sm text-gray-500">Manage appointments</p>
        </div>
      </div>

      <Link
        to="/"
        className="mt-8 inline-block text-blue-600 hover:underline"
      >
        Back to Login
      </Link>
    </div>
  )
}

export default Dashboard