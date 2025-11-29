import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { XMarkIcon } from '@heroicons/react/24/outline';
import api from '../../api/axios';

export default function ApplyModal({ isOpen, onClose }) {
  const [form, setForm] = useState({ name: '', email: '', contact: '', reason: '' });
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(null);

  if (!isOpen) return null;

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setSuccess(null);

    // Basic validation
    if (!form.name || !form.email || !form.contact || !form.reason) {
      setSuccess({ ok: false, message: 'Please fill all fields.' });
      setSubmitting(false);
      return;
    }

    try {
      // Use axios instance with backend baseURL to ensure request reaches API server
      const res = await api.post('/api/v1/applications', {
        name: form.name,
        email: form.email,
        contact: form.contact,
        reason: form.reason,
      });
      if (res && (res.status === 200 || res.status === 201)) {
        setSuccess({ ok: true, message: 'Application submitted. We will contact you shortly.' });
        setForm({ name: '', email: '', contact: '', reason: '' });
      } else {
        setSuccess({ ok: false, message: 'Unexpected response from server.' });
      }
    } catch (err) {
      console.error('Apply submit failed', err);
      // If network error or server not reachable, show clear failure message
      const msg = err?.response?.data?.message || err?.response?.data?.errors ? JSON.stringify(err.response.data) : 'Failed to submit application. Please try again later.';
      setSuccess({ ok: false, message: msg });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-60 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="relative w-full max-w-2xl mx-4 bg-white rounded-2xl shadow-xl p-6 z-10"
      >
        <button onClick={onClose} className="absolute top-4 right-4 p-2 rounded-md hover:bg-gray-100">
          <XMarkIcon className="h-5 w-5 text-gray-600" />
        </button>

        <h3 className="text-2xl font-semibold mb-2">Alumni Profile Submission</h3>
        <p className="text-sm text-gray-600 mb-4">Share your details to be featured in the MinSU Alumni E-YearBook.</p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">Full Name</label>
            <input name="name" value={form.name} onChange={handleChange} className="mt-1 block w-full rounded-md border p-3" placeholder="Juan dela Cruz" />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">Email</label>
              <input name="email" value={form.email} onChange={handleChange} className="mt-1 block w-full rounded-md border p-3" placeholder="juan@gmail.com" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Contact Number</label>
              <input name="contact" value={form.contact} onChange={handleChange} className="mt-1 block w-full rounded-md border p-3" placeholder="09xx-xxx-xxxx" />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700">Highlights / Achievements</label>
            <textarea name="reason" value={form.reason} onChange={handleChange} rows={4} className="mt-1 block w-full rounded-md border p-3" placeholder="E.g. Leadership roles, awards, community service" />
          </div>

          <div className="flex items-center justify-between">
            <div className="text-sm">
              {success && (
                <span className={`font-medium ${success.ok ? 'text-green-600' : 'text-red-600'}`}>
                  {success.message}
                </span>
              )}
            </div>

            <div className="flex gap-3">
              <button type="button" onClick={onClose} className="px-4 py-2 rounded-md border">Close</button>
              <button type="submit" disabled={submitting} className="px-6 py-2 rounded-md bg-[var(--minsu-primary)] text-white">
                {submitting ? 'Submitting...' : 'Submit Profile'}
              </button>
            </div>
          </div>
        </form>
      </motion.div>
    </div>
  );
}
