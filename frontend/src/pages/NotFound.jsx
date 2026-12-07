import { Link } from 'react-router-dom'

function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center">
      <h1 className="text-5xl font-bold text-gray-800">404</h1>
      <p className="mt-3 text-gray-500">Page not found</p>

      <Link to="/" className="mt-5 text-blue-600 hover:underline">
        Back to Home
      </Link>
    </div>
  )
}

export default NotFound