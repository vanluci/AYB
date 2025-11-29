import React from 'react';
import { motion } from 'framer-motion';
import { BookOpenIcon, DocumentTextIcon, QuestionMarkCircleIcon, ChatBubbleLeftRightIcon, AcademicCapIcon } from '@heroicons/react/24/outline';

export default function Sidebar() {
  const sidebarItems = [
    { name: 'Scholarship Programs', icon: AcademicCapIcon, href: '#features' }, // Maaaring i-link sa relevant section o bagong page
    { name: 'Application Guide', icon: DocumentTextIcon, href: '#application-guide' },
    { name: 'FAQs', icon: QuestionMarkCircleIcon, href: '#faqs' },
    { name: 'Contact Support', icon: ChatBubbleLeftRightIcon, href: '#contact-support' },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, x: -50 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.5 }}
      className="w-64 bg-white p-6 shadow-lg rounded-2xl hidden lg:block sticky top-24 self-start" // Ang sidebar ay makikita lang sa large screens at magiging sticky
    >
      <h3 className="text-xl font-bold text-gray-800 mb-6">Explore</h3>
      <ul className="space-y-4">
        {sidebarItems.map((item, index) => (
          <li key={index}>
            <a href={item.href} className="flex items-center space-x-3 text-gray-700 hover:text-blue-600 hover:bg-blue-50 p-3 rounded-lg transition-all">
              <item.icon className="h-5 w-5" />
              <span className="font-medium">{item.name}</span>
            </a>
          </li>
        ))}
      </ul>
    </motion.div>
  );
}