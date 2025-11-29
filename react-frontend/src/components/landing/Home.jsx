import React from 'react';
import { motion } from 'framer-motion';
import { ArrowRightIcon, CameraIcon } from '@heroicons/react/24/outline';

// Hero section rebranded for MinSU Alumni E-YearBook
const Home = ({ id = 'home', onApply, onTabChange }) => {
  const fadeInUp = {
    initial: { opacity: 0, y: 60 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.6 }
  };
  const staggerContainer = {
    animate: { transition: { staggerChildren: 0.1 } }
  };

  return (
    <section id={id} className="relative min-h-screen flex items-center justify-center pt-24">
      <div className="absolute inset-0 bg-gradient-to-br from-[var(--minsu-bg-light)] via-white to-[var(--minsu-bg-light)]"></div>
      <div className="absolute top-20 left-10 w-72 h-72 bg-[var(--minsu-primary-light)] rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-blob"></div>
      <div className="absolute top-40 right-10 w-72 h-72 bg-[var(--minsu-accent-light)] rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-blob animation-delay-2000"></div>
      <div className="absolute bottom-20 left-1/2 w-72 h-72 bg-[var(--minsu-secondary-light)] rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-blob animation-delay-4000"></div>

      <div className="container mx-auto px-6 py-12 grid lg:grid-cols-2 gap-16 items-center relative z-10">
        <motion.div variants={staggerContainer} initial="initial" animate="animate">
          <motion.div
            variants={fadeInUp}
            className="inline-flex items-center gap-2 bg-[var(--minsu-primary-fade)] text-[var(--minsu-primary)] px-4 py-2 rounded-full text-sm font-medium mb-6"
          >
            <CameraIcon className="h-4 w-4" />
            Celebrating Generations of MinSU Alumni
          </motion.div>

          <motion.h1 variants={fadeInUp} className="text-5xl lg:text-6xl font-bold leading-tight">
            Your Digital <span className="bg-gradient-to-r from-[var(--minsu-primary)] to-[var(--minsu-accent)] bg-clip-text text-transparent">Alumni Legacy</span>
          </motion.h1>

            <motion.p variants={fadeInUp} className="mt-6 text-xl text-gray-700 max-w-2xl leading-relaxed">
              Welcome to the <strong>MinSU Alumni E-YearBook</strong> — a living archive preserving achievements, memories, and milestones. Browse graduating batches, honor distinguished alumni, and contribute your own story to inspire future Mindoreños..
            </motion.p>

          <motion.div variants={fadeInUp} className="flex flex-col sm:flex-row gap-4 mt-8">
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              type="button"
              onClick={onApply}
              className="group px-8 py-4 bg-gradient-to-r from-[var(--minsu-primary)] to-[var(--minsu-accent)] text-white font-semibold rounded-xl shadow-2xl hover:shadow-3xl transition-all flex items-center gap-3"
            >
              Contribute Your Profile
              <ArrowRightIcon className="h-5 w-5 group-hover:translate-x-1 transition-transform" />
            </motion.button>
            <motion.a
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              href="#features"
              onClick={() => onTabChange && onTabChange('features')}
              className="px-8 py-4 rounded-xl border border-[var(--minsu-primary)] text-[var(--minsu-primary)] font-medium bg-white hover:bg-[var(--minsu-primary-fade)] transition-colors"
            >
              Explore Features
            </motion.a>
          </motion.div>

          <motion.div variants={fadeInUp} className="grid grid-cols-3 gap-8 mt-12 max-w-md">
            {[
              { number: "25K+", label: "Alumni Records" },
              { number: "60+", label: "Programs Tracked" },
              { number: "100%", label: "Legacy Preserved" },
            ].map((stat, index) => (
              <div key={index} className="text-center">
                <div className="text-2xl font-bold text-[var(--minsu-primary)]">{stat.number}</div>
                <div className="text-sm text-gray-600 mt-1">{stat.label}</div>
              </div>
            ))}
          </motion.div>
        </motion.div>

        <div className="mb-10 lg:mb-0 flex justify-center">
          <div className="w-full max-w-xl aspect-video rounded-2xl overflow-hidden shadow-lg border border-[var(--minsu-primary)] bg-white">
            <img
              src="https://tse1.mm.bing.net/th/id/OIP.RIPGvE49Uasq9vwgMMDM5wHaDQ?pid=Api&P=0&h=220"
              alt="MinSU Alumni collage"
              className="w-full h-80 object-cover rounded-xl"
              loading="lazy"
            />
          </div>
        </div>
      </div>
    </section>
  );
};

export default Home;