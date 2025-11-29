import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { XCircleIcon } from '@heroicons/react/24/outline';

export default function ApplicationViewModal({ show, onClose, application, onApprove, onReject }) {
  const [loading, setLoading] = useState(false);

  if (!show || !application) return null;

  const handleAction = async (action) => {
    if (!application.id) return;
    setLoading(true);
    try {
      if (action === 'approve') {
        await onApprove(application.id);
      } else if (action === 'reject') {
        await onReject(application.id);
      }
    } catch (e) {
      // ignore, parent handles errors
    } finally {
      setLoading(false);
      onClose();
    }
  };

  return (
    <AnimatePresence>
      {show && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="bg-white rounded-2xl shadow-2xl p-6 w-full max-w-xl">
            <div className="flex items-start justify-between mb-4">
              <div>
                <h2 className="text-2xl font-bold">Application Details</h2>
                <p className="text-sm text-gray-600">Review applicant information and take action.</p>
              </div>
              <button onClick={onClose} className="p-2 rounded-md hover:bg-gray-100">
                <XCircleIcon className="h-6 w-6 text-gray-600" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <div className="text-xs text-gray-500">Full Name</div>
                <div className="text-lg font-medium">{application.name}</div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <div className="text-xs text-gray-500">Email</div>
                  <div className="text-sm">{application.email}</div>
                </div>
                <div>
                  <div className="text-xs text-gray-500">Contact</div>
                  <div className="text-sm">{application.contact_number || '-'}</div>
                </div>
              </div>

              <div>
                <div className="text-xs text-gray-500">Application</div>
                <div className="text-sm whitespace-pre-wrap bg-gray-50 p-3 rounded-md">{application.reason || '-'}</div>
              </div>

              <div className="flex justify-end space-x-3">
                <button onClick={onClose} className="px-4 py-2 bg-gray-100 rounded-lg">Close</button>
                <button disabled={loading} onClick={() => handleAction('reject')} className="px-4 py-2 bg-red-600 text-white rounded-lg">Reject</button>
                <button disabled={loading} onClick={() => handleAction('approve')} className="px-4 py-2 bg-green-600 text-white rounded-lg">Approve</button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
