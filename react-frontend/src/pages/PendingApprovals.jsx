import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  AcademicCapIcon,
  ArrowLeftIcon,
  CheckCircleIcon,
  XCircleIcon,
  ClockIcon,
  PhoneIcon,
  CalendarIcon,
  DocumentIcon,
  EyeIcon,
  UserIcon
} from '@heroicons/react/24/outline';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';
import TopProgress from '../components/TopProgress';

const MinsuColors = {
  primary: '#0B3D2E',
  secondary: '#1E6B52',
  accent: '#2A9375',
  gold: '#D4AF37',
  light: '#F8FAFC',
  dark: '#06281E'
};

export default function PendingApprovals() {
  const navigate = useNavigate();
  const [pendingList, setPendingList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [processingId, setProcessingId] = useState(null);
  const [selectedUser, setSelectedUser] = useState(null);
  const [showDiplomaModal, setShowDiplomaModal] = useState(false);

  useEffect(() => {
    fetchPendingUsers();
  }, []);

  async function fetchPendingUsers() {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/api/v1/admin/pending/summary');
      // Backend now returns full URLs, no need to prepend
      setPendingList(res.data || []);
    } catch (err) {
      console.error('Failed to load pending approvals:', err);
      setError(err.response?.data?.message || 'Failed to load pending registrations');
    } finally {
      setLoading(false);
    }
  }

  async function handleApprove(userId) {
    setProcessingId(userId);
    try {
      await api.post(`/api/v1/admin/approve/${userId}`);
      setPendingList(prev => prev.filter(u => u.id !== userId));
      // Optional: show success toast
    } catch (err) {
      console.error('Approve failed:', err);
      alert(err.response?.data?.message || 'Failed to approve user');
    } finally {
      setProcessingId(null);
    }
  }

  async function handleReject(userId) {
    if (!confirm('Are you sure you want to reject this registration? This will delete the account.')) return;
    setProcessingId(userId);
    try {
      await api.delete(`/api/v1/admin/reject/${userId}`);
      setPendingList(prev => prev.filter(u => u.id !== userId));
    } catch (err) {
      console.error('Reject failed:', err);
      alert(err.response?.data?.message || 'Failed to reject user');
    } finally {
      setProcessingId(null);
    }
  }

  function openDiplomaPreview(user) {
    setSelectedUser(user);
    setShowDiplomaModal(true);
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-100">
      <TopProgress loading={loading} />

      {/* Header */}
      <div 
        className="shadow-lg"
        style={{ background: `linear-gradient(135deg, ${MinsuColors.primary} 0%, ${MinsuColors.secondary} 50%, ${MinsuColors.accent} 100%)` }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button
                onClick={() => navigate('/admin')}
                className="p-2 rounded-xl bg-white/20 backdrop-blur-sm hover:bg-white/30 transition-all text-white"
              >
                <ArrowLeftIcon className="w-5 h-5" />
              </button>
              <div className="flex items-center gap-3">
                <div className="p-3 rounded-xl bg-white/20 backdrop-blur-sm">
                  <ClockIcon className="w-8 h-8 text-white" />
                </div>
                <div>
                  <h1 className="text-3xl font-black text-white tracking-tight">Pending Approvals</h1>
                  <p className="text-white/90 text-sm">Review and approve alumni registrations</p>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="bg-white/20 backdrop-blur-sm px-4 py-2 rounded-xl text-white font-semibold">
                {pendingList.length} Pending
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-6 p-4 bg-red-50 border-l-4 border-red-500 rounded-lg"
          >
            <p className="text-red-800 font-medium">{error}</p>
          </motion.div>
        )}

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map(i => (
              <div key={i} className="bg-white rounded-2xl shadow-lg p-6 animate-pulse">
                <div className="h-6 bg-gray-200 rounded w-3/4 mb-4"></div>
                <div className="h-4 bg-gray-200 rounded w-1/2 mb-2"></div>
                <div className="h-4 bg-gray-200 rounded w-2/3 mb-2"></div>
                <div className="h-32 bg-gray-200 rounded mt-4"></div>
              </div>
            ))}
          </div>
        ) : pendingList.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-2xl shadow-lg p-12 text-center"
          >
            <CheckCircleIcon className="w-20 h-20 mx-auto mb-4 text-green-500" />
            <h3 className="text-2xl font-bold text-gray-900 mb-2">All Caught Up!</h3>
            <p className="text-gray-600">No pending registrations to review at the moment.</p>
          </motion.div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {pendingList.map((user, idx) => (
              <motion.div
                key={user.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.05 }}
                className="bg-white rounded-2xl shadow-lg hover:shadow-2xl transition-all overflow-hidden border border-gray-100"
              >
                {/* Card Header */}
                <div 
                  className="px-6 py-4 text-white"
                  style={{ background: `linear-gradient(135deg, ${MinsuColors.primary}, ${MinsuColors.accent})` }}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-14 h-14 rounded-full overflow-hidden bg-white/20 flex-shrink-0 border-2 border-white/50">
                      {user.profile_picture_url ? (
                        <img 
                          src={user.profile_picture_url} 
                          alt={user.full_name}
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            // Fallback to icon on error
                            const parent = e.target.parentElement;
                            e.target.style.display = 'none';
                            const icon = document.createElement('div');
                            icon.innerHTML = '<svg class="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"></path></svg>';
                            icon.className = 'w-full h-full flex items-center justify-center';
                            parent.appendChild(icon);
                          }}
                        />
                      ) : (
                        <UserIcon className="w-full h-full p-3 text-white" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="text-lg font-bold truncate">{user.full_name}</h3>
                      <p className="text-xs text-white/80">Submitted {new Date(user.submitted_at).toLocaleDateString()}</p>
                    </div>
                  </div>
                </div>

                {/* Card Body */}
                <div className="p-6 space-y-4">
                  {/* Program/Course */}
                  <div className="flex items-start gap-3">
                    <AcademicCapIcon className="w-5 h-5 text-gray-400 flex-shrink-0 mt-0.5" />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs text-gray-500 uppercase font-semibold mb-1">Program/Course</p>
                      <p className="text-sm font-medium text-gray-900 break-words">{user.program_course || 'Not specified'}</p>
                    </div>
                  </div>

                  {/* Batch Year */}
                  <div className="flex items-start gap-3">
                    <CalendarIcon className="w-5 h-5 text-gray-400 flex-shrink-0 mt-0.5" />
                    <div className="flex-1">
                      <p className="text-xs text-gray-500 uppercase font-semibold mb-1">Batch Year</p>
                      <p className="text-sm font-medium text-gray-900">{user.batch_year || 'Not specified'}</p>
                    </div>
                  </div>

                  {/* Contact */}
                  <div className="flex items-start gap-3">
                    <PhoneIcon className="w-5 h-5 text-gray-400 flex-shrink-0 mt-0.5" />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs text-gray-500 uppercase font-semibold mb-1">Contact Number</p>
                      <p className="text-sm font-medium text-gray-900 break-words">{user.contact || 'Not provided'}</p>
                    </div>
                  </div>

                  {/* Diploma Preview */}
                  <div className="pt-3 border-t border-gray-100">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <DocumentIcon className="w-5 h-5 text-gray-400" />
                        <p className="text-xs text-gray-500 uppercase font-semibold">Diploma</p>
                      </div>
                      {user.diploma_url && (
                        <button
                          onClick={() => openDiplomaPreview(user)}
                          className="text-xs font-semibold px-3 py-1 rounded-lg transition-all flex items-center gap-1 hover:scale-105"
                          style={{ color: MinsuColors.accent, background: `${MinsuColors.accent}15` }}
                        >
                          <EyeIcon className="w-4 h-4" />
                          View
                        </button>
                      )}
                    </div>
                    {user.diploma_url ? (
                      <div 
                        className="w-full h-32 rounded-lg overflow-hidden cursor-pointer border-2 border-gray-200 hover:border-[var(--accent)] transition-all relative bg-gray-50"
                        style={{ '--accent': MinsuColors.accent }}
                        onClick={() => openDiplomaPreview(user)}
                      >
                        <img
                          src={user.diploma_url}
                          alt="Diploma"
                          className="w-full h-full object-cover hover:scale-110 transition-transform"
                          onError={(e) => {
                            // Show error state if image fails to load
                            e.target.style.display = 'none';
                            const parent = e.target.parentElement;
                            const errorDiv = document.createElement('div');
                            errorDiv.className = 'absolute inset-0 flex flex-col items-center justify-center text-gray-400 text-xs';
                            errorDiv.innerHTML = '<svg class="w-12 h-12 mb-2 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path></svg><p>Image failed to load</p>';
                            parent.appendChild(errorDiv);
                          }}
                        />
                      </div>
                    ) : (
                      <div className="w-full h-32 rounded-lg bg-gray-100 flex items-center justify-center border-2 border-dashed border-gray-300">
                        <p className="text-gray-400 text-sm">No diploma uploaded</p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Card Footer - Action Buttons */}
                <div className="px-6 pb-6 flex gap-3">
                  <button
                    onClick={() => handleReject(user.id)}
                    disabled={processingId === user.id}
                    className="flex-1 px-4 py-3 rounded-xl font-semibold transition-all flex items-center justify-center gap-2 bg-red-50 text-red-600 hover:bg-red-100 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {processingId === user.id ? (
                      <div className="w-5 h-5 border-2 border-red-600 border-t-transparent rounded-full animate-spin"></div>
                    ) : (
                      <>
                        <XCircleIcon className="w-5 h-5" />
                        Reject
                      </>
                    )}
                  </button>
                  <button
                    onClick={() => handleApprove(user.id)}
                    disabled={processingId === user.id}
                    className="flex-1 px-4 py-3 rounded-xl font-semibold text-white transition-all flex items-center justify-center gap-2 hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg"
                    style={{ background: `linear-gradient(135deg, ${MinsuColors.primary}, ${MinsuColors.accent})` }}
                  >
                    {processingId === user.id ? (
                      <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    ) : (
                      <>
                        <CheckCircleIcon className="w-5 h-5" />
                        Approve
                      </>
                    )}
                  </button>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>

      {/* Diploma Preview Modal */}
      <AnimatePresence>
        {showDiplomaModal && selectedUser && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4"
            onClick={() => setShowDiplomaModal(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden"
              onClick={e => e.stopPropagation()}
            >
              <div 
                className="px-6 py-4 flex items-center justify-between text-white"
                style={{ background: `linear-gradient(135deg, ${MinsuColors.primary}, ${MinsuColors.accent})` }}
              >
                <div>
                  <h3 className="text-xl font-bold">{selectedUser.full_name}</h3>
                  <p className="text-sm text-white/80">Diploma Preview</p>
                </div>
                <button
                  onClick={() => setShowDiplomaModal(false)}
                  className="p-2 rounded-lg bg-white/20 hover:bg-white/30 transition-all"
                >
                  <XCircleIcon className="w-6 h-6" />
                </button>
              </div>
              <div className="p-6 overflow-auto max-h-[calc(90vh-80px)]">
                {selectedUser.diploma_url ? (
                  <div className="relative">
                    <img
                      src={selectedUser.diploma_url}
                      alt="Diploma Full View"
                      className="w-full h-auto rounded-lg shadow-lg"
                      onError={(e) => {
                        e.target.style.display = 'none';
                        const parent = e.target.parentElement;
                        const errorDiv = document.createElement('div');
                        errorDiv.className = 'text-center py-12 text-red-500';
                        errorDiv.innerHTML = '<svg class="w-20 h-20 mx-auto mb-4 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg><p class="font-semibold">Failed to load diploma image</p><p class="text-sm text-gray-500 mt-2">The image file may be missing or corrupted</p>';
                        parent.appendChild(errorDiv);
                      }}
                    />
                  </div>
                ) : (
                  <div className="text-center py-12 text-gray-500">
                    <DocumentIcon className="w-20 h-20 mx-auto mb-4 opacity-50" />
                    <p>No diploma image available</p>
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
