import React from 'react';
// Simple draggable/resizable image print modal
function PrintImageModal({ url, onClose }) {
  const a4 = { width: 794, height: 1123 }; // px at 96dpi (A4 210x297mm)
  const [pos, setPos] = React.useState({ x: a4.width/4, y: a4.height/4 });
  const [size, setSize] = React.useState({ w: a4.width/2, h: a4.height/2 });
  const [drag, setDrag] = React.useState(null);
  const [resize, setResize] = React.useState(null);
  const imgRef = React.useRef();

  React.useEffect(() => {
    function onMove(e) {
      if (drag) {
        setPos({ x: drag.startX + (e.clientX - drag.mouseX), y: drag.startY + (e.clientY - drag.mouseY) });
      } else if (resize) {
        setSize({ w: Math.max(40, resize.startW + (e.clientX - resize.mouseX)), h: Math.max(40, resize.startH + (e.clientY - resize.mouseY)) });
      }
    }
    function onUp() { setDrag(null); setResize(null); }
    if (drag || resize) {
      window.addEventListener('mousemove', onMove);
      window.addEventListener('mouseup', onUp);
      return () => { window.removeEventListener('mousemove', onMove); window.removeEventListener('mouseup', onUp); };
    }
  }, [drag, resize]);

  function handlePrint() {
    const printWin = window.open('', '_blank');
    if (!printWin) return alert('Popup blocked.');
    printWin.document.write(`<!doctype html><html><head><title>Print</title><style>body{margin:0;}@media print{@page{size:A4;}}</style></head><body style='margin:0;padding:0;'><div style='width:${a4.width}px;height:${a4.height}px;position:relative;background:#fff;'><img src='${url}' style='position:absolute;left:${pos.x}px;top:${pos.y}px;width:${size.w}px;height:${size.h}px;object-fit:contain;'/></div><script>window.onload=function(){window.focus();window.print();}</script></body></html>`);
    printWin.document.close();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-60">
      <div className="bg-white rounded-2xl shadow-2xl p-4 w-auto max-w-full max-h-full relative">
        <div className="flex items-center justify-between mb-2">
          <div className="font-semibold">Arrange Image for Printing (A4)</div>
          <button onClick={onClose} className="px-3 py-1 bg-gray-100 rounded">Close</button>
        </div>
        <div className="overflow-auto border bg-gray-100" style={{ width: a4.width+8, height: a4.height+8 }}>
          <div style={{ width: a4.width, height: a4.height, position: 'relative', background: '#fff', margin: 4 }}>
            <img
              ref={imgRef}
              src={url}
              alt="To print"
              style={{
                position: 'absolute',
                left: pos.x, top: pos.y,
                width: size.w, height: size.h,
                cursor: drag ? 'grabbing' : 'grab',
                userSelect: 'none',
                objectFit: 'contain',
                boxShadow: '0 0 0 2px #2563eb',
                borderRadius: 8,
              }}
              draggable={false}
              onMouseDown={e => setDrag({ mouseX: e.clientX, mouseY: e.clientY, startX: pos.x, startY: pos.y })}
            />
            {/* Resize handle (bottom right) */}
            <div
              style={{
                position: 'absolute',
                left: pos.x + size.w - 12,
                top: pos.y + size.h - 12,
                width: 24, height: 24,
                background: '#2563eb',
                borderRadius: 12,
                cursor: 'nwse-resize',
                zIndex: 10,
                display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: 'bold',
                boxShadow: '0 1px 4px #0002',
              }}
              onMouseDown={e => { e.stopPropagation(); setResize({ mouseX: e.clientX, mouseY: e.clientY, startW: size.w, startH: size.h }); }}
            >↘</div>
          </div>
        </div>
        <div className="flex justify-end gap-3 mt-4">
          <button onClick={handlePrint} className="px-4 py-2 bg-blue-600 text-white rounded-lg">Print</button>
        </div>
      </div>
    </div>
  );
}
import api from '../../api/axios';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircleIcon, XCircleIcon, ArrowRightOnRectangleIcon } from '@heroicons/react/24/outline';

export default function StudentProfileModal({ show, onHide, profile = {}, onApprove, onReject, onRefresh }) {
  if (!profile) return null;
  const student = profile.student || profile;
  const docs = profile.documents_status || [];
  const notifications = profile.notifications || [];
  const apiBase = api.defaults && api.defaults.baseURL ? api.defaults.baseURL.replace(/\/$/, '') : '';
  const [showFeedbackModal, setShowFeedbackModal] = React.useState(false);
  const [feedbackText, setFeedbackText] = React.useState('');
  const [feedbackStatus, setFeedbackStatus] = React.useState('');

  async function reviewDocument(documentId, status) {
    if (!documentId) return;
    const notes = window.prompt('Optional admin notes (leave blank if none):') || '';
    // ...implement review logic here...
  }
  function buildFileUrl(path) {
    if (!path) return null;
    if (path.startsWith('http://') || path.startsWith('https://')) return path;
    // ensure leading slash
    // If path already points to storage (Storage::url), it may include '/storage/...'
    if (path.startsWith('/storage') || path.startsWith('storage/')) {
      const p = path.startsWith('/') ? path : `/${path}`;
      return apiBase ? `${apiBase}${p}` : p;
    }

    // For files stored via the 'public' disk, Laravel exposes them under '/storage/{path}'
    const storagePath = path.startsWith('/') ? `/storage${path}` : `/storage/${path}`;
    return apiBase ? `${apiBase}${storagePath}` : storagePath;
  }

  function previewFile(path) {
    const url = buildFileUrl(path);
    if (!url) return;
    window.open(url, '_blank');
  }

  const [printImageUrl, setPrintImageUrl] = React.useState(null);
  function printFile(path) {
    const url = buildFileUrl(path);
    if (!url) return;
    const ext = url.split('?')[0].split('.').pop().toLowerCase();
    if (["png","jpg","jpeg","gif","webp","bmp"].includes(ext)) {
      setPrintImageUrl(url);
    } else {
      // fallback: open in new tab for pdf/other
      try {
        const w = window.open('', '_blank');
        if (!w) { alert('Popup blocked. Please allow popups to print.'); return; }
        w.document.write(`<!doctype html><html><head><title>Print</title></head><body style="margin:0;padding:0;"><iframe src="${url}" style="width:100%;height:100vh;border:none;" onload="window.focus();window.print();"></iframe></body></html>`);
        w.document.close();
      } catch (err) {
        alert('Unable to open print window. You can preview the file and use the browser print manually.');
      }
    }
  }
  if (!show && !printImageUrl) return null;

  return (
    <div>
      {printImageUrl && <PrintImageModal url={printImageUrl} onClose={() => setPrintImageUrl(null)} />}
      <AnimatePresence>
        {show && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="bg-white rounded-2xl shadow-2xl p-8 w-full max-w-4xl max-h-[90vh] overflow-y-auto">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h2 className="text-2xl font-bold">{student.name}</h2>
                  <p className="text-sm text-gray-600">{student.email}</p>
                  <p className="text-sm text-gray-600">{student.program || student.school || '-'}</p>
                  <p className="text-sm text-gray-600">{student.contact_number || student.phone || '-'}</p>
                  <p className="text-xs text-gray-500 mt-1">Status: {student.is_approved ? 'Approved' : 'Pending'}</p>
                </div>
                <div className="flex items-center space-x-2">
                  {!student.is_approved && onApprove && (
                    <button onClick={() => onApprove(student.id)} className="px-4 py-2 bg-green-600 text-white rounded-lg shadow hover:bg-green-700 transition">Approve</button>
                  )}
                  {!student.is_approved && onReject && (
                    <button onClick={() => onReject(student.id)} className="px-4 py-2 bg-red-600 text-white rounded-lg shadow hover:bg-red-700 transition">Reject</button>
                  )}
                  <button onClick={onHide} className="px-4 py-2 bg-gray-100 rounded-lg">Close</button>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-gray-50 rounded-xl p-6">
                  <h3 className="font-semibold text-lg mb-3">Uploaded Documents</h3>
                  <div className="space-y-4">
                    {docs.length === 0 ? (
                      <div className="text-sm text-gray-500">No documents uploaded</div>
                    ) : (
                      docs.map((d, i) => (
                        <div key={i} className="p-4 bg-white rounded-lg border border-gray-100 shadow-sm">
                          <div className="flex items-center justify-between">
                            <div className="min-w-0">
                              <div className="text-base font-medium truncate">{d.requirement?.name || d.requirement?.title || 'Requirement'}</div>
                              <div className="text-sm text-gray-500 mt-1">Status: <span className="font-medium">{d.document?.status || 'Not submitted'}</span></div>
                              {d.document?.admin_notes && <div className="text-sm text-red-600 mt-2">Admin notes: {d.document.admin_notes}</div>}
                            </div>
                            <div className="flex items-center space-x-3">
                              <div className="text-sm text-gray-400">{d.document?.created_at ? new Date(d.document.created_at).toLocaleDateString() : ''}</div>
                              {d.document && d.document.status === 'pending' && (
                                <>
                                  <button onClick={() => reviewDocument(d.document.id, 'approved')} className="px-3 py-1 bg-green-600 text-white rounded-md">Approve</button>
                                  <button onClick={() => reviewDocument(d.document.id, 'rejected')} className="px-3 py-1 bg-red-600 text-white rounded-md">Reject</button>
                                </>
                              )}
                              {d.document && (d.document.file_url || d.document.file_path) && (
                                <>
                                  <button onClick={() => previewFile(d.document.file_url || d.document.file_path)} className="px-3 py-1 bg-gray-200 text-gray-700 rounded-md">Preview</button>
                                </>
                              )}
                              {d.document && d.document.status === 'approved' && (
                                <span className="text-sm text-green-600">Approved</span>
                              )}
                              {d.document && d.document.status === 'rejected' && (
                                <span className="text-sm text-red-600">Rejected</span>
                              )}
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
                <div className="bg-gray-50 rounded-xl p-6">
                  <h3 className="font-semibold text-lg mb-3">Notifications</h3>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between mb-2">
                      <div className="text-sm text-gray-600">Recent notifications are shown below. You can send feedback to the student which will appear in their tracking.</div>
                      <div>
                        <button onClick={() => { setFeedbackText(''); setFeedbackStatus(''); setShowFeedbackModal(true); }} className="px-3 py-1 bg-blue-600 text-white rounded-md text-sm">Feedback</button>
                      </div>
                    </div>
                    {notifications.length === 0 ? <div className="text-sm text-gray-500">No notifications</div> : notifications.map(n => (
                      <div key={n.id} className="p-4 bg-white rounded-lg border border-gray-100 shadow-sm">
                        <div className="flex items-center justify-between">
                          <div className="min-w-0">
                            <div className="text-sm font-medium truncate">{n.title}</div>
                            <div className="text-sm text-gray-500 truncate mt-1">{n.message}</div>
                            {n.admin && <div className="text-xs text-gray-400 mt-1">From: {n.admin.name}</div>}
                          </div>
                          <div className="text-xs text-gray-400">{n.created_at ? new Date(n.created_at).toLocaleDateString() : ''}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
              {/* Application / Answers section */}
              {(student.application_text || student.application || student.reason || student.why || student.why_apply) && (
                <div className="mt-6 bg-white rounded-lg p-4 border border-gray-100">
                  <h3 className="font-semibold mb-2">Application</h3>
                  <p className="text-sm text-gray-700 whitespace-pre-wrap">{student.application_text || student.application || student.reason || student.why || student.why_apply}</p>
                </div>
              )}
              {/* Feedback Modal (admin sends feedback to student) */}
              <AnimatePresence>
                {showFeedbackModal && (
                  <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
                    <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="bg-white rounded-2xl shadow-2xl p-6 w-full max-w-md">
                      <div className="flex items-center justify-between mb-4">
                        <h3 className="text-lg font-semibold">Send Feedback to {student.name}</h3>
                        <button onClick={() => setShowFeedbackModal(false)} className="p-2 hover:bg-gray-100 rounded-md">Close</button>
                      </div>
                      <div>
                        <textarea value={feedbackText} onChange={(e) => setFeedbackText(e.target.value)} rows={6} className="w-full p-3 border border-gray-300 rounded-lg" placeholder="Type feedback here... (this will be visible to the student in their tracking)"></textarea>
                        {feedbackStatus && <div className={`mt-3 text-sm ${feedbackStatus.includes('Failed') ? 'text-red-600' : 'text-green-600'}`}>{feedbackStatus}</div>}
                        <div className="flex justify-end space-x-3 mt-4">
                          <button onClick={() => setShowFeedbackModal(false)} className="px-4 py-2 bg-gray-100 rounded-lg">Cancel</button>
                          <button onClick={async () => {
                            if (!feedbackText || feedbackText.trim().length === 0) { setFeedbackStatus('Please enter feedback before sending.'); return; }
                            setFeedbackStatus('Sending feedback...');
                            try {
                              try { await api.get('/sanctum/csrf-cookie'); } catch (e) { /* ignore */ }
                              const res = await api.post('/api/v1/admin/notifications/send', { user_id: student.id, title: `Feedback from Admin`, message: feedbackText.trim(), type: 'document_feedback' });
                              if (res && res.data) {
                                setFeedbackStatus('Feedback sent successfully.');
                                // refresh parent profile so the new notification appears
                                if (onRefresh && typeof onRefresh === 'function') {
                                  try { onRefresh(student.id); } catch (e) { /* ignore */ }
                                }
                                setTimeout(() => { setShowFeedbackModal(false); setFeedbackStatus(''); }, 800);
                              } else {
                                throw new Error('Failed to send feedback');
                              }
                            } catch (err) {
                              console.error('Error sending feedback:', err);
                              setFeedbackStatus('Failed to send feedback. Please try again.');
                            }
                          }} className="px-4 py-2 bg-blue-600 text-white rounded-lg">Send Feedback</button>
                        </div>
                      </div>
                    </motion.div>
                  </div>
                )}
              </AnimatePresence>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
