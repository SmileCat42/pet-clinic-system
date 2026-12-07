
import { Routes, Route } from 'react-router-dom'

import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import NotFound from './pages/NotFound'
import MainLayout from './layouts/MainLayout'
import './App.css'

function App() {
  return (
    <>
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-950">
        <h1 className="text-7xl font-bold text-blue-200">
          DogTorCat
        </h1>

        <div className="flex gap-5 mt-10">
          <button className="bg-slate-600 rounded-xl px-10 py-5 text-4xl text-slate-200 font-bold transition duration-200 hover:-translate-y-1 active:scale-95 hover:bg-slate-400 hover:text-slate-950 cursor-pointer">
            เข้าใจ
          </button>

          <button className="bg-slate-600 rounded-xl px-10 py-5 text-4xl text-slate-200 font-bold transition duration-200 hover:-translate-y-1 active:scale-95 hover:bg-slate-400 hover:text-slate-950 cursor-pointer">
            คำว่า
          </button>

          <button className="bg-slate-600 rounded-xl px-10 py-5 text-4xl text-slate-200 font-bold transition duration-200 hover:-translate-y-1 active:scale-95 hover:bg-slate-400 hover:text-slate-950 cursor-pointer">
            เทสป่ะ
          </button>
        </div>
      </div>

      <Routes>
        <Route path="/" element={<Login />} />

        <Route element={<MainLayout />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/customers" element={<Dashboard />} />
          <Route path="/pets" element={<Dashboard />} />
          <Route path="/appointments" element={<Dashboard />} />
          <Route path="/medical-records" element={<Dashboard />} />
          <Route path="/inventory" element={<Dashboard />} />
          <Route path="/billing" element={<Dashboard />} />
        </Route>

        <Route path="*" element={<NotFound />} />
      </Routes>
    </>
  )
}

export default App
