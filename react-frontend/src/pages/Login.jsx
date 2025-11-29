import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeftIcon } from '@heroicons/react/24/outline';
import { login, getMe } from '../api/Auth';
import { getCsrfToken } from "../api/axios";
import { useNavigate } from "react-router-dom";

const MinsuColors = {
  primary: '#0A3922',
  secondary: '#13623C',
  accent: '#1F8E5A',
  lime: '#C3F251',
  gold: '#F4C55F'
};

export default function Login(){
  const [form, setForm] = useState({ email: '', password: '' });
  const [msg, setMsg] = useState('');
  const [success, setSuccess] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();

  async function handleSubmit(e) {
    e.preventDefault();
    setIsLoading(true);
    setMsg('');
    setSuccess(false);
    try {
      // Try login flow (login -> get current user)
      const doLoginFlow = async () => {
        await login(form.email, form.password);
        // small delay to allow cookies to be set in some environments
        await new Promise(res => setTimeout(res, 150));
        return await getMe();
      };

      const meRes = await doLoginFlow();
      const role = meRes.data?.user?.role?.toLowerCase();
      const approved = !!meRes.data?.user?.is_approved;
      setSuccess(true);
      // If student and not yet approved, block dashboard access
      if (role === 'student' && !approved) {
        setMsg('Your account is pending admin approval. Please check back later.');
        setSuccess(false);
        return;
      }
      setMsg('Login successful! Redirecting...');
      // Directly navigate to the destination (skip loading screen)
      setTimeout(() => {
        navigate(role === 'admin' ? '/admin' : '/alumni', { replace: true });
      }, 300);
    } catch (err) {
      console.error('Login error:', err);
      if (err.code === 'NO_CSRF') {
        setMsg('No CSRF cookie received from the server. Make sure the frontend origin is allowed in backend CORS and SANCTUM_STATEFUL_DOMAINS.');
        setSuccess(false);
        return;
      }
      if (err.response?.status === 419) {
        // Attempt to refresh CSRF cookie and retry once
        setMsg('Session expired or CSRF token mismatch. Refreshing and retrying...');
        try {
          await getCsrfToken();
          await new Promise(res => setTimeout(res, 150));
          const retryMe = await (async () => {
            await login(form.email, form.password);
            await new Promise(res => setTimeout(res, 150));
            return await getMe();
          })();
          const role = retryMe.data?.user?.role?.toLowerCase();
          setSuccess(true);
          setMsg('Login successful! Redirecting...');
          setTimeout(() => {
            navigate(role === 'admin' ? '/admin' : '/student', { replace: true });
          }, 300);
          return;
        } catch (retryErr) {
          console.error('Retry login error:', retryErr);
          setMsg('Session still invalid. Please refresh the page and try again.');
          setSuccess(false);
        }
      } else if (err.response?.status === 500) {
        setMsg('Server error. Please try again later or contact support.');
      } else if (err.message === 'Network Error') {
        setMsg('Cannot connect to backend. Please check your internet or backend server.');
      } else {
        setMsg(err.response?.data?.message || 'Login failed. Please check your credentials.');
      }
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div
      className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden"
      style={{
        backgroundImage: `radial-gradient(circle at 20% 20%, rgba(195, 242, 81, 0.18), transparent 45%),
          radial-gradient(circle at 80% 0%, rgba(255,255,255,0.15), transparent 35%),
          linear-gradient(135deg, #051e12 0%, #0f4b2c 45%, #1f8f5d 75%, #bff14a 100%)`
      }}
    >
      {/* Decorative elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-8 right-16 w-36 h-36 rounded-full bg-white/10 blur-3xl"></div>
        <div className="absolute -bottom-24 left-8 w-44 h-44 rounded-full bg-emerald-500/40 blur-3xl opacity-70"></div>
        <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-black/10 to-transparent"></div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-md w-full relative z-10"
      >
        <div className="bg-white/95 backdrop-blur-md rounded-3xl shadow-2xl overflow-hidden border border-white/40">
          {/* Header with Logo */}
          <div
            className="relative p-8 pb-6"
            style={{
              background: `linear-gradient(145deg, ${MinsuColors.primary} 0%, ${MinsuColors.secondary} 40%, ${MinsuColors.accent} 70%, ${MinsuColors.lime} 100%)`
            }}
          >
            <div className="absolute top-4 left-4">
              <a href="/" className="hover:bg-white/20 p-2 rounded-full transition-all inline-block">
                <ArrowLeftIcon className="h-5 w-5 text-white" />
              </a>
            </div>
            
            {/* MinSU Logo */}
            <div className="flex flex-col items-center justify-center pt-2">
              <div className="bg-white rounded-full p-3 shadow-lg mb-4">
                <img 
                  src="https://tse4.mm.bing.net/th/id/OIP.wcf5H6n81eX0GVXnJPIOrwHaHa?rs=1&pid=ImgDetMain" 
                  alt="MinSU Logo" 
                  className="w-20 h-20 object-contain"
                />
              </div>
              <h1 className="text-2xl font-bold text-white text-center">Welcome Back</h1>
              <p className="text-white/90 text-sm mt-2 text-center tracking-wide uppercase">Mindoro State University</p>
              <p className="text-white/80 text-xs mt-1 text-center">Alumni Yearbook · Bongabong Campus</p>
            </div>
          </div>

          <form onSubmit={handleSubmit} method="post" className="p-8 space-y-6">
            <div className="space-y-5">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Email Address
                </label>
                <input 
                  type="email"
                  placeholder="Enter your email"
                  value={form.email}
                  onChange={e => setForm({...form, email: e.target.value})}
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-emerald-400 focus:border-transparent transition-all disabled:opacity-50 outline-none bg-white"
                  onFocus={(e) => e.target.style.borderColor = MinsuColors.accent}
                  onBlur={(e) => e.target.style.borderColor = '#e5e7eb'}
                  disabled={isLoading}
                  id="email"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Password
                </label>
                <input 
                  type="password"
                  placeholder="Enter your password"
                  value={form.password}
                  onChange={e => setForm({...form, password: e.target.value})}
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-emerald-400 focus:border-transparent transition-all disabled:opacity-50 outline-none bg-white"
                  onFocus={(e) => e.target.style.borderColor = MinsuColors.accent}
                  onBlur={(e) => e.target.style.borderColor = '#e5e7eb'}
                  disabled={isLoading}
                  id="password"
                  required
                />
              </div>
            </div>

            {/* Error/Success Message */}
            {msg && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className={`p-3 rounded-xl text-sm ${
                  success 
                    ? 'bg-green-50 text-green-700 border border-green-200' 
                    : 'bg-red-50 text-red-700 border border-red-200'
                }`}
              >
                {msg}
              </motion.div>
            )}

            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              type="submit"
              disabled={isLoading}
              className="w-full text-white py-3.5 rounded-xl font-semibold shadow-lg hover:shadow-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              style={{
                background: `linear-gradient(120deg, ${MinsuColors.secondary} 0%, ${MinsuColors.accent} 55%, ${MinsuColors.lime} 100%)`,
                boxShadow: '0 15px 35px rgba(18, 82, 54, 0.25)'
              }}
            >
              {isLoading ? (
                <>
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  <span>Signing In...</span>
                </>
              ) : (
                'Sign In'
              )}
            </motion.button>

            <div className="text-center pt-2">
              <p className="text-gray-600 text-sm">
                Don't have an account?{' '}
                <button
                  type="button"
                  onClick={() => navigate('/register')}
                  className="font-semibold hover:underline transition-colors"
                  style={{ color: MinsuColors.accent }}
                >
                  Create one here
                </button>
              </p>
            </div>
          </form>
        </div>

        {/* Footer Text */}
        <div className="text-center mt-6">
          <p className="text-white/80 text-sm">© 2025 Mindoro State University · Bongabong Campus</p>
        </div>
      </motion.div>
    </div>
  );
}