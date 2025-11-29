import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

export default function Loading() {
  const location = useLocation();
  const navigate = useNavigate();
  const dest = location.state?.to || new URLSearchParams(location.search).get('to') || '/student';

  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let mounted = true;
    const interval = setInterval(() => {
      setProgress(p => {
        const next = Math.min(100, p + Math.floor(Math.random() * 12) + 8);
        if (next >= 100) {
          clearInterval(interval);
          setTimeout(() => {
            if (mounted) navigate(dest, { replace: true });
          }, 400);
        }
        return next;
      });
    }, 300);

    return () => {
      mounted = false;
      clearInterval(interval);
    };
  }, [dest, navigate]);

  // Calculate circle properties
  const radius = 60;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (progress / 100) * circumference;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Logo/Brand */}
        <div className="text-center mb-8">
          <div className="w-16 h-16 mx-auto mb-4 bg-gradient-to-r from-blue-600 to-purple-600 rounded-xl flex items-center justify-center shadow-lg">
            <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
          </div>
          <h1 className="text-2xl font-bold text-gray-800 mb-1">EduDashboard</h1>
          <p className="text-gray-600 text-sm">Loading your educational experience</p>
        </div>

        {/* Main Card */}
        <div className="bg-white rounded-2xl shadow-xl p-8 border border-gray-100">
          {/* Circular Progress */}
          <div className="flex justify-center mb-6">
            <div className="relative">
              <svg className="w-32 h-32 transform -rotate-90" viewBox="0 0 140 140">
                {/* Background circle */}
                <circle
                  cx="70"
                  cy="70"
                  r={radius}
                  stroke="#e5e7eb"
                  strokeWidth="8"
                  fill="none"
                />
                {/* Progress circle */}
                <circle
                  cx="70"
                  cy="70"
                  r={radius}
                  stroke="url(#progressGradient)"
                  strokeWidth="8"
                  fill="none"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  className="transition-all duration-300 ease-out"
                />
                <defs>
                  <linearGradient id="progressGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#3b82f6" />
                    <stop offset="100%" stopColor="#8b5cf6" />
                  </linearGradient>
                </defs>
              </svg>
              
              {/* Percentage text */}
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="text-center">
                  <span className="text-2xl font-bold text-gray-800 block">{progress}%</span>
                  <span className="text-xs text-gray-500 mt-1">Complete</span>
                </div>
              </div>
            </div>
          </div>

          {/* Text Content */}
          <div className="text-center mb-6">
            <h3 className="text-xl font-semibold text-gray-800 mb-2">
              Preparing Your Dashboard
            </h3>
            <p className="text-gray-600 text-sm">
              We're getting everything ready for you...
            </p>
          </div>

          {/* Loading Steps */}
          <div className="flex justify-center gap-6 pt-2">
            {['Account', 'Settings', 'Courses'].map((step, index) => (
              <div key={step} className="flex items-center gap-2">
                <div className={`w-2 h-2 rounded-full transition-colors duration-300 ${
                  progress >= (index + 1) * 33 ? 'bg-green-500' : 'bg-gray-300'
                }`} />
                <span className={`text-xs font-medium transition-colors duration-300 ${
                  progress >= (index + 1) * 33 ? 'text-green-600' : 'text-gray-500'
                }`}>
                  {step}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Footer Note */}
        <div className="text-center mt-6">
          <p className="text-gray-500 text-sm">
            This will only take a moment...
          </p>
        </div>
      </div>
    </div>
  );
}