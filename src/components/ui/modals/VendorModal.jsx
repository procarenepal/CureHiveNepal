import React, { useState, useEffect } from 'react';

// Modal for creating a vendor inline
export default function VendorModal({ open, onClose, onCreate, error, setError, creating }) {
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    primaryPhone: ''
  });

  useEffect(() => {
    if (open) {
      setForm({ name: '', email: '', password: '', primaryPhone: '' });
      setError && setError('');
    }
  }, [open, setError]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-lg bg-white dark:bg-admin-slate-800 rounded-lg shadow-xl border border-gray-200 dark:border-admin-slate-700 flex flex-col max-h-[90vh]">
        <div className="px-5 py-4 border-b border-gray-200 dark:border-admin-slate-700 flex items-center justify-between flex-shrink-0">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Create Vendor</h3>
          <button type="button" className="text-gray-500 hover:text-gray-700 dark:hover:text-gray-300" onClick={onClose}>×</button>
        </div>
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Vendor Name <span className="text-red-500">*</span></label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => { setForm((f) => ({ ...f, name: e.target.value })); if (error) setError(''); }}
                className="mt-1 w-full px-3 py-2 border border-gray-300 dark:border-admin-slate-600 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500 dark:bg-admin-slate-700 dark:text-white"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Email Address <span className="text-red-500">*</span></label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => { setForm((f) => ({ ...f, email: e.target.value })); if (error) setError(''); }}
                className="mt-1 w-full px-3 py-2 border border-gray-300 dark:border-admin-slate-600 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500 dark:bg-admin-slate-700 dark:text-white"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Password <span className="text-red-500">*</span></label>
              <input
                type="password"
                value={form.password}
                onChange={(e) => { setForm((f) => ({ ...f, password: e.target.value })); if (error) setError(''); }}
                className="mt-1 w-full px-3 py-2 border border-gray-300 dark:border-admin-slate-600 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500 dark:bg-admin-slate-700 dark:text-white"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Primary Phone <span className="text-red-500">*</span></label>
              <input
                type="text"
                value={form.primaryPhone}
                onChange={(e) => { setForm((f) => ({ ...f, primaryPhone: e.target.value })); if (error) setError(''); }}
                placeholder="+977-XXXXXXXXXX"
                className="mt-1 w-full px-3 py-2 border border-gray-300 dark:border-admin-slate-600 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500 dark:bg-admin-slate-700 dark:text-white"
                required
              />
            </div>
          </div>
          {error && (
            <div className="rounded-md bg-red-50 dark:bg-red-900/20 p-3 border border-red-200 dark:border-red-800">
              <p className="text-sm text-red-700 dark:text-red-400">{error}</p>
            </div>
          )}
        </div>
        <div className="px-5 py-4 border-t border-gray-200 dark:border-admin-slate-700 flex items-center justify-end gap-2 flex-shrink-0">
          <button type="button" onClick={onClose} className="px-4 py-2 bg-gray-100 dark:bg-admin-slate-700 text-gray-700 dark:text-gray-300 rounded-md">Cancel</button>
          <button
            type="button"
            disabled={creating}
            onClick={() => onCreate(form)}
            className="px-4 py-2 bg-primary-600 text-white rounded-md disabled:opacity-50"
          >
            {creating ? 'Creating...' : 'Create'}
          </button>
        </div>
      </div>
    </div>
  );
}
