import { useState } from 'react';

export default function PasswordInput({
  id,
  label,
  value,
  onChange,
  placeholder = '',
  autoComplete = 'current-password',
  error = '',
}) {
  const [visible, setVisible] = useState(false);

  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-stone-700 mb-1">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type={visible ? 'text' : 'password'}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          autoComplete={autoComplete}
          aria-invalid={Boolean(error)}
          className={`w-full rounded-lg border px-3.5 py-2.5 pr-16 text-sm text-stone-900 shadow-sm focus:outline-none focus:ring-2 focus:ring-stone-400 ${
            error ? 'border-red-400 focus:ring-red-500' : 'border-stone-300'
          }`}
        />
        <button
          type="button"
          onClick={() => setVisible((prev) => !prev)}
          aria-label={visible ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
          className="absolute inset-y-0 right-0 px-3 text-xs font-medium text-stone-700 hover:text-stone-950 focus:outline-none"
        >
          {visible ? 'Hide' : 'Show'}
        </button>
      </div>
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  );
}
