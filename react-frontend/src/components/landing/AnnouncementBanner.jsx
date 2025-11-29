import React, { useEffect, useState } from 'react';
import { SpeakerWaveIcon } from '@heroicons/react/24/outline';
import api from '../../api/axios';

// MinSU Alumni E-YearBook banner showing latest public announcement
export default function AnnouncementBanner() {
  const [announcement, setAnnouncement] = useState(null);

  useEffect(() => {
    async function fetchAnnouncement() {
      try {
        const res = await api.get('/api/v1/announcements/latest');
        setAnnouncement(res.data);
      } catch (e) {
        setAnnouncement(null);
      }
    }
    fetchAnnouncement();
  }, []);

  if (!announcement) return null;

  return (
    <div className="w-full bg-gradient-to-r from-[var(--minsu-primary)] to-[var(--minsu-accent)] text-white py-3 px-6 flex items-center gap-3 shadow-md">
      <SpeakerWaveIcon className="h-6 w-6 text-white animate-pulse" />
      <div className="flex-1">
        <span className="font-semibold">Latest Update:</span> {announcement.title} — {announcement.message}
      </div>
    </div>
  );
}
