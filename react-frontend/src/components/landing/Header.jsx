import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { BookOpenIcon, ArrowRightIcon, BellIcon } from '@heroicons/react/24/outline';
import AnnouncementModal from './AnnouncementModal';
import api from '../../api/axios';

// MinSU Alumni E-YearBook themed header
export default function Header({ activeTab, setActiveTab, onRegisterClick }) {
  const [isScrolled, setIsScrolled] = useState(false);
  const [showAnnouncements, setShowAnnouncements] = useState(false);
  const [hasLandingAnnouncement, setHasLandingAnnouncement] = useState(false);

  useEffect(() => {
    api.get('/api/v1/admin/announcements')
      .then(res => {
        const found = (res.data || []).some(ann => (ann.target || ann.audience) === 'landing');
        if (found && !sessionStorage.getItem('landingAnnouncementRead')) {
          setHasLandingAnnouncement(true);
        } else {
          setHasLandingAnnouncement(false);
        }
      })
      .catch(() => setHasLandingAnnouncement(false));
  }, []);

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 50);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const tabs = ["Home", "Features", "Process", "Testimonials", "Contact"];

  return (
    <motion.header
      initial={{ y: -100 }}
      animate={{ y: 0 }}
      className={`fixed top-0 w-full z-50 transition-all duration-300 ${
        isScrolled ? 'bg-white/95 backdrop-blur-md shadow-lg' : 'bg-transparent'
      }`}
    >
      <nav className="container mx-auto px-6 py-4 flex justify-between items-center">
        <motion.div whileHover={{ scale: 1.05 }} className="flex items-center gap-3">
          <img
            src="https://th.bing.com/th/id/R.1eb4eb524a397f2d4eb50d0c2ad61caf?rik=dHjNr9TsUTAWeg&riu=http%3a%2f%2fminsu.edu.ph%2ftemplate%2fimages%2flogo.png&ehk=ztl9dmS0j8mjTTXElc8H1NlJWWaVGoo8qCXFvDW5tHw%3d&risl=&pid=ImgRaw&r=0"
            alt="MinSU Logo"
            className="h-10 w-auto drop-shadow-sm"
          />
          <h1 className="font-bold text-xl tracking-tight">
            MinSU <span className="text-[var(--minsu-primary)]">Alumni</span> <span className="text-[var(--minsu-accent)]">E-YearBook</span>
          </h1>
        </motion.div>

        <div className="hidden lg:flex gap-8 text-sm font-medium">
          {tabs.map((tab) => (
            <motion.button
              key={tab}
              whileHover={{ y: -2 }}
              className={`relative transition-all ${
                activeTab === tab.toLowerCase() ? 'text-[var(--minsu-primary)] font-semibold' : 'text-gray-600 hover:text-[var(--minsu-primary)]'
              }`}
              onClick={() => setActiveTab(tab.toLowerCase())}
            >
              {tab}
              {activeTab === tab.toLowerCase() && (
                <motion.div
                  layoutId="activeTab"
                  className="absolute -bottom-2 left-0 right-0 h-0.5 bg-[var(--minsu-primary)] rounded-full"
                />
              )}
            </motion.button>
          ))}
        </div>

        <div className="flex gap-3 items-center">
          <button
            type="button"
            className="relative p-2 rounded-full hover:bg-[var(--minsu-primary-fade)] focus:outline-none focus:ring-2 focus:ring-[var(--minsu-primary)]"
            aria-label="View Announcements"
            onClick={() => {
              setShowAnnouncements(true);
              setHasLandingAnnouncement(false);
              sessionStorage.setItem('landingAnnouncementRead', '1');
            }}
          >
            <BellIcon className="h-6 w-6 text-[var(--minsu-primary)]" />
            {hasLandingAnnouncement && (
              <span className="absolute top-1 right-1 block h-2 w-2 rounded-full bg-[var(--minsu-accent)] ring-2 ring-white animate-pulse"></span>
            )}
          </button>
          <motion.a
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            href="/login"
            className="px-4 py-2 rounded-lg text-sm border border-gray-300 hover:border-[var(--minsu-primary)] hover:text-[var(--minsu-primary)] transition-all"
          >
            Login
          </motion.a>
          <motion.button
            type="button"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={onRegisterClick}
            className="px-5 py-2 text-sm rounded-lg bg-gradient-to-r from-[var(--minsu-primary)] to-[var(--minsu-accent)] text-white hover:shadow-xl shadow-lg transition-all flex items-center gap-2"
          >
            Get Started
            <ArrowRightIcon className="h-4 w-4" />
          </motion.button>
        </div>
      </nav>
      <AnnouncementModal open={showAnnouncements} onClose={() => setShowAnnouncements(false)} />
    </motion.header>
  );
}
