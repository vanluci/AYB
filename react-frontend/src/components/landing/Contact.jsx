// components/Contact.js
import React from 'react';
import { motion } from 'framer-motion';
import {
  PhoneIcon,
  EnvelopeIcon,
  MapPinIcon,
  ClockIcon,
  AcademicCapIcon,
  ArrowUpRightIcon
} from "@heroicons/react/24/outline";

const Contact = ({ id = 'contact' }) => {
  const socialLinks = [
    { label: 'Facebook', href: '#', abbr: 'fb' },
    { label: 'Twitter', href: '#', abbr: 'tw' },
    { label: 'Instagram', href: '#', abbr: 'ig' },
    { label: 'LinkedIn', href: '#', abbr: 'in' }
  ];

  const exploreLinks = ["Home", "About", "Alumni Profiles", "Yearbook Archive", "FAQ", "Contact"];
  const collectionLinks = ["Graduation Batches", "Program Records", "Honors & Awards", "Campus Events", "Organizations", "Faculty Tributes"];
  const contactDetails = [
    { icon: MapPinIcon, text: "Mindoro State University, Oriental Mindoro" },
    { icon: PhoneIcon, text: "+63 912 345 6789" },
    { icon: EnvelopeIcon, text: "alumni@minsu.edu.ph" },
    { icon: ClockIcon, text: "Mon - Fri: 8:00 AM - 5:00 PM" }
  ];

  return (
    <footer
      id={id}
      className="relative overflow-hidden bg-[var(--minsu-primary-dark,#062f24)] text-white pt-20 pb-10"
    >
      <div className="absolute inset-0 opacity-30">
        <div className="absolute top-[-10%] right-[5%] w-80 h-80 bg-[var(--minsu-primary)] blur-3xl rounded-full"></div>
        <div className="absolute bottom-[-10%] left-[5%] w-64 h-64 bg-[var(--minsu-accent)] blur-3xl rounded-full"></div>
      </div>

      <div className="container mx-auto px-6 relative">
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-10 mb-16">
          {/* Brand */}
          <div className="bg-white/5 border border-white/10 rounded-3xl p-8 backdrop-blur">
            <div className="flex items-center gap-3 mb-6">
              <div className="bg-gradient-to-r from-[var(--minsu-primary)] to-[var(--minsu-accent)] p-3 rounded-2xl shadow-lg">
                <AcademicCapIcon className="h-6 w-6 text-white" />
              </div>
              <span className="text-2xl font-bold">MinSU Alumni E-YearBook</span>
            </div>
            <p className="text-gray-200 mb-8 leading-relaxed">
              A collaborative digital repository honoring graduates, educators, and landmark achievements of Mindoro State University.
            </p>
            <div className="flex flex-wrap gap-4">
              {socialLinks.map((social) => (
                <motion.a
                  key={social.label}
                  whileHover={{ scale: 1.05, y: -2 }}
                  href={social.href}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 border border-white/20 text-sm font-medium tracking-wide"
                >
                  <span className="uppercase">{social.abbr}</span>
                  <ArrowUpRightIcon className="h-4 w-4" />
                </motion.a>
              ))}
            </div>
          </div>

          {/* Quick Links */}
          <div className="space-y-6">
            <h4 className="font-semibold text-lg tracking-wide text-white/90">Explore</h4>
            <ul className="space-y-3 text-gray-300">
              {exploreLinks.map((item) => (
                <li key={item}>
                  <a href="#" className="flex items-center gap-2 hover:text-white transition-colors">
                    <span className="h-px w-6 bg-white/20"></span>
                    {item}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Programs */}
          <div className="space-y-6">
            <h4 className="font-semibold text-lg tracking-wide text-white/90">Collections</h4>
            <ul className="space-y-3 text-gray-300">
              {collectionLinks.map((item) => (
                <li key={item}>
                  <a href="#" className="flex items-center gap-2 hover:text-white transition-colors">
                    <span className="h-px w-6 bg-white/20"></span>
                    {item}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact */}
          <div className="space-y-6">
            <h4 className="font-semibold text-lg tracking-wide text-white/90">Contact Info</h4>
            <div className="space-y-4 text-gray-200">
              {contactDetails.map(({ icon: Icon, text }) => (
                <div key={text} className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-white/10 border border-white/20 flex items-center justify-center">
                    <Icon className="h-5 w-5 text-[var(--minsu-accent)]" />
                  </div>
                  <span>{text}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Bottom */}
        <div className="border-t border-white/10 pt-8 text-center text-gray-300">
          <p>&copy; 2025 MinSU Alumni E-YearBook. All rights reserved. | Celebrating the legacy of Mindoro State University</p>
        </div>
      </div>
    </footer>
  );
};

export default Contact;