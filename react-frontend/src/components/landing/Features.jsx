// components/Features.js
import React from 'react';
import { motion } from 'framer-motion';
import {
  BookOpenIcon,
  PhotoIcon,
  UserGroupIcon,
  ChartBarIcon,
  ClockIcon,
  ShieldCheckIcon
} from "@heroicons/react/24/outline";

const Features = ({ id = 'features' }) => {
  const features = [
    {
      icon: PhotoIcon,
      title: "Digital Yearbook Archive",
      description: "Browse batches, sections, and graduation albums across decades of MinSU history.",
      color: "green",
      delay: 0.1
    },
    {
      icon: UserGroupIcon,
      title: "Alumni Profiles",
      description: "Rich personal pages with achievements, career paths, and campus memories.",
      color: "primary",
      delay: 0.2
    },
    {
      icon: ShieldCheckIcon,
      title: "Secure Preservation",
      description: "Tamper‑resistant storage ensures long‑term integrity of alumni records.",
      color: "accent",
      delay: 0.3
    },
    {
      icon: BookOpenIcon,
      title: "Program & Batch Tagging",
      description: "Filter alumni by program, graduation year, honors, and organizational roles.",
      color: "secondary",
      delay: 0.4
    },
    {
      icon: ClockIcon,
      title: "Timeline Milestones",
      description: "Interactive historical timeline of MinSU achievements and campus events.",
      color: "purple",
      delay: 0.5
    },
    {
      icon: ChartBarIcon,
      title: "Engagement Insights",
      description: "Analytics on profile views, contributions, and alumni network growth.",
      color: "indigo",
      delay: 0.6
    }
  ];

  const getColorClasses = (color) => {
    const colors = {
      primary: { bg: 'bg-[var(--minsu-primary-fade)]', text: 'text-[var(--minsu-primary)]' },
      green: { bg: 'bg-green-100', text: 'text-green-700' },
      accent: { bg: 'bg-yellow-100', text: 'text-[var(--minsu-accent)]' },
      secondary: { bg: 'bg-emerald-100', text: 'text-emerald-700' },
      purple: { bg: 'bg-purple-100', text: 'text-purple-600' },
      indigo: { bg: 'bg-indigo-100', text: 'text-indigo-600' }
    };
    return colors[color] || colors.blue;
  };

  return (
    <section id={id} className="py-20 bg-gray-50">
      <div className="container mx-auto px-6">
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          className="text-center mb-16"
        >
          <h2 className="text-4xl font-bold text-gray-900 mb-4">
            Why Use the MinSU Alumni E-YearBook?
          </h2>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            A modern, permanent home for memories, achievements, and the evolving story of MinSU.
          </p>
        </motion.div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
          {features.map((feature, index) => {
            const colorClasses = getColorClasses(feature.color);
            return (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 40 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: feature.delay }}
                whileHover={{ y: -8, scale: 1.02 }}
                className="group bg-white rounded-2xl p-8 shadow-lg hover:shadow-2xl border border-gray-100 transition-all duration-300"
              >
                <div className={`w-16 h-16 ${colorClasses.bg} rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform`}>
                  <feature.icon className={`h-8 w-8 ${colorClasses.text}`} />
                </div>
                <h3 className="text-xl font-semibold text-gray-900 mb-4">{feature.title}</h3>
                <p className="text-gray-600 leading-relaxed">{feature.description}</p>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default Features;