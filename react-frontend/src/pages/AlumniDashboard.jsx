import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  AcademicCapIcon,
  UserIcon,
  MapPinIcon,
  PhoneIcon,
  EnvelopeIcon,
  BriefcaseIcon,
  TrophyIcon,
  DocumentTextIcon,
  MagnifyingGlassIcon,
  ChatBubbleLeftRightIcon,
  EllipsisHorizontalIcon,
  BellIcon,
  CalendarIcon,
  NewspaperIcon,
  PencilIcon,
  CheckCircleIcon,
  PlusIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  FaceSmileIcon,
  PaperAirplaneIcon,
  PaperClipIcon,
  PhotoIcon,
  ArrowRightOnRectangleIcon,
  Bars3Icon,
  XMarkIcon,
  HomeIcon,
  UsersIcon
} from '@heroicons/react/24/outline';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';

// MinSU Color Scheme (inspired by minsu.edu.ph)
const MinsuColors = {
  primary: '#0B3D2E',      // Dark green
  secondary: '#1E6B52',    // Medium green
  accent: '#2A9375',       // Light green
  gold: '#D4AF37',         // Gold accent
  light: '#F8FAFC',        // Light background
  dark: '#06281E'          // Very dark green
};

const getBackendBaseUrl = () => {
  const envUrl = import.meta.env.VITE_BACKEND_URL && import.meta.env.VITE_BACKEND_URL.trim();
  if (envUrl) return envUrl.replace(/\/$/, '');
  if (api?.defaults?.baseURL) return api.defaults.baseURL.replace(/\/$/, '');
  return 'http://localhost:8000';
};

function buildAssetUrl(path) {
  if (!path || typeof path !== 'string') return null;
  const normalized = path.trim();
  if (!normalized) return null;
  if (/^https?:\/\//i.test(normalized)) return normalized;

  const base = getBackendBaseUrl();
  let clean = normalized.replace(/\\/g, '/').replace(/^\/+/, '');

  if (clean.startsWith('api/')) {
    return `${base}/${clean}`;
  }
  if (clean.startsWith('/api/')) {
    return `${base}${clean}`;
  }

  if (clean.startsWith('storage/')) {
    clean = clean.slice(8);
  }
  if (clean.startsWith('public/')) {
    clean = clean.slice(7);
  }

  return `${base}/api/v1/media/${clean}`;
}

export default function AlumniDashboard() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('timeline');
  const [profile, setProfile] = useState({});
  const [timeline, setTimeline] = useState([]);
  const [alumni, setAlumni] = useState([]);
  const [directoryResults, setDirectoryResults] = useState([]);
  const [events, setEvents] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [messages, setMessages] = useState([]);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [pendingChatTarget, setPendingChatTarget] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFilters, setSearchFilters] = useState({
    batch_year: '',
    program: '',
    college: '',
    section: '',
    name: '',
    employment_status: ''
  });
    const searchCategory = 'all';
  const [suggestions, setSuggestions] = useState([]);
  const [suggestionLoading, setSuggestionLoading] = useState(false);
  const [suggestionOpen, setSuggestionOpen] = useState(false);
  const [spotlightAlumni, setSpotlightAlumni] = useState(null);
  const [spotlightLoading, setSpotlightLoading] = useState(false);
  const [toast, setToast] = useState(null);
  const toastTimerRef = useRef(null);
  const directoryBootstrapRef = useRef(false);
  const [directoryLoading, setDirectoryLoading] = useState(false);
  const [directoryError, setDirectoryError] = useState(null);

  const buildSearchParams = useCallback(
    (rawQuery, filters = searchFilters) => {
      const trimmedQuery = rawQuery?.trim() || '';
      const params = {
        college: filters.college?.trim() || undefined,
        program: filters.program?.trim() || undefined,
        section: filters.section?.trim() || undefined,
        batch_year: filters.batch_year || undefined,
        employment_status: filters.employment_status || undefined,
        name: filters.name?.trim() || undefined,
      };

      if (!trimmedQuery) {
        return params;
      }

      params.q = trimmedQuery;
      params.name = trimmedQuery;

      return params;
    },
    [searchFilters]
  );
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [editSection, setEditSection] = useState(null);
  const [awards, setAwards] = useState([]);
  const [certifications, setCertifications] = useState([]);
  const [showAddAward, setShowAddAward] = useState(false);
  const [showAddCertification, setShowAddCertification] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [selectedNotification, setSelectedNotification] = useState(null);
  const [contextMenuId, setContextMenuId] = useState(null);
  const notificationsRef = useRef(null);
  const notificationModalRef = useRef(null);

  const showToast = useCallback((message, tone = 'success') => {
    if (!message) return;
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    setToast({ message, tone });
    toastTimerRef.current = setTimeout(() => setToast(null), 3500);
  }, []);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (notificationsRef.current && !notificationsRef.current.contains(event.target)) {
        setNotificationsOpen(false);
        setContextMenuId(null);
      }
      if (notificationModalRef.current && !notificationModalRef.current.contains(event.target)) {
        setContextMenuId(null);
      }
    };

    const handleEsc = (event) => {
      if (event.key === 'Escape') {
        setNotificationsOpen(false);
        setContextMenuId(null);
        setSelectedNotification(null);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEsc);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, []);

  useEffect(() => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    if (!toast) return undefined;
    toastTimerRef.current = setTimeout(() => setToast(null), 3500);
    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
    };
  }, [toast]);

  function NotificationModal({ notification, onClose, onDelete }) {
    if (!notification) return null;
    const createdLabel = notification.created_at ? new Date(notification.created_at).toLocaleString() : 'Just now';

    return (
      <AnimatePresence>
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-[70] px-4"
        >
          <motion.div
            initial={{ scale: 0.95, y: 20, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.95, y: 20, opacity: 0 }}
            className="w-full max-w-xl bg-white rounded-2xl shadow-2xl border border-gray-200 overflow-hidden"
            ref={notificationModalRef}
          >
            <div className="p-6 border-b border-gray-100 flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Announcement</p>
                <h3 className="text-2xl font-black text-gray-900 mt-1">{notification.title || 'MinSU Announcement'}</h3>
                <p className="text-xs text-gray-400 mt-1">{createdLabel}</p>
              </div>
              <button onClick={onClose} className="p-2 rounded-full hover:bg-gray-100" aria-label="Close">
                <XMarkIcon className="w-5 h-5 text-gray-500" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <p className="text-gray-700 leading-relaxed whitespace-pre-line">{notification.message}</p>
            </div>
            <div className="px-6 py-4 border-t border-gray-100 flex justify-between gap-3">
              <button
                type="button"
                onClick={onDelete}
                className="px-4 py-2 rounded-xl bg-red-50 text-red-600 font-semibold hover:bg-red-100"
              >
                Delete this notification
              </button>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl bg-gray-100 text-gray-700 font-semibold hover:bg-gray-200"
                >
                  Close
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      </AnimatePresence>
    );
  }
  useEffect(() => {
    const handleEsc = (event) => {
      if (event.key === 'Escape') {
        setSelectedNotification(null);
      }
    };

    document.addEventListener('keydown', handleEsc);
    return () => document.removeEventListener('keydown', handleEsc);
  }, [selectedNotification]);

  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (trimmed.length < 2) {
      setSuggestions([]);
      setSuggestionLoading(false);
      return;
    }

    let cancelled = false;
    setSuggestionLoading(true);
    const timer = setTimeout(async () => {
      try {
        const params = { ...buildSearchParams(trimmed), limit: 8 };
        const res = await api.get('/api/v1/alumni/suggestions', { params });
        if (!cancelled) {
          setSuggestions(Array.isArray(res.data) ? res.data : res.data?.data || []);
        }
      } catch (error) {
        if (!cancelled) {
          console.error('Suggestion fetch failed:', error);
        }
      } finally {
        if (!cancelled) {
          setSuggestionLoading(false);
        }
      }
    }, 250);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [buildSearchParams, searchQuery]);

  const loadDashboardData = useCallback(async () => {
    try {
      const res = await api.get('/api/v1/student/dashboard');
      const profileRes = await api.get('/api/v1/student/profile');
      const data = res.data || {};

      setProfile(data.user || {});
      setAwards(profileRes.data.awards || []);
      setCertifications(profileRes.data.certifications || []);
      setNotifications(data.notifications || []);

      // Mock data for development - replace with actual API calls
      setTimeline([
        { id: 1, type: 'post', content: 'Updated my employment status', timestamp: new Date().toISOString(), user: data.user?.name },
        { id: 2, type: 'achievement', content: 'Added new certification', timestamp: new Date().toISOString(), user: data.user?.name }
      ]);

      setEvents([
        { id: 1, title: 'Alumni Homecoming 2025', date: '2025-12-15', location: 'MinSU Main Campus', description: 'Annual alumni reunion' },
        { id: 2, title: 'Career Fair', date: '2025-12-01', location: 'MinSU Gymnasium', description: 'Job opportunities for alumni' }
      ]);

    } catch (error) {
      console.error('Error loading dashboard:', error);
      if (error.response?.status === 401) {
        navigate('/login');
      }
    }
  }, [navigate]);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  const loadMessages = useCallback(async () => {
    setMessagesLoading(true);
    try {
      const res = await api.get('/api/v1/messages/conversations');
      const payload = res.data;
      const list = Array.isArray(payload)
        ? payload
        : Array.isArray(payload?.data)
          ? payload.data
          : [];
      setMessages(list);
    } catch (error) {
      console.error('Error loading messages:', error);
    } finally {
      setMessagesLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMessages().catch(() => {});
  }, [loadMessages]);

  const handleDeleteNotification = useCallback(
    async (id, options = {}) => {
      if (!id) return false;
      try {
        await api.delete(`/api/v1/student/notifications/${id}`);
        setNotifications((prev) => prev.filter((notif) => notif.id !== id));
        if (selectedNotification?.id === id) {
          setSelectedNotification(null);
        }
        if (!options.silent) {
          showToast('Notification removed');
        }
        return true;
      } catch (error) {
        console.error('Failed to remove notification:', error);
        if (!options.silent) {
          showToast('Failed to remove notification', 'error');
        }
        return false;
      } finally {
        setContextMenuId(null);
      }
    },
    [selectedNotification, showToast]
  );

  const loadDirectoryBase = useCallback(async () => {
    setDirectoryError(null);
    setDirectoryLoading(true);
    try {
      const res = await api.get('/api/v1/alumni/directory');
      const payload = res.data;
      const list = Array.isArray(payload)
        ? payload
        : Array.isArray(payload?.data)
          ? payload.data
          : [];
      setAlumni(list);
      return list;
    } catch (error) {
      console.error('Failed to load alumni directory data:', error);
      setDirectoryError(error.response?.data?.message || 'Unable to load alumni directory.');
      throw error;
    } finally {
      setDirectoryLoading(false);
    }
  }, []);

  const handleSearch = useCallback(
    async (options = {}) => {
      const stayOnCurrentTab = Boolean(options.stayOnCurrentTab);
      const silent = Boolean(options.silent);
      setDirectoryError(null);
      try {
        let baseList = Array.isArray(alumni) ? alumni : [];
        if (!baseList.length) {
          baseList = await loadDirectoryBase();
        }
        setDirectoryResults([]);
        if (!stayOnCurrentTab) {
          setActiveTab('directory');
        }
        return baseList;
      } catch (error) {
        console.error('Search failed:', error);
        if (!silent) {
          showToast('Failed to load alumni directory', 'error');
        }
        if (!stayOnCurrentTab) {
          setActiveTab('directory');
        }
        throw error;
      }
    },
    [alumni, loadDirectoryBase, showToast]
  );

  const loadAlumniSpotlight = useCallback(async (alumniId) => {
    if (!alumniId) return;
    setSpotlightLoading(true);
    try {
      const res = await api.get(`/api/v1/alumni/${alumniId}`);
      setSpotlightAlumni(res.data);
    } catch (error) {
      console.error('Failed to load alumni profile:', error);
    } finally {
      setSpotlightLoading(false);
    }
  }, []);

  const handleSuggestionPick = useCallback(
    async (item) => {
      if (!item) return;
      setSearchQuery(item.name || '');
      setSuggestionOpen(false);
      const updatedFilters = {
        ...searchFilters,
        batch_year: item.batch_year || searchFilters.batch_year,
        program: item.program || searchFilters.program,
        section: item.section || searchFilters.section,
        college: item.college || searchFilters.college,
      };
      setSearchFilters(updatedFilters);
      await handleSearch({ query: item.name, filters: updatedFilters, updateBase: false });
      setActiveTab('directory');
      loadAlumniSpotlight(item.id);
    },
    [handleSearch, loadAlumniSpotlight, searchFilters]
  );

  const clearSpotlight = useCallback(() => {
    setSpotlightAlumni(null);
  }, []);

  async function handleLogout() {
    try {
      await api.post('/api/v1/logout');
    } catch (error) {
      console.error('Logout failed:', error);
    } finally {
      navigate('/login');
    }
  }

  useEffect(() => {
    if (directoryBootstrapRef.current) return;
    directoryBootstrapRef.current = true;
    loadDirectoryBase().catch(() => {});
  }, [loadDirectoryBase]);

  useEffect(() => {
    if (activeTab !== 'directory') return;
    if (alumni.length > 0 || directoryLoading) return;
    loadDirectoryBase().catch(() => {});
  }, [activeTab, alumni.length, directoryLoading, loadDirectoryBase]);

  const handleDirectoryReload = useCallback(async () => {
    const hasActiveFilters = Boolean(
      (searchFilters.batch_year || '').trim() ||
        (searchFilters.program || '').trim() ||
        (searchFilters.college || '').trim() ||
        (searchFilters.section || '').trim() ||
        (searchFilters.employment_status || '').trim() ||
        (searchFilters.name || '').trim()
    );

    try {
      await loadDirectoryBase();
      if (hasActiveFilters) {
        await handleSearch({
          stayOnCurrentTab: true,
          filters: searchFilters,
          extraParams: { per_page: 500, all: true },
          updateBase: false,
        });
      } else {
        setDirectoryResults([]);
      }
    } catch (error) {
      // errors already surfaced via state/toast
    }
  }, [handleSearch, loadDirectoryBase, searchFilters]);

  const clearPendingChatTarget = useCallback(() => {
    setPendingChatTarget(null);
  }, []);

  const handleDirectoryMessage = useCallback(
    (target) => {
      if (!target) {
        showToast('Select an alumni profile first', 'info');
        return;
      }
      const payload = {
        id: target.id,
        name: target.name || target.full_name,
        email: target.email,
        program: target.program || target.program_name,
        college: target.college || target.college_name,
        batch_year: target.batch_year,
        profile_photo_path: target.profile_photo_path || target.profile_photo_url,
      };
      setPendingChatTarget(payload);
      setActiveTab('messages');
      showToast(`Opening Messages for ${target.name || 'this alumni'}`, 'success');
    },
    [setActiveTab, setPendingChatTarget, showToast]
  );

  const handleDirectoryFiltersApply = useCallback(
    (payload = {}) => {
      const normalized = {
        batch_year: payload.batch_year || '',
        program: payload.program || '',
        college: payload.college || '',
        section: payload.section || '',
        employment_status: payload.employment_status || '',
      };
      const nextFilters = {
        ...searchFilters,
        ...normalized,
      };
      setSearchFilters(nextFilters);
      return handleSearch({
        stayOnCurrentTab: true,
        filters: nextFilters,
        extraParams: { per_page: 500, all: true },
        updateBase: false,
      });
    },
    [handleSearch, searchFilters]
  );

  const handleDirectoryFiltersReset = useCallback(async () => {
    const resetFilters = {
      ...searchFilters,
      batch_year: '',
      program: '',
      college: '',
      section: '',
      employment_status: '',
    };
    setSearchFilters(resetFilters);
    setDirectoryResults([]);
    try {
      await loadDirectoryBase();
    } catch (error) {
      // errors already handled in loader
    }
  }, [loadDirectoryBase, searchFilters]);

  const handlePrimarySearchSubmit = useCallback(
    (value) => {
      const trimmed = (value ?? searchQuery).trim();
      if (!trimmed) {
        return false;
      }

      setSearchFilters((prev) => ({
        ...prev,
        name: trimmed,
      }));

      handleSearch({ query: trimmed, updateBase: false });
      return true;
    },
    [handleSearch, searchQuery]
  );

  const colleges = [
    'College of Arts and Sciences',
    'College of Business and Management',
    'College of Computer Studies',
    'College of Criminal Justice Education',
    'College of Teacher Education',
    'Institute of Fisheries'
  ];

  const programs = [
    'Bachelor of Arts in Political Science',
    'Bachelor of Science in Entrepreneurship',
    'Bachelor of Science in Tourism Management',
    'Bachelor of Science in Hospitality Management',
    'Bachelor of Science in Information Technology',
    'Bachelor of Science in Computer Engineering',
    'Bachelor of Science in Fisheries',
    'Bachelor of Science in Criminology',
    'Bachelor of Secondary Education',
    'Bachelor of Elementary Education'
  ];
  const sections = ['Section 1', 'Section 2', 'Section 3', 'Section 4'];

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      {/* Top Navigation Bar */}
      <nav 
        className="sticky top-0 z-50 shadow-lg"
        style={{ background: `linear-gradient(135deg, ${MinsuColors.primary} 0%, ${MinsuColors.secondary} 50%, ${MinsuColors.accent} 100%)` }}
      >
        <div className="w-full px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Logo and Brand */}
            <div className="flex items-center gap-2 sm:gap-3">
              <button
                onClick={() => setSidebarOpen(!sidebarOpen)}
                className="lg:hidden p-2 rounded-lg bg-white/20 hover:bg-white/30 transition-all text-white"
              >
                <Bars3Icon className="w-5 h-5 sm:w-6 sm:h-6" />
              </button>
              <div className="flex items-center gap-2 sm:gap-3">
                <img 
                  src="https://tse4.mm.bing.net/th/id/OIP.wcf5H6n81eX0GVXnJPIOrwHaHa?rs=1&pid=ImgDetMain"
                  alt="MinSU Logo"
                  className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg object-cover bg-white/20 p-1"
                />
                <div className="hidden sm:block">
                  <h1 className="text-base sm:text-xl font-black text-white tracking-tight">MinSU E-YearBook</h1>
                  <p className="text-xs text-white/90">Alumni Network Portal</p>
                </div>
              </div>
            </div>

            {/* Search Bar (Desktop) */}
            <GlobalSearchBar
              variant="desktop"
              searchQuery={searchQuery}
              onChange={setSearchQuery}
              onSubmit={handlePrimarySearchSubmit}
              suggestions={suggestions}
              suggestionLoading={suggestionLoading}
              suggestionOpen={suggestionOpen}
              setSuggestionOpen={setSuggestionOpen}
              onSuggestionSelect={handleSuggestionPick}
            />

            {/* Right Actions */}
            <div className="flex items-center gap-2 sm:gap-3">
              <div className="relative" ref={notificationsRef}>
                <button
                  type="button"
                  onClick={() => {
                    setNotificationsOpen((prev) => !prev);
                    setContextMenuId(null);
                  }}
                  className={`relative p-2 rounded-lg transition-all ${
                    notificationsOpen ? 'bg-white/40 text-[#2A9375]' : 'bg-white/20 hover:bg-white/30 text-white'
                  }`}
                >
                  <BellIcon className="w-5 h-5 sm:w-6 sm:h-6" />
                  {notifications.length > 0 && (
                    <span className="absolute -top-1 -right-1 w-4 h-4 sm:w-5 sm:h-5 bg-red-500 text-white text-xs rounded-full flex items-center justify-center">
                      {notifications.length}
                    </span>
                  )}
                </button>

                <AnimatePresence>
                  {notificationsOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      className="absolute right-0 mt-3 w-80 sm:w-96 bg-white rounded-2xl shadow-2xl border border-gray-100 z-50"
                    >
                      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
                        <div>
                          <p className="text-sm font-semibold text-gray-900">Announcements</p>
                          <p className="text-xs text-gray-500">Stay updated with admin posts</p>
                        </div>
                        <button type="button" onClick={() => setNotificationsOpen(false)} className="p-1.5 rounded-lg hover:bg-gray-100">
                          <XMarkIcon className="w-4 h-4 text-gray-500" />
                        </button>
                      </div>

                      <div className="max-h-80 overflow-y-auto">
                        {notifications.length === 0 ? (
                          <div className="px-4 py-6 text-sm text-gray-500 text-center">No announcements yet.</div>
                        ) : (
                          notifications.map((notif) => (
                            <div key={notif.id || `${notif.title}-${notif.created_at}` } className="border-b border-gray-100 last:border-b-0">
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedNotification(notif);
                                  setNotificationsOpen(false);
                                  setContextMenuId(null);
                                }}
                                className="w-full text-left px-4 py-3 hover:bg-gray-50"
                              >
                                <div className="flex items-start gap-3">
                                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[var(--minsu-primary)] to-[var(--minsu-secondary)] text-white flex items-center justify-center font-bold">
                                    <BellIcon className="w-5 h-5" />
                                  </div>
                                  <div className="flex-1 min-w-0">
                                    <p className="font-semibold text-gray-900 truncate">{notif.title || 'Announcement'}</p>
                                    <p className="text-sm text-gray-600 line-clamp-2">{notif.message}</p>
                                    <p className="text-xs text-gray-400 mt-1">
                                      {notif.created_at ? new Date(notif.created_at).toLocaleString() : 'Just now'}
                                    </p>
                                  </div>
                                  <div className="relative">
                                    <button
                                      type="button"
                                      className="p-1.5 rounded-full hover:bg-gray-200"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setContextMenuId((prev) => (prev === notif.id ? null : notif.id));
                                      }}
                                    >
                                      <EllipsisHorizontalIcon className="w-5 h-5 text-gray-500" />
                                    </button>
                                    <AnimatePresence>
                                      {contextMenuId === notif.id && (
                                        <motion.div
                                          initial={{ opacity: 0, scale: 0.95 }}
                                          animate={{ opacity: 1, scale: 1 }}
                                          exit={{ opacity: 0, scale: 0.95 }}
                                          className="absolute right-0 mt-2 w-44 bg-white border border-gray-100 rounded-xl shadow-lg z-50"
                                        >
                                          <button
                                            type="button"
                                            className="w-full text-left px-4 py-2 text-sm hover:bg-gray-50"
                                            onClick={() => {
                                              setSelectedNotification(notif);
                                              setContextMenuId(null);
                                              setNotificationsOpen(false);
                                            }}
                                          >
                                            Manage notification
                                          </button>
                                          <button
                                            type="button"
                                            className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50"
                                            onClick={() => handleDeleteNotification(notif.id)}
                                          >
                                            Delete this notification
                                          </button>
                                        </motion.div>
                                      )}
                                    </AnimatePresence>
                                  </div>
                                </div>
                              </button>
                            </div>
                          ))
                        )}
                      </div>
                      <div className="px-4 py-3 text-right border-t border-gray-100">
                        <button
                          type="button"
                          onClick={async () => {
                            if (!notifications.length) {
                              setNotificationsOpen(false);
                              return;
                            }
                            setContextMenuId(null);
                            setSelectedNotification(null);
                            setNotificationsOpen(false);
                            const results = await Promise.all(
                              notifications.map((notif) => handleDeleteNotification(notif.id, { silent: true }))
                            );
                            const hasError = results.some((result) => !result);
                            showToast(
                              hasError
                                ? 'Some announcements could not be cleared'
                                : 'All announcements cleared',
                              hasError ? 'error' : 'success'
                            );
                          }}
                          className="text-xs font-semibold text-red-500 hover:text-red-600"
                        >
                          Clear all announcements
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <div className="hidden sm:flex items-center gap-2 pl-2 sm:pl-3 border-l border-white/30">
                <div
                  className="w-8 h-8 sm:w-10 sm:h-10 rounded-full overflow-hidden bg-white/20 border-2 border-white/50 cursor-pointer"
                  onClick={() => setActiveTab('profile')}
                >
                  {profile.profile_photo_path ? (
                    <img
                      src={buildAssetUrl(profile.profile_photo_path)}
                      alt={profile.name}
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        e.target.style.display = 'none';
                        e.target.parentElement.innerHTML = '<svg class="w-full h-full p-2 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"></path></svg>';
                      }}
                    />
                  ) : (
                    <UserIcon className="w-full h-full p-2 text-white" />
                  )}
                </div>
                <div className="text-left hidden lg:block">
                  <p className="text-xs sm:text-sm font-semibold text-white truncate max-w-[120px]">{profile.name}</p>
                  <p className="text-xs text-white/80 truncate max-w-[120px]">{profile.program || profile.school}</p>
                </div>
              </div>

              <button
                onClick={handleLogout}
                className="p-2 rounded-lg bg-white/20 hover:bg-red-500/80 transition-all text-white"
                title="Logout"
              >
                <ArrowRightOnRectangleIcon className="w-5 h-5 sm:w-6 sm:h-6" />
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Search */}
        <GlobalSearchBar
          variant="mobile"
          searchQuery={searchQuery}
          onChange={setSearchQuery}
          onSubmit={handlePrimarySearchSubmit}
          suggestions={suggestions}
          suggestionLoading={suggestionLoading}
          suggestionOpen={suggestionOpen}
          setSuggestionOpen={setSuggestionOpen}
          onSuggestionSelect={handleSuggestionPick}
        />
      </nav>

      {/* Mobile Sidebar Overlay */}
      <AnimatePresence>
        {sidebarOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/50 z-40 lg:hidden"
              onClick={() => setSidebarOpen(false)}
            />
            <motion.div
              initial={{ x: -300 }}
              animate={{ x: 0 }}
              exit={{ x: -300 }}
              className="fixed inset-y-0 left-0 w-72 bg-white shadow-2xl z-50 lg:hidden overflow-y-auto"
            >
              <MobileSidebar 
                activeTab={activeTab}
                setActiveTab={setActiveTab}
                setSidebarOpen={setSidebarOpen}
                profile={profile}
              />
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <div className="w-full px-4 sm:px-6 lg:px-8 py-4 sm:py-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 max-w-[1920px] mx-auto">
          {/* Left Sidebar - Desktop Navigation */}
          <div className="hidden lg:block lg:col-span-3">
            <DesktopSidebar 
              activeTab={activeTab}
              setActiveTab={setActiveTab}
              profile={profile}
            />
          </div>

          {/* Main Content Area */}
          <div className="lg:col-span-9 w-full">
            {activeTab === 'timeline' && (
              <TimelineTab 
                profile={profile}
                timeline={timeline}
                setActiveTab={setActiveTab}
                setEditSection={setEditSection}
              />
            )}
            {activeTab === 'profile' && (
              <ProfileTab 
                profile={profile}
                setEditSection={setEditSection}
                onUpdate={loadDashboardData}
                onNotify={showToast}
              />
            )}
            {activeTab === 'directory' && (
              <DirectoryTab 
                alumni={alumni}
                directoryResults={directoryResults}
                searchFilters={searchFilters}
                setSearchFilters={setSearchFilters}
                loading={directoryLoading}
                error={directoryError}
                onReload={handleDirectoryReload}
                onMessage={handleDirectoryMessage}
                onApplyFilters={handleDirectoryFiltersApply}
                onResetFilters={handleDirectoryFiltersReset}
              />
            )}
            {activeTab === 'messages' && (
              <MessagesTab
                messages={messages}
                profile={profile}
                loading={messagesLoading}
                onRefreshMessages={loadMessages}
                pendingChatTarget={pendingChatTarget}
                onPendingChatConsumed={clearPendingChatTarget}
                alumni={alumni}
              />
            )}
            {activeTab === 'events' && (
              <EventsTab events={events} />
            )}
          </div>
        </div>
      </div>

      {/* Edit Profile Modal */}
      {editSection === 'personal' && (
        <EditPersonalModal 
          profile={profile}
          onClose={() => setEditSection(null)}
          onSaved={async () => { await loadDashboardData(); setEditSection(null); }}
          onNotify={showToast}
        />
      )}
      {editSection === 'academic' && (
        <EditAcademicModal 
          profile={profile}
          colleges={colleges}
          programs={programs}
          sections={sections}
          onClose={() => setEditSection(null)}
          onSaved={async () => { await loadDashboardData(); setEditSection(null); }}
          onNotify={showToast}
        />
      )}
      {editSection === 'employment' && (
        <EditEmploymentModal 
          profile={profile}
          onClose={() => setEditSection(null)}
          onSaved={async () => { await loadDashboardData(); setEditSection(null); }}
          onNotify={showToast}
        />
      )}
      <Toast toast={toast} onClose={() => setToast(null)} />

      <NotificationModal
        notification={selectedNotification}
        onClose={() => setSelectedNotification(null)}
        onDelete={() => selectedNotification && handleDeleteNotification(selectedNotification.id)}
      />
    </div>
  );
}

function GlobalSearchBar({
  variant,
  searchQuery,
  onChange,
  onSubmit,
  suggestions,
  suggestionLoading,
  suggestionOpen,
  setSuggestionOpen,
  onSuggestionSelect,
}) {
  const containerClass =
    variant === 'desktop'
      ? 'hidden md:flex flex-1 max-w-md lg:max-w-xl mx-4 lg:mx-6'
      : 'md:hidden px-4 pb-3';
  const showSuggestions = suggestionOpen && searchQuery.trim().length >= 2;
  const inputRef = useRef(null);

  const triggerSubmit = () => {
    const trimmed = searchQuery.trim();
    if (!trimmed) {
      if (inputRef.current) {
        inputRef.current.reportValidity();
      }
      return;
    }
    onSubmit(trimmed);
    setSuggestionOpen(false);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      triggerSubmit();
    }
  };

  return (
    <div className={containerClass}>
      <div className="relative w-full">
        <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <input
          type="text"
          value={searchQuery}
          placeholder="Search alumni by name, program, batch..."
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          onFocus={() => setSuggestionOpen(true)}
          onBlur={() => setTimeout(() => setSuggestionOpen(false), 150)}
          ref={inputRef}
          required
          className="w-full pl-9 pr-12 py-2 text-sm rounded-xl bg-white/95 backdrop-blur border-0 focus:ring-2 focus:ring-white/60 placeholder-gray-400"
        />
        <button
          onMouseDown={(e) => e.preventDefault()}
          onClick={triggerSubmit}
          className="absolute right-1 top-1/2 -translate-y-1/2 p-2 rounded-full hover:bg-gray-100 text-gray-600"
          title="Search"
        >
          <MagnifyingGlassIcon className="w-5 h-5" />
        </button>

        {showSuggestions && (
          <div className="absolute left-0 right-0 mt-2 bg-white/98 backdrop-blur border border-gray-200 rounded-2xl shadow-2xl z-50 max-h-72 overflow-y-auto">
            {suggestionLoading ? (
              <div className="p-4 text-sm text-gray-500 animate-pulse">Searching alumni...</div>
            ) : suggestions.length === 0 ? (
              <div className="p-4 text-sm text-gray-500">No suggestions yet. Keep typing to refine the search.</div>
            ) : (
              suggestions.map((item) => (
                <button
                  key={item.id}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    onSuggestionSelect(item);
                  }}
                  className="w-full text-left px-4 py-3 hover:bg-gray-50 transition flex items-center gap-3"
                >
                  <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center text-sm font-semibold text-gray-500">
                    {item.name?.[0] || '?'}
                  </div>
                  <div className="min-w-0">
                    <p className="font-semibold text-gray-900 truncate">{item.name}</p>
                    <p className="text-xs text-gray-500 truncate">
                      {(item.program || 'Program N/A') + ' • Batch ' + (item.batch_year || '—')}
                    </p>
                    {(item.section || item.college) && (
                      <p className="text-xs text-gray-400 truncate">
                        {[item.section, item.college].filter(Boolean).join(' • ')}
                      </p>
                    )}
                  </div>
                </button>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// Desktop Sidebar Component
function DesktopSidebar({ activeTab, setActiveTab, profile }) {
  const menuItems = [
    { id: 'timeline', label: 'Timeline', icon: HomeIcon },
    { id: 'profile', label: 'My Profile', icon: UserIcon },
    { id: 'directory', label: 'Alumni Directory', icon: UsersIcon },
    { id: 'messages', label: 'Messages', icon: ChatBubbleLeftRightIcon, badge: 3 },
    { id: 'events', label: 'Events', icon: CalendarIcon }
  ];

  const profilePicUrl = buildAssetUrl(profile.profile_photo_path);

  return (
    <div className="bg-white rounded-2xl shadow-lg sticky top-24 overflow-hidden">
      {/* Profile Card */}
      <div 
        className="p-6 text-white"
        style={{ background: `linear-gradient(135deg, ${MinsuColors.primary}, ${MinsuColors.accent})` }}
      >
        <div className="flex flex-col items-center text-center">
          <div className="w-20 h-20 rounded-full overflow-hidden bg-white/20 border-4 border-white/50 mb-3">
            {profilePicUrl ? (
              <img 
                src={profilePicUrl} 
                alt={profile.name} 
                className="w-full h-full object-cover"
                onError={(e) => {
                  e.target.style.display = 'none';
                  e.target.parentElement.innerHTML = '<svg class="w-full h-full p-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"></path></svg>';
                }}
              />
            ) : (
              <UserIcon className="w-full h-full p-4 text-white" />
            )}
          </div>
          <h3 className="text-lg font-bold">{profile.name}</h3>
          <p className="text-sm text-white/90">{profile.program || profile.school}</p>
          <p className="text-xs text-white/80 mt-1">Batch {profile.batch_year}</p>
        </div>
      </div>

      {/* Navigation Menu */}
      <nav className="p-4">
        {menuItems.map((item) => (
          <button
            key={item.id}
            onClick={() => setActiveTab(item.id)}
            className={`w-full flex items-center justify-between px-4 py-3 rounded-xl mb-2 transition-all ${
              activeTab === item.id
                ? 'text-white shadow-lg'
                : 'text-gray-700 hover:bg-gray-100'
            }`}
            style={activeTab === item.id ? { background: `linear-gradient(135deg, ${MinsuColors.primary}, ${MinsuColors.accent})` } : {}}
          >
            <div className="flex items-center gap-3">
              <item.icon className="w-5 h-5" />
              <span className="font-medium">{item.label}</span>
            </div>
            {item.badge && (
              <span className={`px-2 py-1 rounded-full text-xs font-semibold ${
                activeTab === item.id ? 'bg-white/30 text-white' : 'bg-red-500 text-white'
              }`}>
                {item.badge}
              </span>
            )}
          </button>
        ))}
      </nav>
    </div>
  );
}

// Mobile Sidebar Component
function MobileSidebar({ activeTab, setActiveTab, setSidebarOpen, profile }) {
  const menuItems = [
    { id: 'timeline', label: 'Timeline', icon: HomeIcon },
    { id: 'profile', label: 'My Profile', icon: UserIcon },
    { id: 'directory', label: 'Alumni Directory', icon: UsersIcon },
    { id: 'messages', label: 'Messages', icon: ChatBubbleLeftRightIcon, badge: 3 },
    { id: 'events', label: 'Events', icon: CalendarIcon }
  ];

  const profilePicUrl = buildAssetUrl(profile.profile_photo_path);

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div 
        className="p-6 text-white"
        style={{ background: `linear-gradient(135deg, ${MinsuColors.primary}, ${MinsuColors.accent})` }}
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold">Menu</h2>
          <button
            onClick={() => setSidebarOpen(false)}
            className="p-2 rounded-lg bg-white/20 hover:bg-white/30 transition-all"
          >
            <XMarkIcon className="w-5 h-5" />
          </button>
        </div>
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-full overflow-hidden bg-white/20 border-2 border-white/50">
            {profilePicUrl ? (
              <img 
                src={profilePicUrl} 
                alt={profile.name} 
                className="w-full h-full object-cover"
                onError={(e) => {
                  e.target.style.display = 'none';
                  e.target.parentElement.innerHTML = '<svg class="w-full h-full p-2 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"></path></svg>';
                }}
              />
            ) : (
              <UserIcon className="w-full h-full p-2 text-white" />
            )}
          </div>
          <div>
            <p className="text-sm font-semibold">{profile.name}</p>
            <p className="text-xs text-white/80">{profile.program || profile.school}</p>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-4 overflow-y-auto">
        {menuItems.map((item) => (
          <button
            key={item.id}
            onClick={() => {
              setActiveTab(item.id);
              setSidebarOpen(false);
            }}
            className={`w-full flex items-center justify-between px-4 py-3 rounded-xl mb-2 transition-all ${
              activeTab === item.id
                ? 'text-white shadow-lg'
                : 'text-gray-700 hover:bg-gray-100'
            }`}
            style={activeTab === item.id ? { background: `linear-gradient(135deg, ${MinsuColors.primary}, ${MinsuColors.accent})` } : {}}
          >
            <div className="flex items-center gap-3">
              <item.icon className="w-5 h-5" />
              <span className="font-medium">{item.label}</span>
            </div>
            {item.badge && (
              <span className={`px-2 py-1 rounded-full text-xs font-semibold ${
                activeTab === item.id ? 'bg-white/30 text-white' : 'bg-red-500 text-white'
              }`}>
                {item.badge}
              </span>
            )}
          </button>
        ))}
      </nav>
    </div>
  );
}

// Timeline Tab Component
function TimelineTab({ profile, timeline, setActiveTab, setEditSection }) {
  const profilePicUrl = buildAssetUrl(profile.profile_photo_path);

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Profile Summary Card */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white rounded-2xl shadow-lg overflow-hidden"
      >
        <div 
          className="h-24 sm:h-32"
          style={{ background: `linear-gradient(135deg, ${MinsuColors.primary}, ${MinsuColors.accent})` }}
        />
        <div className="px-4 sm:px-6 pb-4 sm:pb-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-end gap-4 -mt-12 sm:-mt-16">
            <div className="relative group">
              <div className="w-24 h-24 sm:w-32 sm:h-32 rounded-full overflow-hidden bg-white border-4 border-white shadow-xl cursor-pointer">
                {profilePicUrl ? (
                  <img 
                    src={profilePicUrl} 
                    alt={profile.name} 
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      e.target.style.display = 'none';
                      e.target.parentElement.innerHTML = '<svg class="w-full h-full p-6 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"></path></svg>';
                    }}
                  />
                ) : (
                  <UserIcon className="w-full h-full p-6 text-gray-400" />
                )}
              </div>
            </div>
            <div className="flex-1">
              <h2 className="text-xl sm:text-2xl font-bold text-gray-900">{profile.name}</h2>
              <p className="text-sm sm:text-base text-gray-600">{profile.program || profile.school}</p>
              <div className="flex flex-wrap items-center gap-3 sm:gap-4 mt-2 text-xs sm:text-sm text-gray-500">
                <span className="flex items-center gap-1">
                  <MapPinIcon className="w-3 h-3 sm:w-4 sm:h-4" />
                  {profile.address || 'Location not set'}
                </span>
                <span className="flex items-center gap-1">
                  <AcademicCapIcon className="w-3 h-3 sm:w-4 sm:h-4" />
                  Batch {profile.batch_year}
                </span>
              </div>
            </div>
            <button
              onClick={() => { setActiveTab('profile'); setEditSection('personal'); }}
              className="px-4 sm:px-6 py-2 text-sm sm:text-base rounded-xl text-white font-semibold shadow-lg hover:shadow-xl transition-all"
              style={{ background: `linear-gradient(135deg, ${MinsuColors.primary}, ${MinsuColors.accent})` }}
            >
              Edit Profile
            </button>
          </div>
        </div>
      </motion.div>

      {/* Create Post Card */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="bg-white rounded-2xl shadow-lg p-4 sm:p-6"
      >
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-full overflow-hidden bg-gray-200 flex-shrink-0">
            {profilePicUrl ? (
              <img 
                src={profilePicUrl} 
                alt={profile.name} 
                className="w-full h-full object-cover"
                onError={(e) => {
                  e.target.style.display = 'none';
                  e.target.parentElement.innerHTML = '<svg class="w-full h-full p-2 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"></path></svg>';
                }}
              />
            ) : (
              <UserIcon className="w-full h-full p-2 text-gray-400" />
            )}
          </div>
          <input
            type="text"
            placeholder="Share an update with fellow alumni..."
            className="flex-1 px-4 py-2 text-sm sm:text-base rounded-full bg-gray-100 border-0 focus:ring-2 focus:ring-[var(--minsu-accent)] placeholder-gray-400"
            style={{ '--minsu-accent': MinsuColors.accent }}
          />
          <button
            className="p-2 rounded-full hover:bg-gray-100 transition-all flex-shrink-0"
            style={{ color: MinsuColors.accent }}
          >
            <PlusIcon className="w-5 h-5 sm:w-6 sm:h-6" />
          </button>
        </div>
      </motion.div>

      {/* Timeline Posts */}
      <div className="space-y-4">
        {timeline.map((post, index) => (
          <motion.div
            key={post.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 + index * 0.1 }}
            className="bg-white rounded-2xl shadow-lg p-6"
          >
            <div className="flex items-start gap-3">
              <div className="w-12 h-12 rounded-full overflow-hidden bg-gray-200 flex-shrink-0">
                <UserIcon className="w-full h-full p-2 text-gray-400" />
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="font-semibold text-gray-900">{post.user}</h4>
                    <p className="text-sm text-gray-500">{new Date(post.timestamp).toLocaleString()}</p>
                  </div>
                </div>
                <p className="mt-3 text-gray-700">{post.content}</p>
                {post.type === 'achievement' && (
                  <div className="mt-3 p-3 rounded-lg bg-gradient-to-r from-yellow-50 to-amber-50 border border-yellow-200">
                    <div className="flex items-center gap-2 text-amber-700">
                      <TrophyIcon className="w-5 h-5" />
                      <span className="font-medium">New Achievement</span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

// Profile Tab Component  
function ProfileTab({ profile, setEditSection, onUpdate, onNotify }) {
    const [awards, setAwards] = useState([]);
    const [certifications, setCertifications] = useState([]);
    const [showAddAward, setShowAddAward] = useState(false);
    const [showAddCertification, setShowAddCertification] = useState(false);

    useEffect(() => {
      loadProfileData();
    }, []);

    async function loadProfileData() {
      try {
        const res = await api.get('/api/v1/student/profile');
        setAwards(res.data.awards || []);
        setCertifications(res.data.certifications || []);
      } catch (error) {
        console.error('Error loading profile:', error);
        onNotify?.('Failed to load profile details', 'error');
      }
    }

    async function deleteAward(awardId) {
      if (!confirm('Delete this award?')) return;
      try {
        await api.delete(`/api/v1/student/profile/awards/${awardId}`);
        setAwards(awards.filter(a => a.id !== awardId));
        onNotify?.('Award removed successfully');
      } catch (error) {
        console.error('Error deleting award:', error);
        onNotify?.('Failed to delete award', 'error');
      }
    }

    async function deleteCertification(certId) {
      if (!confirm('Delete this certification?')) return;
      try {
        await api.delete(`/api/v1/student/profile/certifications/${certId}`);
        setCertifications(certifications.filter(c => c.id !== certId));
        onNotify?.('Certification removed successfully');
      } catch (error) {
        console.error('Error deleting certification:', error);
        onNotify?.('Failed to delete certification', 'error');
      }
    }

  const sections = [
    {
      id: 'personal',
      title: 'Personal Information',
      icon: UserIcon,
      fields: [
        { label: 'Full Name', value: profile.name },
        { label: 'Email', value: profile.email },
        { label: 'Contact Number', value: profile.phone },
        { label: 'Address', value: profile.address },
        { label: 'Gender', value: profile.gender }
      ]
    },
    {
      id: 'academic',
      title: 'Academic Information',
      icon: AcademicCapIcon,
      fields: [
        { label: 'Department/College', value: profile.college || 'Not specified' },
        { label: 'Program/Course', value: profile.program || profile.school },
        { label: 'Batch Year', value: profile.batch_year },
        { label: 'Section', value: profile.section || 'Not specified' }
      ]
    },
    {
      id: 'employment',
      title: 'Present Employment',
      icon: BriefcaseIcon,
      fields: [
        { label: 'Company', value: profile.company || 'Not specified' },
        { label: 'Position', value: profile.position || 'Not specified' },
        { label: 'Employment Status', value: profile.employment_status || 'Not specified' }
      ]
    }
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-gray-900">My Profile</h2>
      </div>

      {sections.map((section, index) => (
        <motion.div
          key={section.id}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: index * 0.1 }}
          className="bg-white rounded-2xl shadow-lg p-6"
        >
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div 
                className="p-3 rounded-xl text-white"
                style={{ background: `linear-gradient(135deg, ${MinsuColors.primary}, ${MinsuColors.accent})` }}
              >
                <section.icon className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold text-gray-900">{section.title}</h3>
            </div>
            <button
              onClick={() => setEditSection(section.id)}
              className="flex items-center gap-2 px-4 py-2 rounded-xl border-2 font-medium transition-all hover:scale-105"
              style={{ borderColor: MinsuColors.accent, color: MinsuColors.accent }}
            >
              <PencilIcon className="w-4 h-4" />
              Edit
            </button>
          </div>
          <div className="grid md:grid-cols-2 gap-6">
            {section.fields.map((field, idx) => (
              <div key={idx} className="border-b border-gray-100 pb-3">
                <label className="text-sm font-medium text-gray-500 mb-1 block">{field.label}</label>
                <p className="text-gray-900 font-medium">{field.value || 'Not provided'}</p>
              </div>
            ))}
          </div>
        </motion.div>
      ))}

      {/* Additional Sections (Placeholder for future features) */}
      {/* Awards Section */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="bg-white rounded-2xl shadow-lg p-6"
      >
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div 
              className="p-3 rounded-xl text-white"
              style={{ background: `linear-gradient(135deg, ${MinsuColors.primary}, ${MinsuColors.accent})` }}
            >
              <TrophyIcon className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-bold text-gray-900">Awards & Recognitions</h3>
          </div>
          <button
            onClick={() => setShowAddAward(true)}
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-white font-medium transition-all hover:scale-105"
            style={{ background: `linear-gradient(135deg, ${MinsuColors.primary}, ${MinsuColors.accent})` }}
          >
            <PlusIcon className="w-4 h-4" />
            Add Award
          </button>
        </div>
        {awards.length > 0 ? (
          <div className="space-y-4">
            {awards.map((award) => (
              <div key={award.id} className="border border-gray-200 rounded-xl p-4 hover:shadow-md transition-all">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <h4 className="font-bold text-gray-900">{award.title}</h4>
                    {award.issuer && <p className="text-sm text-gray-600 mt-1">{award.issuer}</p>}
                    {award.date && <p className="text-sm text-gray-500 mt-1">{new Date(award.date).toLocaleDateString()}</p>}
                    {award.description && <p className="text-sm text-gray-700 mt-2">{award.description}</p>}
                  </div>
                  <button
                    onClick={() => deleteAward(award.id)}
                    className="text-red-500 hover:text-red-700 p-2"
                  >
                    <XMarkIcon className="w-5 h-5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-gray-500 text-center py-8">No awards added yet. Click "Add Award" to showcase your achievements!</p>
        )}
      </motion.div>

      {/* Certifications Section */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="bg-white rounded-2xl shadow-lg p-6"
      >
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div 
              className="p-3 rounded-xl text-white"
              style={{ background: `linear-gradient(135deg, ${MinsuColors.primary}, ${MinsuColors.accent})` }}
            >
              <DocumentTextIcon className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-bold text-gray-900">Certifications</h3>
          </div>
          <button
            onClick={() => setShowAddCertification(true)}
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-white font-medium transition-all hover:scale-105"
            style={{ background: `linear-gradient(135deg, ${MinsuColors.primary}, ${MinsuColors.accent})` }}
          >
            <PlusIcon className="w-4 h-4" />
            Add Certification
          </button>
        </div>
        {certifications.length > 0 ? (
          <div className="space-y-4">
            {certifications.map((cert) => (
              <div key={cert.id} className="border border-gray-200 rounded-xl p-4 hover:shadow-md transition-all">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <h4 className="font-bold text-gray-900">{cert.title}</h4>
                    {cert.issuer && <p className="text-sm text-gray-600 mt-1">{cert.issuer}</p>}
                    <div className="flex gap-4 mt-1 text-sm text-gray-500">
                      {cert.date && <span>Issued: {new Date(cert.date).toLocaleDateString()}</span>}
                      {cert.expiry_date && <span>Expires: {new Date(cert.expiry_date).toLocaleDateString()}</span>}
                    </div>
                    {cert.credential_id && <p className="text-xs text-gray-500 mt-2">ID: {cert.credential_id}</p>}
                  </div>
                  <button
                    onClick={() => deleteCertification(cert.id)}
                    className="text-red-500 hover:text-red-700 p-2"
                  >
                    <XMarkIcon className="w-5 h-5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-gray-500 text-center py-8">No certifications added yet. Click "Add Certification" to display your credentials!</p>
        )}
      </motion.div>

      {/* Add Award Modal */}
      {showAddAward && (
        <AddAwardModal 
          onClose={() => setShowAddAward(false)}
          onAdd={(newAward) => { setAwards([...awards, newAward]); setShowAddAward(false); }}
          onNotify={onNotify}
        />
      )}

      {/* Add Certification Modal */}
      {showAddCertification && (
        <AddCertificationModal 
          onClose={() => setShowAddCertification(false)}
          onAdd={(newCert) => { setCertifications([...certifications, newCert]); setShowAddCertification(false); }}
          onNotify={onNotify}
        />
      )}
    </div>
  );
}

// Directory Tab Component
function DirectoryTab({ alumni, directoryResults, searchFilters, setSearchFilters, loading, error, onReload, onMessage, onApplyFilters, onResetFilters }) {
  const [sortOrder, setSortOrder] = useState('desc');
  const [expandedId, setExpandedId] = useState(null);
  const directoryRecords = Array.isArray(alumni) ? alumni : [];
  const appliedResults = Array.isArray(directoryResults) && directoryResults.length
    ? directoryResults
    : directoryRecords;
  const [draftFilters, setDraftFilters] = useState(() => ({
    batch_year: searchFilters.batch_year || '',
    program: searchFilters.program || '',
    college: searchFilters.college || '',
    section: searchFilters.section || '',
    employment_status: searchFilters.employment_status || '',
  }));
  const [resultsVisible, setResultsVisible] = useState(() => {
    const hasAppliedDropdown = Boolean(
      (searchFilters.batch_year || '').trim() ||
        (searchFilters.program || '').trim() ||
        (searchFilters.college || '').trim() ||
        (searchFilters.section || '').trim() ||
        (searchFilters.employment_status || '').trim()
    );
    return hasAppliedDropdown || Boolean((searchFilters.name || '').trim());
  });
  const invokeReload = useCallback(() => {
    if (typeof onReload === 'function') {
      onReload();
    }
  }, [onReload]);

  useEffect(() => {
    setDraftFilters((prev) => ({
      ...prev,
      batch_year: searchFilters.batch_year || '',
      program: searchFilters.program || '',
      college: searchFilters.college || '',
      section: searchFilters.section || '',
      employment_status: searchFilters.employment_status || '',
    }));
  }, [searchFilters.batch_year, searchFilters.program, searchFilters.college, searchFilters.section, searchFilters.employment_status]);
  const handleMessage = useCallback(
    (profile) => {
      if (typeof onMessage === 'function') {
        onMessage(profile);
      }
    },
    [onMessage]
  );

  const normalizeValue = (value) => (value ?? '').toString().trim();
  const normalizeLower = (value) => normalizeValue(value).toLowerCase();
  const equalsValue = (a, b) => normalizeLower(a) === normalizeLower(b);

  const selectedBatch = searchFilters.batch_year || '';
  const selectedProgram = searchFilters.program || '';
  const selectedCollege = searchFilters.college || '';
  const selectedSection = searchFilters.section || '';
  const selectedEmployment = searchFilters.employment_status || '';

  const draftBatch = draftFilters.batch_year || '';
  const draftProgram = draftFilters.program || '';
  const draftCollege = draftFilters.college || '';
  const draftSection = draftFilters.section || '';

  const hasSearchQuery = useMemo(() => Boolean((searchFilters.name || '').trim()), [searchFilters.name]);

  const hasDropdownDraftSelection = useMemo(() => {
    return Boolean(
      draftBatch.trim() ||
        draftProgram.trim() ||
        draftCollege.trim() ||
        draftSection.trim() ||
        (draftFilters.employment_status || '').trim()
    );
  }, [draftBatch, draftProgram, draftCollege, draftSection, draftFilters.employment_status]);

  useEffect(() => {
    if (hasSearchQuery) {
      if (!resultsVisible) {
        setResultsVisible(true);
      }
      return;
    }

    if (!resultsVisible) {
      return;
    }

    if (!hasDropdownDraftSelection) {
      setResultsVisible(false);
      return;
    }

    const monitoredKeys = ['batch_year', 'program', 'college', 'section', 'employment_status'];
    const hasChanges = monitoredKeys.some((key) => {
      const draftValue = (draftFilters[key] || '').toString().trim();
      const appliedValue = (searchFilters[key] || '').toString().trim();
      return draftValue !== appliedValue;
    });

    if (hasChanges) {
      setResultsVisible(false);
    }
  }, [draftFilters.batch_year, draftFilters.program, draftFilters.college, draftFilters.section, draftFilters.employment_status, hasDropdownDraftSelection, hasSearchQuery, resultsVisible, searchFilters.batch_year, searchFilters.program, searchFilters.college, searchFilters.section, searchFilters.employment_status]);

  const filteredResults = useMemo(() => {
    const nameQuery = normalizeLower(searchFilters.name);
    const employmentQuery = normalizeLower(searchFilters.employment_status);
    const hasNameQuery = Boolean(nameQuery);
    const hasEmploymentQuery = Boolean(employmentQuery);

    const contains = (source, query) => normalizeLower(source).includes(query);

    return appliedResults.filter((profile) => {
      if (hasNameQuery) {
        const searchableFields = [
          profile.name,
          profile.full_name,
          profile.email,
          profile.batch_year,
          profile.program,
          profile.program_name,
          profile.section,
          profile.section_name,
        ];
        const matches = searchableFields.some((field) => contains(field || '', nameQuery));
        if (!matches) {
          return false;
        }
      }
      if (selectedBatch && !equalsValue(profile.batch_year, selectedBatch)) {
        return false;
      }
      if (selectedProgram) {
        const programSource = profile.program || profile.program_name || profile.school;
        if (!equalsValue(programSource, selectedProgram)) {
          return false;
        }
      }
      if (searchFilters.college) {
        const collegeSource = profile.college || profile.college_name;
        if (!equalsValue(collegeSource, searchFilters.college)) {
          return false;
        }
      }
      if (selectedSection) {
        const sectionSource = profile.section || profile.section_name;
        if (!equalsValue(sectionSource, selectedSection)) {
          return false;
        }
      }
      if (hasEmploymentQuery) {
        const status = normalizeLower(profile.employment_status);
        if (status !== employmentQuery) {
          return false;
        }
      }
      return true;
    });
  }, [appliedResults, searchFilters.name, searchFilters.employment_status, searchFilters.college, selectedBatch, selectedProgram, selectedSection]);

  const sortedResults = useMemo(() => {
    return [...filteredResults].sort((a, b) => {
      const aDate = new Date(a.updated_at || a.created_at || 0).getTime();
      const bDate = new Date(b.updated_at || b.created_at || 0).getTime();
      return sortOrder === 'desc' ? bDate - aDate : aDate - bDate;
    });
  }, [filteredResults, sortOrder]);

  const toKey = (value) => normalizeLower(value);
  const formatLabel = (value, fallback = '') => {
    const trimmed = normalizeValue(value);
    return trimmed || fallback;
  };

  const groupedDirectory = useMemo(() => {
    const batchMap = new Map();

    directoryRecords.forEach((profile) => {
      const batchLabel = formatLabel(profile.batch_year, '');
      if (!batchLabel) return;
      const batchKey = toKey(batchLabel);
      if (!batchMap.has(batchKey)) {
        batchMap.set(batchKey, {
          key: batchKey,
          label: batchLabel,
          numericValue: Number(batchLabel),
          total: 0,
          programs: new Map(),
        });
      }
      const batchEntry = batchMap.get(batchKey);

      const programLabel = formatLabel(profile.program_name || profile.program || profile.school, 'Unspecified Program');
      const programKey = toKey(programLabel) || programLabel;
      if (!batchEntry.programs.has(programKey)) {
        batchEntry.programs.set(programKey, {
          key: programKey,
          label: programLabel,
          total: 0,
          sections: new Map(),
        });
      }
      const programEntry = batchEntry.programs.get(programKey);

      const sectionLabel = formatLabel(profile.section_name || profile.section, 'Unspecified Section');
      const sectionKey = toKey(sectionLabel) || sectionLabel;
      if (!programEntry.sections.has(sectionKey)) {
        programEntry.sections.set(sectionKey, {
          key: sectionKey,
          label: sectionLabel,
          count: 0,
        });
      }
      const sectionEntry = programEntry.sections.get(sectionKey);
      sectionEntry.count += 1;
      programEntry.total += 1;
      batchEntry.total += 1;
    });

    const sortByLabel = (a, b) => a.label.localeCompare(b.label, undefined, { numeric: true, sensitivity: 'base' });

    return Array.from(batchMap.values())
      .sort((a, b) => {
        const aNum = Number.isFinite(a.numericValue) ? a.numericValue : null;
        const bNum = Number.isFinite(b.numericValue) ? b.numericValue : null;
        if (aNum !== null && bNum !== null && aNum !== bNum) {
          return bNum - aNum;
        }
        return b.label.localeCompare(a.label);
      })
      .map((batch) => ({
        key: batch.key,
        label: batch.label,
        total: batch.total,
        programs: Array.from(batch.programs.values())
          .sort(sortByLabel)
          .map((program) => ({
            key: program.key,
            label: program.label,
            total: program.total,
            sections: Array.from(program.sections.values())
              .sort(sortByLabel)
              .map((section) => ({
                key: section.key,
                label: section.label,
                count: section.count,
              })),
          })),
      }));
  }, [directoryRecords]);

  const draftBatchData = useMemo(
    () => groupedDirectory.find((batch) => equalsValue(batch.label, draftBatch)),
    [groupedDirectory, equalsValue, draftBatch]
  );
  const draftProgramList = draftBatchData?.programs || [];
  const draftProgramData = useMemo(
    () => draftProgramList.find((program) => equalsValue(program.label, draftProgram)),
    [draftProgramList, equalsValue, draftProgram]
  );
  const draftSectionList = draftProgramData?.sections || [];

  const availableColleges = useMemo(() => {
    const map = new Map();
    directoryRecords.forEach((profile = {}) => {
      if (draftBatch && !equalsValue(profile.batch_year, draftBatch)) {
        return;
      }
      if (draftProgram) {
        const programName = profile.program_name || profile.program || profile.school || '';
        if (!equalsValue(programName, draftProgram)) {
          return;
        }
      }
      if (draftSection) {
        const sectionName = profile.section_name || profile.section || '';
        if (!equalsValue(sectionName, draftSection)) {
          return;
        }
      }

      const collegeLabel = formatLabel(profile.college_name || profile.college, '');
      if (!collegeLabel) {
        return;
      }
      const key = collegeLabel.toLowerCase();
      if (!map.has(key)) {
        map.set(key, { key, label: collegeLabel, count: 0 });
      }
      map.get(key).count += 1;
    });

    return Array.from(map.values()).sort((a, b) =>
      a.label.localeCompare(b.label, undefined, { sensitivity: 'base' })
    );
  }, [directoryRecords, draftBatch, draftProgram, draftSection, equalsValue, formatLabel]);

  const employmentOptions = useMemo(() => {
    const map = new Map();
    directoryRecords.forEach((profile = {}) => {
      if (draftBatch && !equalsValue(profile.batch_year, draftBatch)) {
        return;
      }
      if (draftProgram) {
        const programName = profile.program || profile.program_name || profile.school || '';
        if (!equalsValue(programName, draftProgram)) {
          return;
        }
      }
      if (draftSection) {
        const sectionName = profile.section || profile.section_name || '';
        if (!equalsValue(sectionName, draftSection)) {
          return;
        }
      }
      if (draftCollege) {
        const collegeName = profile.college || profile.college_name || '';
        if (!equalsValue(collegeName, draftCollege)) {
          return;
        }
      }

      const status = (profile.employment_status || '').toString().trim();
      if (!status) {
        return;
      }
      const key = status.toLowerCase();
      if (!map.has(key)) {
        map.set(key, {
          key,
          value: key,
          label: status
            .replace(/_/g, ' ')
            .replace(/\b\w/g, (char) => char.toUpperCase()),
          count: 0,
        });
      }
      map.get(key).count += 1;
    });

    return Array.from(map.values()).sort((a, b) => a.label.localeCompare(b.label, undefined, { sensitivity: 'base' }));
  }, [directoryRecords, draftBatch, draftProgram, draftSection, draftCollege, equalsValue]);

  const handleDraftBatchSelect = (value) => {
    setDraftFilters((prev) => {
      const same = equalsValue(prev.batch_year, value);
      return {
        ...prev,
        batch_year: same ? '' : value,
        program: '',
        college: '',
        section: '',
      };
    });
    setExpandedId(null);
  };

  const handleDraftProgramSelect = (value) => {
    setDraftFilters((prev) => {
      if (!(prev.batch_year || '').trim()) {
        return prev;
      }
      const same = equalsValue(prev.program, value);
      return {
        ...prev,
        program: same ? '' : value,
        section: '',
      };
    });
    setExpandedId(null);
  };

  const handleDraftCollegeSelect = (value) => {
    setDraftFilters((prev) => ({
      ...prev,
      college: equalsValue(prev.college, value) ? '' : value,
    }));
    setExpandedId(null);
  };

  const handleDraftSectionSelect = (value) => {
    setDraftFilters((prev) => {
      if (!(prev.batch_year || '').trim() || !(prev.program || '').trim()) {
        return prev;
      }
      const same = equalsValue(prev.section, value);
      return {
        ...prev,
        section: same ? '' : value,
      };
    });
    setExpandedId(null);
  };

  const handleDraftEmploymentSelect = (value) => {
    setDraftFilters((prev) => ({ ...prev, employment_status: value }));
    setExpandedId(null);
  };

  const handleApplyFilters = async () => {
    if (!hasDropdownDraftSelection) {
      return;
    }
    const payload = {
      batch_year: draftFilters.batch_year || '',
      program: draftFilters.program || '',
      college: draftFilters.college || '',
      section: draftFilters.section || '',
      employment_status: draftFilters.employment_status || '',
    };
    setResultsVisible(true);
    try {
      if (typeof onApplyFilters === 'function') {
        await onApplyFilters(payload);
      } else {
        setSearchFilters((prev) => ({
          ...prev,
          ...payload,
        }));
      }
    } catch (err) {
      console.error('Failed to apply directory filters:', err);
    }
    setExpandedId(null);
  };

  const handleResetFilters = async () => {
    setDraftFilters((prev) => ({
      ...prev,
      batch_year: '',
      program: '',
      college: '',
      section: '',
      employment_status: '',
    }));
    if (typeof onResetFilters === 'function') {
      try {
        await onResetFilters();
      } catch (err) {
        console.error('Failed to reset directory filters:', err);
      }
    } else {
      setSearchFilters((prev) => ({
        ...prev,
        batch_year: '',
        program: '',
        college: '',
        section: '',
        employment_status: '',
      }));
    }
    if (!hasSearchQuery) {
      setResultsVisible(false);
    }
    setExpandedId(null);
  };

  const totalResults = sortedResults.length;
  const hasAppliedFilters = Boolean(
    selectedBatch ||
      selectedProgram ||
      selectedCollege ||
      selectedSection ||
      selectedEmployment
  );
  const filterSummaryParts = [];
  if (selectedBatch) filterSummaryParts.push(`Batch ${selectedBatch}`);
  if (selectedProgram) filterSummaryParts.push(selectedProgram);
  if (selectedCollege) filterSummaryParts.push(selectedCollege);
  if (selectedSection) filterSummaryParts.push(selectedSection);
  if (selectedEmployment) filterSummaryParts.push(selectedEmployment.replace(/_/g, ' ').toUpperCase());
  const filterSummary = filterSummaryParts.length ? filterSummaryParts.join(' • ') : 'All Batches';
  const resultsCount = resultsVisible ? totalResults : 0;
  const resultsEmptyMessage = hasAppliedFilters || hasSearchQuery
    ? 'No alumni found for the current filters.'
    : 'No alumni available yet.';
  const canApplyFilters = hasDropdownDraftSelection && !loading;
  const showClearButton = hasAppliedFilters || hasDropdownDraftSelection;

  const getAvatar = (profile = {}) => {
    const candidates = [
      profile.profile_photo_url,
      profile.profile_picture_url,
      profile.photo_url,
      profile.avatar_url,
      profile.profile_photo_path,
    ];
    for (const candidate of candidates) {
      const resolved = buildAssetUrl(candidate);
      if (resolved) return resolved;
    }
    return null;
  };

  const getInitials = (name = '') => {
    const parts = name.split(' ').filter(Boolean);
    if (!parts.length) return 'A';
    return parts.slice(0, 2).map((segment) => segment.charAt(0).toUpperCase()).join('');
  };

  const getContact = (profile = {}) =>
    profile.contact ||
    profile.contact_number ||
    profile.phone ||
    profile.phone_number ||
    profile.email ||
    '—';

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Alumni Directory</h2>
        <p className="text-gray-600 mt-1">Connect with fellow MinSU alumni</p>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white rounded-2xl shadow-xl border border-gray-200"
      >
        <div className="p-5 border-b border-gray-100 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs uppercase font-semibold text-gray-500 tracking-wide">Directory Filters</p>
            <p className="text-sm text-gray-600">{filterSummary}</p>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {showClearButton && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="px-3 py-2 text-sm font-semibold text-gray-600 border border-gray-200 rounded-lg hover:text-[var(--minsu-primary)] hover:border-[var(--minsu-primary)]"
              >
                Clear Filters
              </button>
            )}
            <button
              type="button"
              onClick={invokeReload}
              disabled={loading}
              className={`px-3 py-2 text-sm font-semibold rounded-lg border transition ${
                loading
                  ? 'text-gray-400 border-gray-200 cursor-not-allowed'
                  : 'text-[var(--minsu-primary)] border-[var(--minsu-primary)] hover:bg-[var(--minsu-primary)]/5'
              }`}
            >
              {loading ? 'Refreshing…' : 'Refresh Data'}
            </button>
            <button
              type="button"
              onClick={handleApplyFilters}
              disabled={!canApplyFilters}
              className={`px-4 py-2 text-sm font-semibold rounded-lg shadow-sm transition ${
                canApplyFilters
                  ? 'bg-[var(--minsu-primary)] text-white hover:shadow'
                  : 'bg-gray-100 text-gray-400 cursor-not-allowed'
              }`}
            >
              Apply Filters
            </button>
          </div>
        </div>

        <div className="p-5 space-y-4">
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-5">
            <select
              value={draftBatch}
              onChange={(e) => handleDraftBatchSelect(e.target.value || '')}
              className="px-4 py-2 rounded-xl border border-gray-200 bg-gray-50 focus:ring-2 focus:ring-emerald-700 focus:border-emerald-700 text-sm"
            >
              <option value="">Batch Year</option>
              {groupedDirectory.map((batch) => (
                <option key={batch.key || batch.label} value={batch.label}>
                  {batch.label} ({batch.total})
                </option>
              ))}
            </select>
            <select
              value={draftProgram}
              onChange={(e) => handleDraftProgramSelect(e.target.value || '')}
              disabled={!draftBatch}
              className="px-4 py-2 rounded-xl border border-gray-200 bg-gray-50 focus:ring-2 focus:ring-emerald-700 focus:border-emerald-700 text-sm disabled:opacity-60"
            >
              <option value="">Program</option>
              {draftProgramList.map((program) => (
                <option key={program.key || program.label} value={program.label}>
                  {program.label} ({program.total})
                </option>
              ))}
            </select>
            <select
              value={draftSection}
              onChange={(e) => handleDraftSectionSelect(e.target.value || '')}
              disabled={!draftProgram}
              className="px-4 py-2 rounded-xl border border-gray-200 bg-gray-50 focus:ring-2 focus:ring-emerald-700 focus:border-emerald-700 text-sm disabled:opacity-60"
            >
              <option value="">Section</option>
              {draftSectionList.map((section) => (
                <option key={section.key || section.label} value={section.label}>
                  {section.label} ({section.count ?? (Array.isArray(section.alumni) ? section.alumni.length : 0)})
                </option>
              ))}
            </select>
            <select
              value={draftCollege}
              onChange={(e) => handleDraftCollegeSelect(e.target.value || '')}
              disabled={!availableColleges.length && !draftCollege}
              className="px-4 py-2 rounded-xl border border-gray-200 bg-gray-50 focus:ring-2 focus:ring-emerald-700 focus:border-emerald-700 text-sm disabled:opacity-60"
            >
              <option value="">College</option>
              {availableColleges.map((college) => (
                <option key={college.key || college.label} value={college.label}>
                  {college.label} ({college.count})
                </option>
              ))}
            </select>
            <select
              value={draftFilters.employment_status}
              onChange={(e) => handleDraftEmploymentSelect(e.target.value || '')}
              disabled={!employmentOptions.length && !(draftFilters.employment_status || '').trim()}
              className="px-4 py-2 rounded-xl border border-gray-200 bg-gray-50 focus:ring-2 focus:ring-emerald-700 focus:border-emerald-700 text-sm disabled:opacity-60"
            >
              <option value="">Employment</option>
              {employmentOptions.map((option) => (
                <option key={option.key} value={option.value}>
                  {option.label} ({option.count})
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap gap-2 items-center text-xs text-gray-500">
            {resultsVisible ? (
              <>
                <span>{resultsCount.toLocaleString()} result{resultsCount === 1 ? '' : 's'}</span>
                <span className="hidden sm:inline">•</span>
                <span className="font-semibold text-gray-700">{filterSummary}</span>
              </>
            ) : (
              <span>Choose filters above and click Apply Filters to see the matching alumni.</span>
            )}
          </div>
        </div>

        {error && (
          <div className="px-5 pb-4 text-sm text-red-600 bg-red-50 border-t border-red-100 flex flex-wrap items-center gap-3">
            <span>{error}</span>
            <button
              type="button"
              onClick={invokeReload}
              className="text-xs font-semibold text-red-700 underline"
            >
              Retry
            </button>
          </div>
        )}
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="bg-white rounded-2xl shadow-xl border border-gray-200">
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-b border-gray-100">
          <div>
            <p className="text-sm font-semibold text-gray-900">Alumni ({resultsCount})</p>
            <p className="text-xs text-gray-500">
              {resultsVisible ? filterSummary : 'Apply filters or search by name to load the directory.'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <select
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value)}
              disabled={!resultsVisible || resultsCount === 0}
              className="px-4 py-2 rounded-xl border border-gray-200 text-sm font-semibold text-gray-700 bg-gray-50 disabled:opacity-60"
            >
              <option value="desc">Newest → Oldest</option>
              <option value="asc">Oldest → Newest</option>
            </select>
          </div>
        </div>

        {!resultsVisible ? (
          <div className="p-12 text-center text-gray-500">
            <UsersIcon className="w-16 h-16 mx-auto mb-4 text-gray-300" />
            <h3 className="text-lg font-semibold text-gray-700">Apply filters to view results</h3>
            <p className="text-sm">Choose a batch/program combination above or search by name for quick lookups.</p>
          </div>
        ) : loading ? (
          <div className="p-12 text-center text-gray-500">
            <div className="w-10 h-10 mx-auto mb-4 border-4 border-emerald-600/40 border-t-emerald-600 rounded-full animate-spin" />
            <h3 className="text-lg font-semibold text-gray-700">Loading directory…</h3>
            <p className="text-sm">Fetching the latest alumni data. Please wait.</p>
          </div>
        ) : resultsCount === 0 ? (
          <div className="p-12 text-center text-gray-500">
            <UsersIcon className="w-16 h-16 mx-auto mb-4 text-gray-300" />
            <h3 className="text-lg font-semibold text-gray-700">No alumni found</h3>
            <p className="text-sm">{resultsEmptyMessage}</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {sortedResults.map((alum) => {
              const avatarUrl = getAvatar(alum);
              const name = alum.name || alum.full_name || 'Unnamed Alumni';
              const initials = getInitials(name);
              const program = alum.program || alum.program_name || '—';
              const college = alum.college || alum.college_name || '—';
              const section = alum.section || alum.section_name || '—';
              const batchLabel = alum.batch_year ? `Batch ${alum.batch_year}` : 'Batch —';
              const badgeColor = (alum.employment_status || '').toLowerCase() === 'employed'
                ? 'bg-emerald-100 text-emerald-800'
                : 'bg-amber-100 text-amber-800';
              const employmentStatus = alum.employment_status || 'Unknown';
              const presentEmployment = alum.company || alum.position
                ? `${alum.position || 'Role not set'}${alum.company ? ` @ ${alum.company}` : ''}`
                : 'No current job info';
              const employmentNotes = alum.employment_reason || (employmentStatus === 'employed' ? '—' : 'No reason provided');
              const contactInfo = getContact(alum);
              const isExpanded = expandedId === alum.id;

              return (
                <div key={alum.id || `${name}-${batchLabel}`} className="px-4 md:px-6 py-4">
                  <div className="grid md:grid-cols-[minmax(220px,2fr)_minmax(150px,1fr)_minmax(140px,1fr)_auto] items-center gap-4">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-full bg-gradient-to-br from-[var(--minsu-primary)] to-[var(--minsu-accent)] text-white flex items-center justify-center font-bold overflow-hidden shadow">
                        {avatarUrl ? (
                          <img src={avatarUrl} alt={name} className="w-full h-full object-cover" loading="lazy" />
                        ) : (
                          initials
                        )}
                      </div>
                      <div>
                        <p className="font-semibold text-gray-900">{name}</p>
                        <p className="text-sm text-gray-500 break-all">{alum.email || 'No email provided'}</p>
                        <p className="text-xs text-gray-400">{batchLabel}</p>
                      </div>
                    </div>
                    <div className="text-sm text-gray-700">
                      <p className="font-medium">{program}</p>
                      <p className="text-xs text-gray-500">{college}</p>
                      <p className="text-xs text-gray-500">Section {section}</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                      <span className={`px-3 py-1 rounded-full text-xs font-semibold ${badgeColor}`}>
                        {employmentStatus}
                      </span>
                      <button
                        onClick={() => setExpandedId(isExpanded ? null : alum.id)}
                        className="text-xs font-semibold text-[var(--minsu-primary)] inline-flex items-center gap-1"
                      >
                        {isExpanded ? 'Hide details' : 'Quick view'}
                        {isExpanded ? <ChevronUpIcon className="w-4 h-4" /> : <ChevronDownIcon className="w-4 h-4" />}
                      </button>
                      <button
                        onClick={() => handleMessage(alum)}
                        className="text-xs font-semibold text-white bg-[var(--minsu-primary)] px-3 py-1 rounded-full hover:bg-[var(--minsu-secondary)]"
                      >
                        Message
                      </button>
                    </div>
                    <div className="justify-self-end text-sm text-right text-gray-500">
                      <p>Updated {alum.updated_at ? new Date(alum.updated_at).toLocaleDateString() : '—'}</p>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="mt-4 bg-gray-50 rounded-xl p-4 border border-dashed border-gray-200 text-sm text-gray-600">
                      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                        <div>
                          <p className="text-xs uppercase tracking-wide text-gray-500">Contact</p>
                          <p className="font-semibold text-gray-900">{contactInfo}</p>
                        </div>
                        <div>
                          <p className="text-xs uppercase tracking-wide text-gray-500">Present Employment</p>
                          <p className="font-semibold text-gray-900">{presentEmployment}</p>
                        </div>
                        <div>
                          <p className="text-xs uppercase tracking-wide text-gray-500">Department / College</p>
                          <p className="font-semibold text-gray-900">{college}</p>
                        </div>
                        <div>
                          <p className="text-xs uppercase tracking-wide text-gray-500">Program / Section</p>
                          <p className="font-semibold text-gray-900">{program} • {section}</p>
                        </div>
                        <div>
                          <p className="text-xs uppercase tracking-wide text-gray-500">Employment Status</p>
                          <p className="font-semibold text-gray-900">{employmentStatus}</p>
                        </div>
                        <div>
                          <p className="text-xs uppercase tracking-wide text-gray-500">Employment Reason / Notes</p>
                          <p className="font-semibold text-gray-900">{employmentNotes}</p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </motion.div>
    </div>
  );
}

// Messages Tab Component
function MessagesTab({
  messages = [],
  profile = {},
  onRefreshMessages,
  loading = false,
  pendingChatTarget = null,
  onPendingChatConsumed,
  alumni = [],
}) {
  const currentUserId = profile?.id;
  const [conversationSearch, setConversationSearch] = useState('');
  const [conversationList, setConversationList] = useState(messages);
  const [activeConversationId, setActiveConversationId] = useState(messages[0]?.id || null);
  const [threads, setThreads] = useState({});
  const [threadLoading, setThreadLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [draftMessage, setDraftMessage] = useState('');
  const messagesEndRef = useRef(null);
  const searchInputRef = useRef(null);

  useEffect(() => {
    setConversationList(messages);
    if (!messages.length) {
      setActiveConversationId(null);
      return;
    }
    setActiveConversationId((prev) => {
      if (prev && messages.some((conv) => conv.id === prev)) {
        return prev;
      }
      return messages[0].id;
    });
  }, [messages]);

  const buildConversationId = useCallback(
    (partnerId) => {
      if (!currentUserId || !partnerId) {
        return `conversation-${partnerId || Date.now()}`;
      }
      const ids = [Number(currentUserId), Number(partnerId)].sort((a, b) => a - b);
      return ids.join('-');
    },
    [currentUserId]
  );

  const activeConversation = useMemo(
    () => conversationList.find((conv) => conv.id === activeConversationId) || null,
    [conversationList, activeConversationId]
  );

  const activeMessages = activeConversation ? threads[activeConversation.partner_id] || [] : [];

  useEffect(() => {
    if (!activeConversation || !activeConversation.partner_id) return;
    let ignore = false;

    const loadThread = async () => {
      setThreadLoading(true);
      try {
        const res = await api.get(`/api/v1/messages/thread/${activeConversation.partner_id}`);
        const payload = Array.isArray(res.data) ? res.data : res.data?.data || [];
        const normalized = payload.map((msg) => ({
          id: msg.id,
          sender: msg.sender_id === currentUserId ? 'me' : 'them',
          text: msg.body,
          timestamp: msg.created_at,
        }));
        if (!ignore) {
          setThreads((prev) => ({ ...prev, [activeConversation.partner_id]: normalized }));
          setConversationList((prev) =>
            prev.map((conv) =>
              conv.partner_id === activeConversation.partner_id
                ? { ...conv, unread_count: 0 }
                : conv
            )
          );
        }
        onRefreshMessages?.();
      } catch (error) {
        if (!ignore) {
          console.error('Failed to load chat thread:', error);
        }
      } finally {
        if (!ignore) {
          setThreadLoading(false);
        }
      }
    };

    loadThread();

    return () => {
      ignore = true;
    };
  }, [activeConversation, currentUserId, onRefreshMessages]);

  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [activeMessages.length, activeConversationId]);

  const filteredConversations = useMemo(() => {
    if (!conversationSearch.trim()) return conversationList;
    const needle = conversationSearch.trim().toLowerCase();
    return conversationList.filter((conv) => {
      const haystack = [
        conv.partner?.name,
        conv.partner?.program,
        conv.partner?.college,
        conv.last_message,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(needle);
    });
  }, [conversationSearch, conversationList]);

  const matchingContacts = useMemo(() => {
    const query = conversationSearch.trim().toLowerCase();
    if (query.length < 2 || !Array.isArray(alumni) || alumni.length === 0) {
      return [];
    }
    return alumni
      .filter((alum) => {
        if (!alum || Number(alum.id) === Number(currentUserId)) {
          return false;
        }
        const needles = [
          alum.name,
          alum.full_name,
          alum.email,
          alum.program,
          alum.college,
          alum.section,
          alum.batch_year ? `batch ${alum.batch_year}` : '',
        ];
        return needles.some((field) => (field || '').toString().toLowerCase().includes(query));
      })
      .slice(0, 8);
  }, [alumni, conversationSearch, currentUserId]);

  const handleStartConversation = useCallback(
    (contact) => {
      if (!contact?.id) return;

      setConversationList((prev) => {
        const existing = prev.find((conv) => conv.partner_id === contact.id);
        if (existing) {
          setActiveConversationId(existing.id);
          return prev;
        }

        const conversation = {
          id: buildConversationId(contact.id),
          partner_id: contact.id,
          partner: {
            id: contact.id,
            name: contact.name || contact.full_name,
            email: contact.email,
            program: contact.program || contact.program_name,
            college: contact.college || contact.college_name,
            batch_year: contact.batch_year,
            profile_photo_path: contact.profile_photo_path || contact.profile_photo_url,
          },
          last_message: '',
          last_message_at: null,
          last_message_sender_id: null,
          unread_count: 0,
        };

        setActiveConversationId(conversation.id);
        return [conversation, ...prev];
      });

      setConversationSearch('');
    },
    [buildConversationId]
  );

  useEffect(() => {
    if (!pendingChatTarget) return;
    handleStartConversation(pendingChatTarget);
    onPendingChatConsumed?.();
  }, [pendingChatTarget, handleStartConversation, onPendingChatConsumed]);

  const handleSendMessage = useCallback(async () => {
    if (!draftMessage.trim() || !activeConversation || sending) return;

    const text = draftMessage.trim();
    setSending(true);
    try {
      const response = await api.post('/api/v1/messages', {
        recipient_id: activeConversation.partner_id,
        message: text,
      });
      const payload = response.data?.data || {};
      const normalized = {
        id: payload.id || `local-${Date.now()}`,
        sender: 'me',
        text: payload.body || text,
        timestamp: payload.created_at || new Date().toISOString(),
      };

      setThreads((prev) => {
        const existing = prev[activeConversation.partner_id] || [];
        return {
          ...prev,
          [activeConversation.partner_id]: [...existing, normalized],
        };
      });

      setConversationList((prev) => {
        const updated = prev.map((conv) =>
          conv.id === activeConversation.id
            ? {
                ...conv,
                last_message: normalized.text,
                last_message_at: normalized.timestamp,
                last_message_sender_id: currentUserId,
                unread_count: 0,
              }
            : conv
        );

        return [...updated].sort((a, b) => {
          const aDate = a.last_message_at ? new Date(a.last_message_at).getTime() : 0;
          const bDate = b.last_message_at ? new Date(b.last_message_at).getTime() : 0;
          return bDate - aDate;
        });
      });

      setDraftMessage('');
      onRefreshMessages?.();
    } catch (error) {
      console.error('Failed to send message:', error);
    } finally {
      setSending(false);
    }
  }, [draftMessage, activeConversation, currentUserId, onRefreshMessages, sending]);

  const handleComposerKeyDown = (event) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      handleSendMessage();
    }
  };

  const formatTimestamp = (value) => {
    if (!value) return '';
    try {
      const date = new Date(value);
      const today = new Date();
      const sameDay =
        date.getDate() === today.getDate() &&
        date.getMonth() === today.getMonth() &&
        date.getFullYear() === today.getFullYear();

      return sameDay
        ? date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
        : date.toLocaleDateString([], { month: 'short', day: 'numeric' });
    } catch (error) {
      return value;
    }
  };

  const resolveAvatar = (entry = {}) => {
    const candidates = [
      entry.profile_photo_url,
      entry.profilePhotoUrl,
      entry.photo_url,
      entry.avatar_url,
      entry.profile_photo_path,
    ];
    for (const candidate of candidates) {
      const resolved = buildAssetUrl(candidate);
      if (resolved) return resolved;
    }
    return null;
  };

  const renderConversationList = () => {
    if (loading && !conversationList.length) {
      return (
        <div className="p-8 text-center text-gray-500">
          <div className="w-10 h-10 mx-auto mb-4 border-4 border-emerald-600/30 border-t-emerald-600 rounded-full animate-spin" />
          <p className="text-sm font-medium">Loading conversations…</p>
        </div>
      );
    }

    if (!filteredConversations.length) {
      return (
        <div className="p-8 text-center text-gray-500 space-y-3">
          <p className="font-semibold">No conversations yet</p>
          <p className="text-sm">Search by name above to start a new chat.</p>
        </div>
      );
    }

    return (
      <ul className="divide-y divide-gray-100">
        {filteredConversations.map((conversation) => {
          const isActive = activeConversation?.id === conversation.id;
          const hasUnread = conversation.unread_count > 0;
          const partner = conversation.partner || {};
          const displayName = partner.name || 'Alumni Contact';
          const initials =
            displayName
              .split(' ')
              .filter(Boolean)
              .slice(0, 2)
              .map((part) => part.charAt(0).toUpperCase())
              .join('') || 'A';
          const avatarUrl = resolveAvatar(partner);

          return (
            <li key={conversation.id}>
              <button
                type="button"
                onClick={() => setActiveConversationId(conversation.id)}
                className={`w-full text-left px-4 py-3 flex gap-3 items-center transition-colors ${
                  isActive ? 'bg-emerald-50' : 'hover:bg-gray-50'
                }`}
              >
                <div className="relative">
                  <div className="w-12 h-12 rounded-2xl bg-gray-200 flex items-center justify-center font-semibold text-gray-600 overflow-hidden">
                    {avatarUrl ? (
                      <img src={avatarUrl} alt={displayName} className="w-full h-full object-cover" loading="lazy" />
                    ) : (
                      initials
                    )}
                  </div>
                  {hasUnread && (
                    <span className="absolute -top-2 -right-1 bg-emerald-600 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">
                      {conversation.unread_count}
                    </span>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-center gap-2">
                    <p className={`text-sm font-semibold ${hasUnread ? 'text-gray-900' : 'text-gray-800'}`}>
                      {displayName}
                    </p>
                    <span className="text-xs text-gray-400 whitespace-nowrap">
                      {formatTimestamp(conversation.last_message_at)}
                    </span>
                  </div>
                  <p className="text-xs text-emerald-700 font-medium truncate">
                    {partner.program || partner.college || 'Connected alumni'}
                  </p>
                  <p className={`text-sm truncate ${hasUnread ? 'text-gray-900 font-semibold' : 'text-gray-500'}`}>
                    {conversation.last_message || 'No messages yet'}
                  </p>
                </div>
              </button>
            </li>
          );
        })}
      </ul>
    );
  };

  const convoWidthClass = activeConversation ? 'lg:w-[32%] xl:w-[28%]' : 'lg:w-[35%] xl:w-[32%]';

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Messages</h2>
        <p className="text-gray-600 mt-1">Connect with alumni and admin</p>
      </div>

      <div className="bg-white rounded-3xl shadow-2xl border border-gray-100 overflow-hidden">
        <div className="flex flex-col lg:flex-row lg:h-[70vh] xl:h-[72vh]">
          <div className={`${convoWidthClass} border-b lg:border-b-0 lg:border-r border-gray-100 flex flex-col`}>
            <div className="p-4 border-b border-gray-100">
              <div className="flex items-center gap-3">
                <div className="flex-1 flex items-center gap-2 bg-gray-100 rounded-full px-4 py-2 shadow-inner">
                  <MagnifyingGlassIcon className="w-4 h-4 text-gray-500" />
                  <input
                    ref={searchInputRef}
                    type="text"
                    value={conversationSearch}
                    onChange={(e) => setConversationSearch(e.target.value)}
                    placeholder="Search alumni or conversations..."
                    className="flex-1 bg-transparent text-sm focus:outline-none placeholder-gray-500"
                  />
                </div>
                <button
                  type="button"
                  className="hidden lg:flex items-center justify-center w-10 h-10 rounded-full bg-emerald-50 text-emerald-700"
                  title="Start a new chat"
                  onClick={() => searchInputRef.current?.focus()}
                >
                  <PlusIcon className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto">
              {renderConversationList()}

              {conversationSearch.trim().length >= 2 && (
                <div className="border-t border-gray-100">
                  <div className="px-4 py-3 flex items-center justify-between">
                    <p className="text-xs font-semibold text-gray-500">Start a new chat</p>
                  </div>
                  {matchingContacts.length === 0 ? (
                    <p className="px-4 pb-4 text-sm text-gray-500">No alumni matched “{conversationSearch.trim()}”.</p>
                  ) : (
                    <ul className="divide-y divide-gray-100">
                      {matchingContacts.map((contact) => {
                        const avatarUrl = resolveAvatar(contact);
                        const initials = (contact.name || contact.full_name || 'A')
                          .split(' ')
                          .filter(Boolean)
                          .slice(0, 2)
                          .map((part) => part.charAt(0).toUpperCase())
                          .join('') || 'A';
                        return (
                          <li key={`contact-${contact.id}`}>
                            <button
                              type="button"
                              onClick={() => handleStartConversation(contact)}
                              className="w-full text-left px-4 py-3 flex gap-3 items-center hover:bg-gray-50"
                            >
                              <div className="w-10 h-10 rounded-2xl bg-gray-200 flex items-center justify-center font-semibold text-gray-600 overflow-hidden">
                                {avatarUrl ? (
                                  <img src={avatarUrl} alt={contact.name} className="w-full h-full object-cover" loading="lazy" />
                                ) : (
                                  initials
                                )}
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-semibold text-gray-800 truncate">{contact.name || contact.full_name}</p>
                                <p className="text-xs text-gray-500 truncate">{contact.program || contact.program_name || contact.college || contact.email}</p>
                              </div>
                              <span className="text-xs font-semibold text-emerald-600">Chat</span>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="flex-1 flex flex-col bg-gray-50">
            {activeConversation ? (
              <>
                <div className="sticky top-0 z-10 bg-white border-b border-gray-100 px-6 py-4 flex items-center gap-3 shadow-sm">
                  <div className="w-12 h-12 rounded-2xl bg-gray-200 flex items-center justify-center font-semibold text-gray-600 overflow-hidden">
                    {(() => {
                      const avatarUrl = resolveAvatar(activeConversation.partner);
                      const initials = (activeConversation.partner?.name || 'A')
                        .split(' ')
                        .filter(Boolean)
                        .slice(0, 2)
                        .map((part) => part.charAt(0).toUpperCase())
                        .join('') || 'A';
                      return avatarUrl ? (
                        <img src={avatarUrl} alt={activeConversation.partner?.name} className="w-full h-full object-cover" loading="lazy" />
                      ) : (
                        initials
                      );
                    })()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="text-lg font-semibold text-gray-900 truncate">{activeConversation.partner?.name}</h3>
                    <p className="text-sm text-gray-500 truncate">{activeConversation.partner?.program || activeConversation.partner?.college || activeConversation.partner?.email}</p>
                    <p className="text-xs text-emerald-600">
                      {activeConversation.partner?.batch_year ? `Batch ${activeConversation.partner.batch_year}` : 'Connected via MinSU network'}
                    </p>
                  </div>
                  <button type="button" className="p-2 rounded-full hover:bg-gray-100">
                    <EllipsisHorizontalIcon className="w-6 h-6 text-gray-500" />
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-6 space-y-4">
                  {threadLoading && !activeMessages.length ? (
                    <div className="text-center text-gray-500 py-10 text-sm">Loading conversation…</div>
                  ) : (
                    activeMessages.map((msg) => {
                      const isMine = msg.sender === 'me';
                      return (
                        <div key={msg.id} className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
                          <div
                            className={`max-w-[80%] rounded-3xl px-4 py-3 shadow-sm text-sm ${
                              isMine
                                ? 'bg-emerald-600 text-white rounded-br-md'
                                : 'bg-white text-gray-800 rounded-bl-md border border-gray-100'
                            }`}
                          >
                            <p className="whitespace-pre-line leading-snug">{msg.text}</p>
                            <span className={`block mt-2 text-[11px] ${isMine ? 'text-emerald-100' : 'text-gray-400'}`}>
                              {formatTimestamp(msg.timestamp)}
                            </span>
                          </div>
                        </div>
                      );
                    })
                  )}
                  <div ref={messagesEndRef} />
                </div>

                <div className="border-t border-gray-200 bg-white px-4 sm:px-6 py-4">
                  <div className="flex items-end gap-3">
                    <div className="flex items-center gap-2 bg-gray-100 rounded-2xl px-4 py-2 flex-1 border border-gray-100 shadow-inner">
                      <button type="button" className="text-gray-500 hover:text-emerald-600">
                        <FaceSmileIcon className="w-5 h-5" />
                      </button>
                      <textarea
                        value={draftMessage}
                        onChange={(e) => setDraftMessage(e.target.value)}
                        onKeyDown={handleComposerKeyDown}
                        rows="1"
                        placeholder="Write a message..."
                        className="flex-1 bg-transparent resize-none focus:outline-none text-sm max-h-32"
                      />
                      <div className="flex items-center gap-2 text-gray-500">
                        <button type="button" className="hover:text-emerald-600" title="Attach file">
                          <PaperClipIcon className="w-5 h-5" />
                        </button>
                        <button type="button" className="hover:text-emerald-600" title="Upload photo">
                          <PhotoIcon className="w-5 h-5" />
                        </button>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleSendMessage}
                      disabled={sending || !draftMessage.trim()}
                      className={`flex items-center justify-center w-12 h-12 rounded-2xl text-white shadow-lg transition-colors ${
                        sending || !draftMessage.trim() ? 'bg-emerald-300 cursor-not-allowed' : 'bg-emerald-600 hover:bg-emerald-500'
                      }`}
                    >
                      <PaperAirplaneIcon className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <div className="flex flex-col items-center justify-center h-full text-center p-10 text-gray-500">
                <ChatBubbleLeftRightIcon className="w-16 h-16 text-gray-300 mb-4" />
                <p className="text-lg font-semibold text-gray-800">No conversation selected</p>
                <p className="text-sm">Choose an alumni chat or search by name to start messaging.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// Events Tab Component
function EventsTab({ events }) {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Events & News</h2>
        <p className="text-gray-600 mt-1">Stay updated with alumni activities</p>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        {events.map((event, index) => (
          <motion.div
            key={event.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
            className="bg-white rounded-2xl shadow-lg overflow-hidden hover:shadow-xl transition-all"
          >
            <div 
              className="h-32 p-6 text-white flex flex-col justify-end"
              style={{ background: `linear-gradient(135deg, ${MinsuColors.primary}, ${MinsuColors.accent})` }}
            >
              <h3 className="text-xl font-bold">{event.title}</h3>
            </div>
            <div className="p-6">
              <div className="flex items-center gap-2 text-gray-600 mb-3">
                <CalendarIcon className="w-5 h-5" />
                <span className="text-sm">{new Date(event.date).toLocaleDateString()}</span>
              </div>
              <div className="flex items-center gap-2 text-gray-600 mb-3">
                <MapPinIcon className="w-5 h-5" />
                <span className="text-sm">{event.location}</span>
              </div>
              <p className="text-gray-600 text-sm mb-4">{event.description}</p>
              <button 
                className="w-full py-2 px-4 rounded-xl text-white font-semibold shadow-lg hover:shadow-xl transition-all"
                style={{ background: `linear-gradient(135deg, ${MinsuColors.primary}, ${MinsuColors.accent})` }}
              >
                Learn More
              </button>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

// Notifications Tab Component
function NotificationsTab({ notifications }) {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Notifications</h2>
        <p className="text-gray-600 mt-1">Stay updated with important announcements</p>
      </div>

      {notifications.length === 0 ? (
        <div className="bg-white rounded-2xl shadow-lg p-12 text-center">
          <BellIcon className="w-20 h-20 mx-auto mb-4 text-gray-300" />
          <h3 className="text-xl font-bold text-gray-900 mb-2">No New Notifications</h3>
          <p className="text-gray-600">You're all caught up!</p>
        </div>
      ) : (
        <div className="space-y-4">
          {notifications.map((notif, index) => (
            <motion.div
              key={notif.id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.1 }}
              className="bg-white rounded-2xl shadow-lg p-6 hover:shadow-xl transition-all"
            >
              <div className="flex items-start gap-4">
                <div 
                  className="p-3 rounded-full text-white flex-shrink-0"
                  style={{ background: `linear-gradient(135deg, ${MinsuColors.primary}, ${MinsuColors.accent})` }}
                >
                  <BellIcon className="w-6 h-6" />
                </div>
                <div className="flex-1">
                  <h4 className="font-semibold text-gray-900 mb-1">{notif.title}</h4>
                  <p className="text-gray-600 text-sm mb-2">{notif.message}</p>
                  <p className="text-xs text-gray-400">{new Date(notif.created_at).toLocaleString()}</p>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}

// Edit Profile Modal Component
function EditProfileModal({ profile, onClose, onUpdate }) {
  const [formData, setFormData] = useState(profile);

  const handleSubmit = async (e) => {
    e.preventDefault();
    // TODO: Implement update API call
    console.log('Updating profile:', formData);
    onUpdate();
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-white rounded-2xl shadow-2xl p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-2xl font-bold text-gray-900">Edit Profile</h3>
          <button
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-gray-100 transition-all"
          >
            <XMarkIcon className="w-6 h-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium text-gray-700 mb-2 block">Full Name</label>
              <input
                type="text"
                value={formData.name || ''}
                onChange={(e) => setFormData({...formData, name: e.target.value})}
                className="w-full px-4 py-2 rounded-xl border border-gray-300 focus:ring-2 focus:ring-[var(--minsu-accent)] focus:border-transparent"
                style={{ '--minsu-accent': MinsuColors.accent }}
              />
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700 mb-2 block">Email</label>
              <input
                type="email"
                value={formData.email || ''}
                onChange={(e) => setFormData({...formData, email: e.target.value})}
                className="w-full px-4 py-2 rounded-xl border border-gray-300 focus:ring-2 focus:ring-[var(--minsu-accent)] focus:border-transparent"
                style={{ '--minsu-accent': MinsuColors.accent }}
              />
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700 mb-2 block">Contact Number</label>
              <input
                type="tel"
                value={formData.phone || ''}
                onChange={(e) => setFormData({...formData, phone: e.target.value})}
                className="w-full px-4 py-2 rounded-xl border border-gray-300 focus:ring-2 focus:ring-[var(--minsu-accent)] focus:border-transparent"
                style={{ '--minsu-accent': MinsuColors.accent }}
              />
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700 mb-2 block">Gender</label>
              <select
                value={formData.gender || ''}
                onChange={(e) => setFormData({...formData, gender: e.target.value})}
                className="w-full px-4 py-2 rounded-xl border border-gray-300 focus:ring-2 focus:ring-[var(--minsu-accent)] focus:border-transparent"
                style={{ '--minsu-accent': MinsuColors.accent }}
              >
                <option value="">Select Gender</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="text-sm font-medium text-gray-700 mb-2 block">Address</label>
              <textarea
                value={formData.address || ''}
                onChange={(e) => setFormData({...formData, address: e.target.value})}
                rows="3"
                className="w-full px-4 py-2 rounded-xl border border-gray-300 focus:ring-2 focus:ring-[var(--minsu-accent)] focus:border-transparent resize-none"
                style={{ '--minsu-accent': MinsuColors.accent }}
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-gray-200">
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-3 rounded-xl border-2 border-gray-300 text-gray-700 font-semibold hover:bg-gray-50 transition-all"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-6 py-3 rounded-xl text-white font-semibold shadow-lg hover:shadow-xl transition-all"
              style={{ background: `linear-gradient(135deg, ${MinsuColors.primary}, ${MinsuColors.accent})` }}
            >
              Save Changes
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}

function ModalShell({ title, onClose, children }) {
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-white rounded-2xl shadow-2xl p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-2xl font-bold text-gray-900">{title}</h3>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-gray-100 transition-all">
            <XMarkIcon className="w-6 h-6" />
          </button>
        </div>
        {children}
      </motion.div>
    </div>
  );
}

function EditPersonalModal({ profile, onClose, onSaved, onNotify }) {
  const [form, setForm] = useState({
    name: profile.name || '',
    email: profile.email || '',
    phone: profile.phone || '',
    address: profile.address || '',
    gender: profile.gender || ''
  });
  const [photoFile, setPhotoFile] = useState(null);
  const [saving, setSaving] = useState(false);
  const currentPhotoUrl = buildAssetUrl(profile.profile_photo_path);

  async function submit(e) {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      if (photoFile) {
        const fd = new FormData();
        fd.append('profile_picture', photoFile);
        await api.post('/api/v1/student/profile/update-photo', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      }
      await api.patch('/api/v1/student/profile/personal', form);
      onNotify?.('Personal information updated successfully');
      await onSaved();
    } catch (err) {
      console.error(err);
      onNotify?.('Failed to update personal info', 'error');
    } finally {
      setSaving(false);
    }
  }

  return (
    <ModalShell title="Edit Personal Information" onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className="text-sm font-medium text-gray-700 mb-2 block">Profile Picture</label>
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-full overflow-hidden bg-gray-200">
              {photoFile ? (
                <img src={URL.createObjectURL(photoFile)} alt="preview" className="w-full h-full object-cover" />
              ) : currentPhotoUrl ? (
                <img src={currentPhotoUrl} alt={profile.name} className="w-full h-full object-cover" />
              ) : (
                <UserIcon className="w-full h-full p-3 text-gray-400" />
              )}
            </div>
            <input type="file" accept="image/*" onChange={(e)=>setPhotoFile(e.target.files?.[0] || null)} />
          </div>
        </div>
        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <label className="text-sm font-medium text-gray-700 mb-2 block">Full Name</label>
            <input className="w-full px-4 py-2 rounded-xl border" value={form.name} onChange={(e)=>setForm({...form,name:e.target.value})} />
          </div>
          <div>
            <label className="text-sm font-medium text-gray-700 mb-2 block">Email</label>
            <input type="email" className="w-full px-4 py-2 rounded-xl border" value={form.email} onChange={(e)=>setForm({...form,email:e.target.value})} />
          </div>
          <div>
            <label className="text-sm font-medium text-gray-700 mb-2 block">Contact Number</label>
            <input className="w-full px-4 py-2 rounded-xl border" value={form.phone} onChange={(e)=>setForm({...form,phone:e.target.value})} />
          </div>
          <div>
            <label className="text-sm font-medium text-gray-700 mb-2 block">Gender</label>
            <select className="w-full px-4 py-2 rounded-xl border" value={form.gender} onChange={(e)=>setForm({...form,gender:e.target.value})}>
              <option value="">Select</option>
              <option value="male">Male</option>
              <option value="female">Female</option>
              <option value="other">Other</option>
            </select>
          </div>
          <div className="md:col-span-2">
            <label className="text-sm font-medium text-gray-700 mb-2 block">Address</label>
            <textarea className="w-full px-4 py-2 rounded-xl border" rows={3} value={form.address} onChange={(e)=>setForm({...form,address:e.target.value})} />
          </div>
        </div>
        <div className="flex justify-end gap-3 pt-4 border-t">
          <button type="button" onClick={onClose} className="px-6 py-3 rounded-xl border">Cancel</button>
          <button
            type="submit"
            disabled={saving}
            className={`px-6 py-3 rounded-xl text-white flex items-center justify-center gap-2 ${saving ? 'opacity-70 cursor-not-allowed' : ''}`}
            style={{ background: `linear-gradient(135deg, ${MinsuColors.primary}, ${MinsuColors.accent})` }}
          >
            {saving ? (
              <>
                <svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="9" strokeOpacity="0.3" />
                  <path d="M21 12a9 9 0 01-9 9" />
                </svg>
                Saving...
              </>
            ) : (
              'Save Changes'
            )}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

function EditAcademicModal({ profile, onClose, onSaved, onNotify, colleges = [], programs = [], sections = [] }) {
  const [form, setForm] = useState({
    college: profile.college || '',
    program: profile.program || profile.school || '',
    batch_year: profile.batch_year || '',
    section: profile.section || ''
  });
  const [saving, setSaving] = useState(false);
  const collegeOptions = Array.isArray(colleges) ? colleges : [];
  const programOptions = Array.isArray(programs) ? programs : [];
  const sectionOptions = Array.isArray(sections) && sections.length ? sections : ['Section 1', 'Section 2', 'Section 3', 'Section 4'];

  const renderCustomOption = (value, options, keySuffix) => {
    if (!value || options.includes(value)) return null;
    return (
      <option key={`custom-${keySuffix}`} value={value}>
        {value}
      </option>
    );
  };

  async function submit(e) {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      await api.patch('/api/v1/student/profile/academic', form);
      onNotify?.('Academic information updated successfully');
      await onSaved();
    } catch (err) {
      console.error(err);
      onNotify?.('Failed to update academic info', 'error');
    } finally {
      setSaving(false);
    }
  }

  return (
    <ModalShell title="Edit Academic Information" onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <label className="text-sm font-medium text-gray-700 mb-2 block">Department/College</label>
            <select
              className="w-full px-4 py-2 rounded-xl border bg-white"
              value={form.college}
              onChange={(e)=>setForm({...form,college:e.target.value})}
            >
              <option value="">Select Department/College</option>
              {renderCustomOption(form.college, collegeOptions, 'college')}
              {collegeOptions.map((college) => (
                <option key={college} value={college}>{college}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-sm font-medium text-gray-700 mb-2 block">Program/Course</label>
            <select
              className="w-full px-4 py-2 rounded-xl border bg-white"
              value={form.program}
              onChange={(e)=>setForm({...form,program:e.target.value})}
            >
              <option value="">Select Program/Course</option>
              {renderCustomOption(form.program, programOptions, 'program')}
              {programOptions.map((program) => (
                <option key={program} value={program}>{program}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-sm font-medium text-gray-700 mb-2 block">Batch Year</label>
            <input type="number" className="w-full px-4 py-2 rounded-xl border" value={form.batch_year} onChange={(e)=>setForm({...form,batch_year:e.target.value})} />
          </div>
          <div>
            <label className="text-sm font-medium text-gray-700 mb-2 block">Section</label>
            <select
              className="w-full px-4 py-2 rounded-xl border bg-white"
              value={form.section}
              onChange={(e)=>setForm({...form,section:e.target.value})}
            >
              <option value="">Select Section</option>
              {renderCustomOption(form.section, sectionOptions, 'section')}
              {sectionOptions.map((section) => (
                <option key={section} value={section}>{section}</option>
              ))}
            </select>
          </div>
        </div>
        <div className="flex justify-end gap-3 pt-4 border-t">
          <button type="button" onClick={onClose} className="px-6 py-3 rounded-xl border">Cancel</button>
          <button
            type="submit"
            disabled={saving}
            className={`px-6 py-3 rounded-xl text-white flex items-center justify-center gap-2 ${saving ? 'opacity-70 cursor-not-allowed' : ''}`}
            style={{ background: `linear-gradient(135deg, ${MinsuColors.primary}, ${MinsuColors.accent})` }}
          >
            {saving ? (
              <>
                <svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="9" strokeOpacity="0.3" />
                  <path d="M21 12a9 9 0 01-9 9" />
                </svg>
                Saving...
              </>
            ) : (
              'Save Changes'
            )}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

function EditEmploymentModal({ profile, onClose, onSaved, onNotify }) {
  const [form, setForm] = useState({
    company: profile.company || '',
    position: profile.position || '',
    employment_status: profile.employment_status || ''
  });
  const [saving, setSaving] = useState(false);

  async function submit(e) {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      await api.patch('/api/v1/student/profile/employment', form);
      onNotify?.('Employment information updated successfully');
      await onSaved();
    } catch (err) {
      console.error(err);
      onNotify?.('Failed to update employment info', 'error');
    } finally {
      setSaving(false);
    }
  }

  return (
    <ModalShell title="Edit Employment Information" onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <label className="text-sm font-medium text-gray-700 mb-2 block">Company</label>
            <input className="w-full px-4 py-2 rounded-xl border" value={form.company} onChange={(e)=>setForm({...form,company:e.target.value})} />
          </div>
          <div>
            <label className="text-sm font-medium text-gray-700 mb-2 block">Position</label>
            <input className="w-full px-4 py-2 rounded-xl border" value={form.position} onChange={(e)=>setForm({...form,position:e.target.value})} />
          </div>
          <div>
            <label className="text-sm font-medium text-gray-700 mb-2 block">Employment Status</label>
            <select className="w-full px-4 py-2 rounded-xl border" value={form.employment_status} onChange={(e)=>setForm({...form,employment_status:e.target.value})}>
              <option value="">Select</option>
              <option value="employed">Employed</option>
              <option value="unemployed">Unemployed</option>
              <option value="self-employed">Self-Employed</option>
              <option value="student">Student</option>
            </select>
          </div>
        </div>
        <div className="flex justify-end gap-3 pt-4 border-t">
          <button type="button" onClick={onClose} className="px-6 py-3 rounded-xl border">Cancel</button>
          <button
            type="submit"
            disabled={saving}
            className={`px-6 py-3 rounded-xl text-white flex items-center justify-center gap-2 ${saving ? 'opacity-70 cursor-not-allowed' : ''}`}
            style={{ background: `linear-gradient(135deg, ${MinsuColors.primary}, ${MinsuColors.accent})` }}
          >
            {saving ? (
              <>
                <svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="9" strokeOpacity="0.3" />
                  <path d="M21 12a9 9 0 01-9 9" />
                </svg>
                Saving...
              </>
            ) : (
              'Save Changes'
            )}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

function AddAwardModal({ onClose, onAdd, onNotify }) {
  const [form, setForm] = useState({ title: '', issuer: '', date: '', description: '' });
  async function submit(e) {
    e.preventDefault();
    try {
      const res = await api.post('/api/v1/student/profile/awards', form);
      onAdd(res.data.award);
      onNotify?.('Award added successfully');
    } catch (err) {
      console.error(err);
      onNotify?.('Failed to add award', 'error');
    }
  }
  return (
    <ModalShell title="Add Award" onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className="text-sm font-medium text-gray-700 mb-2 block">Title</label>
          <input className="w-full px-4 py-2 rounded-xl border" value={form.title} onChange={(e)=>setForm({...form,title:e.target.value})} required />
        </div>
        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <label className="text-sm font-medium text-gray-700 mb-2 block">Issuer</label>
            <input className="w-full px-4 py-2 rounded-xl border" value={form.issuer} onChange={(e)=>setForm({...form,issuer:e.target.value})} />
          </div>
          <div>
            <label className="text-sm font-medium text-gray-700 mb-2 block">Date</label>
            <input type="date" className="w-full px-4 py-2 rounded-xl border" value={form.date} onChange={(e)=>setForm({...form,date:e.target.value})} />
          </div>
        </div>
        <div>
          <label className="text-sm font-medium text-gray-700 mb-2 block">Description</label>
          <textarea className="w-full px-4 py-2 rounded-xl border" rows={3} value={form.description} onChange={(e)=>setForm({...form,description:e.target.value})} />
        </div>
        <div className="flex justify-end gap-3 pt-4 border-t">
          <button type="button" onClick={onClose} className="px-6 py-3 rounded-xl border">Cancel</button>
          <button type="submit" className="px-6 py-3 rounded-xl text-white" style={{ background: `linear-gradient(135deg, ${MinsuColors.primary}, ${MinsuColors.accent})` }}>Add Award</button>
        </div>
      </form>
    </ModalShell>
  );
}

function AddCertificationModal({ onClose, onAdd, onNotify }) {
  const [form, setForm] = useState({ title: '', issuer: '', date: '', expiry_date: '', credential_id: '' });
  async function submit(e) {
    e.preventDefault();
    try {
      const res = await api.post('/api/v1/student/profile/certifications', form);
      onAdd(res.data.certification);
      onNotify?.('Certification added successfully');
    } catch (err) {
      console.error(err);
      onNotify?.('Failed to add certification', 'error');
    }
  }
  return (
    <ModalShell title="Add Certification" onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className="text-sm font-medium text-gray-700 mb-2 block">Title</label>
          <input className="w-full px-4 py-2 rounded-xl border" value={form.title} onChange={(e)=>setForm({...form,title:e.target.value})} required />
        </div>
        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <label className="text-sm font-medium text-gray-700 mb-2 block">Issuer</label>
            <input className="w-full px-4 py-2 rounded-xl border" value={form.issuer} onChange={(e)=>setForm({...form,issuer:e.target.value})} />
          </div>
          <div>
            <label className="text-sm font-medium text-gray-700 mb-2 block">Issued Date</label>
            <input type="date" className="w-full px-4 py-2 rounded-xl border" value={form.date} onChange={(e)=>setForm({...form,date:e.target.value})} />
          </div>
        </div>
        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <label className="text-sm font-medium text-gray-700 mb-2 block">Expiry Date</label>
            <input type="date" className="w-full px-4 py-2 rounded-xl border" value={form.expiry_date} onChange={(e)=>setForm({...form,expiry_date:e.target.value})} />
          </div>
          <div>
            <label className="text-sm font-medium text-gray-700 mb-2 block">Credential ID</label>
            <input className="w-full px-4 py-2 rounded-xl border" value={form.credential_id} onChange={(e)=>setForm({...form,credential_id:e.target.value})} />
          </div>
        </div>
        <div className="flex justify-end gap-3 pt-4 border-t">
          <button type="button" onClick={onClose} className="px-6 py-3 rounded-xl border">Cancel</button>
          <button type="submit" className="px-6 py-3 rounded-xl text-white" style={{ background: `linear-gradient(135deg, ${MinsuColors.primary}, ${MinsuColors.accent})` }}>Add Certification</button>
        </div>
      </form>
    </ModalShell>
  );
}

function Toast({ toast, onClose }) {
  return (
    <AnimatePresence>
      {toast && (
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          className="fixed top-4 right-4 z-[120]"
        >
          <div
            className={`flex items-center gap-3 px-4 py-3 rounded-2xl shadow-xl text-white ${
              toast.tone === 'error' ? 'bg-red-600' : 'bg-emerald-600'
            }`}
          >
            <CheckCircleIcon className="w-5 h-5" />
            <p className="text-sm font-semibold">{toast.message}</p>
            <button onClick={onClose} className="p-1 rounded-full hover:bg-white/20">
              <XMarkIcon className="w-4 h-4" />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
