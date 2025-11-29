import React, { useEffect, useState } from 'react';
import { SpeakerWaveIcon, BellIcon, XMarkIcon } from '@heroicons/react/24/outline';
import api from '../../api/axios';

export default function AnnouncementModal({ open, onClose }) {
  const [announcements, setAnnouncements] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) return;
    setLoading(true);
    api.get('/api/v1/admin/announcements')
      .then(res => {
        // Only show announcements with target 'landing'
        const filtered = (res.data || []).filter(ann => (ann.target || ann.audience) === 'landing');
        setAnnouncements(filtered);
      })
      .catch(() => setAnnouncements([]))
      .finally(() => setLoading(false));
  }, [open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-40">
      <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full p-6 relative">
        <button onClick={onClose} className="absolute top-3 right-3 p-2 rounded-full hover:bg-gray-100">
          <XMarkIcon className="h-6 w-6 text-gray-500" />
        </button>
        <div className="flex items-center gap-2 mb-4">
          <BellIcon className="h-6 w-6 text-[var(--minsu-primary)] animate-pulse" />
          <h2 className="text-xl font-bold text-gray-900">Public Notices</h2>
        </div>
        {loading ? (
          <div className="text-center py-8 text-gray-500">Loading...</div>
        ) : announcements.length === 0 ? (
          <div className="text-center py-8 text-gray-500">No announcements found.</div>
        ) : (
          <ul className="space-y-4 max-h-80 overflow-y-auto pr-2">
            {announcements.map(ann => (
              <li key={ann.id} className="border-b pb-2 last:border-b-0">
                <div className="flex items-center gap-2">
                  <SpeakerWaveIcon className="h-5 w-5 text-[var(--minsu-accent)]" />
                  <span className="font-semibold text-gray-800">{ann.title}</span>
                </div>
                <div className="text-gray-600 text-sm mt-1">{ann.message}</div>
                <div className="text-xs text-gray-400 mt-1">{new Date(ann.created_at).toLocaleString()}</div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
