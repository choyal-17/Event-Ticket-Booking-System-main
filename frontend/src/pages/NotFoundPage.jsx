import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-stone-50 px-4">
      <div className="max-w-md text-center rounded-2xl border border-stone-200 bg-white p-8 shadow-sm">
        <p className="text-sm font-semibold uppercase tracking-wide text-stone-700">404</p>
        <h1 className="mt-2 text-2xl font-bold text-stone-900">Page Not Found</h1>
        <p className="mt-2 text-sm text-stone-600">
          The page you are looking for does not exist or has been moved.
        </p>
        <Link
          to="/events"
          className="mt-6 inline-block rounded-lg bg-stone-900 px-4 py-2 text-sm font-medium text-white hover:bg-stone-900"
        >
          Go to Events
        </Link>
      </div>
    </div>
  );
}
