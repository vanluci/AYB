import React, { useState, useEffect } from "react";
import { useNavigate } from 'react-router-dom';
import Header from '../components/landing/Header';
import AnnouncementBanner from '../components/landing/AnnouncementBanner';
import Home from '../components/landing/Home';
import Features from '../components/landing/Features';
import Process from '../components/landing/Process';
import Testimonials from '../components/landing/Testimonials';
import CTASection from '../components/landing/CTASection';
import Contact from '../components/landing/Contact';
import ApplyModal from '../components/landing/ApplyModal';

export default function Landing() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('home');
  const [showApplyModal, setShowApplyModal] = useState(false);

  useEffect(() => {
    const handleHash = () => {
      const h = window.location.hash.replace('#', '');
      if (h) setActiveTab(h);
    };
    window.addEventListener('hashchange', handleHash);
    return () => window.removeEventListener('hashchange', handleHash);
  }, []);

  useEffect(() => {
    if (!activeTab) return;
    const el = document.getElementById(activeTab);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      // update the hash without jumping
      if (window.history && window.history.replaceState) {
        window.history.replaceState(null, '', `#${activeTab}`);
      } else {
        window.location.hash = `#${activeTab}`;
      }
    }
  }, [activeTab]);

  return (
    <div className="min-h-screen flex flex-col bg-white text-gray-800 overflow-hidden">

      <Header activeTab={activeTab} setActiveTab={setActiveTab} onRegisterClick={() => navigate('/register')} />
      <AnnouncementBanner />

      {/* Landing sections composed from components */}
      <Home id="home" onApply={() => setShowApplyModal(true)} onTabChange={setActiveTab} />
      <Features />
      <Process id="process" />
      <Testimonials id="testimonials" />
      <CTASection onApply={() => setShowApplyModal(true)} />
      <Contact id="contact" />

      {/* Apply modal */}
      <ApplyModal isOpen={showApplyModal} onClose={() => setShowApplyModal(false)} />

      {/* Video modal removed */}
    </div>
  );
}