import { useState } from 'react';
import Alert from './Alert.jsx';

const INITIAL_FILTERS = {
  name: '',
  venue: '',
  category: '',
  start_date: '',
  end_date: '',
  min_price: '',
  max_price: '',
};

export default function EventSearchBar({ onSearch, onClear, loading }) {
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [validationError, setValidationError] = useState('');

  const updateField = (field) => (e) => {
    setFilters((prev) => ({ ...prev, [field]: e.target.value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setValidationError('');

    if (
      filters.min_price !== '' &&
      filters.max_price !== '' &&
      Number(filters.min_price) > Number(filters.max_price)
    ) {
      setValidationError('Minimum price cannot exceed maximum price.');
      return;
    }

    if (
      filters.start_date &&
      filters.end_date &&
      filters.start_date > filters.end_date
    ) {
      setValidationError('Start date cannot be after end date.');
      return;
    }

    onSearch(filters);
  };

  const handleClear = () => {
    setFilters(INITIAL_FILTERS);
    setValidationError('');
    onClear();
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm space-y-4"
    >
      <Alert type="error" message={validationError} />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label htmlFor="search-name" className="block text-xs font-medium text-stone-600 mb-1">
            Event Name
          </label>
          <input
            id="search-name"
            type="text"
            value={filters.name}
            onChange={updateField('name')}
            placeholder="e.g. Summit"
            className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-stone-400"
          />
        </div>

        <div>
          <label htmlFor="search-venue" className="block text-xs font-medium text-stone-600 mb-1">
            Venue
          </label>
          <input
            id="search-venue"
            type="text"
            value={filters.venue}
            onChange={updateField('venue')}
            placeholder="e.g. Grand Hall"
            className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-stone-400"
          />
        </div>

        <div>
          <label htmlFor="search-category" className="block text-xs font-medium text-stone-600 mb-1">
            Category
          </label>
          <input
            id="search-category"
            type="text"
            value={filters.category}
            onChange={updateField('category')}
            placeholder="e.g. Music, Technology"
            className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-stone-400"
          />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label htmlFor="search-min-price" className="block text-xs font-medium text-stone-600 mb-1">
              Min Price
            </label>
            <input
              id="search-min-price"
              type="number"
              min="0"
              step="0.01"
              value={filters.min_price}
              onChange={updateField('min_price')}
              placeholder="0.00"
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-stone-400"
            />
          </div>
          <div>
            <label htmlFor="search-max-price" className="block text-xs font-medium text-stone-600 mb-1">
              Max Price
            </label>
            <input
              id="search-max-price"
              type="number"
              min="0"
              step="0.01"
              value={filters.max_price}
              onChange={updateField('max_price')}
              placeholder="500.00"
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-stone-400"
            />
          </div>
        </div>

        <div>
          <label htmlFor="search-start-date" className="block text-xs font-medium text-stone-600 mb-1">
            Start Date
          </label>
          <input
            id="search-start-date"
            type="date"
            value={filters.start_date}
            onChange={updateField('start_date')}
            className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-stone-400"
          />
        </div>

        <div>
          <label htmlFor="search-end-date" className="block text-xs font-medium text-stone-600 mb-1">
            End Date
          </label>
          <input
            id="search-end-date"
            type="date"
            value={filters.end_date}
            onChange={updateField('end_date')}
            className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-stone-400"
          />
        </div>

        <div className="flex items-end gap-2 sm:col-span-2">
          <button
            type="submit"
            disabled={loading}
            className="rounded-lg bg-stone-900 px-4 py-2 text-sm font-semibold text-white hover:bg-stone-900 disabled:opacity-60"
          >
            {loading ? 'Searching...' : 'Search'}
          </button>
          <button
            type="button"
            onClick={handleClear}
            disabled={loading}
            className="rounded-lg border border-stone-300 bg-white px-4 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50"
          >
            Clear Filters
          </button>
        </div>
      </div>
    </form>
  );
}
