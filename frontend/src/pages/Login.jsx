import { Link } from 'react-router-dom'

function Login() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-blue-50">
      <Link
        to="/dashboard"
        className="mt-6 rounded-lg bg-blue-600 px-6 py-3 text-white hover:bg-blue-700"
      >
        Go to Dashboard
      </Link>
    </div>
  )
}

export default Login