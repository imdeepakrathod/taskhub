import { Link } from 'react-router-dom'

export function NotFoundPage() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center bg-gray-50 dark:bg-gray-950 text-gray-900 dark:text-gray-100 p-6 text-center space-y-3">
      <h1 className="text-4xl font-extrabold">404</h1>
      <p className="text-sm text-gray-500 dark:text-gray-400">Page not found.</p>

      <Link
        to="/"
        className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 transition"
      >
        Go home
      </Link>
    </main>
  )
}
