// components/Process.js
import React from 'react';
import { motion } from 'framer-motion';
import {
  UserGroupIcon,
  DocumentTextIcon,
  ChartBarIcon,
  CheckBadgeIcon
} from "@heroicons/react/24/outline";

const Process = ({ id = 'process' }) => {
  const steps = [
    {
      step: "01",
      title: "Register Alumni",
      description: "Create your alumni profile and verify graduation details.",
      icon: UserGroupIcon
    },
    {
      step: "02",
      title: "Upload Memories",
      description: "Add photos, awards, organizations, and campus stories.",
      icon: DocumentTextIcon
    },
    {
      step: "03",
      title: "Connect & Browse",
      description: "Search batches, programs, and distinguished alumni records.",
      icon: ChartBarIcon
    },
    {
      step: "04",
      title: "Preserve Legacy",
      description: "Your profile becomes part of MinSU's living digital heritage.",
      icon: CheckBadgeIcon
    }
  ];

  return (
    <section id={id} className="py-20 bg-gradient-to-b from-gray-50 via-white to-gray-50">
      <div className="container mx-auto px-6">
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          className="text-center mb-16"
        >
          <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white shadow-sm text-sm font-semibold text-[var(--minsu-primary)] mb-4">
            <span className="h-2 w-2 rounded-full bg-[var(--minsu-primary)]"></span>
            Guided Journey
          </span>
          <h2 className="text-4xl font-bold text-gray-900 mb-4">Getting Started</h2>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            Join, contribute, explore, and help preserve the MinSU Alumni legacy.
          </p>
        </motion.div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
          {steps.map((item, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              className="text-center group relative px-6 py-10 rounded-3xl bg-white/90 border border-gray-100 shadow-[0_20px_45px_-25px_rgba(15,23,42,0.4)] backdrop-blur-sm"
            >
              <div className="relative mb-6 flex flex-col items-center">
                <div className="w-16 h-16 rounded-full border-2 border-[var(--minsu-primary)] text-[var(--minsu-primary)] text-2xl font-semibold flex items-center justify-center bg-white transition-transform duration-200 group-hover:scale-110">
                  {item.step}
                </div>
                <div className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-gray-500 uppercase tracking-widest">
                  <span className="h-px w-6 bg-gray-200"></span>
                  Step
                  <span className="h-px w-6 bg-gray-200"></span>
                </div>
                <div className="mt-4 w-12 h-12 rounded-2xl bg-[var(--minsu-primary-fade)] flex items-center justify-center">
                  <item.icon className="h-6 w-6 text-[var(--minsu-primary)]" />
                </div>
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-3">{item.title}</h3>
              <p className="text-gray-600 leading-relaxed">{item.description}</p>
              
              {/* Subtle connector line on larger screens */}
              {index < 3 && (
                <div className="hidden lg:block absolute top-1/2 right-[-12%] w-24 h-px bg-gradient-to-r from-gray-200 to-transparent"></div>
              )}
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Process;