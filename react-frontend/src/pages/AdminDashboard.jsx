import React, { useEffect, useMemo, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  AcademicCapIcon,
  ArrowRightOnRectangleIcon,
  Bars3Icon,
  BellIcon,
  ChartBarIcon,
  CheckCircleIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  ClockIcon,
  EllipsisVerticalIcon,
  FunnelIcon,
  MagnifyingGlassIcon,
  TrashIcon,
  UsersIcon,
  XCircleIcon,
  XMarkIcon,
} from '@heroicons/react/24/outline';
import { useNavigate } from 'react-router-dom';
import api, { getCsrfToken } from '../api/axios';

const MinsuColors = {
  primary: '#0B3D2E',
  secondary: '#1E6B52',
  accent: '#2A9375',
  gold: '#D4AF37',
  light: '#F8FAFC',
  dark: '#06281E',
};

const initialFilters = {
  batch_year: '',
  program: '',
  college: '',
  section: '',
  name: '',
  employment_status: '',
};

const initialAnnouncementForm = {
  recipientScope: 'all',
  recipientLabel: 'All Alumni (General)',
  recipientCount: 0,
  recipientUserIds: [],
  batch_year: '',
  program: '',
  section: '',
  userId: '',
  title: '',
  message: '',
  type: 'general',
};

const initialAnnouncementDetailForm = {
  title: '',
  message: '',
  type: 'general',
};

const NAV_ITEMS = [
  { id: 'overview', label: 'Overview', icon: ChartBarIcon },
  { id: 'filters', label: 'Cohort Filters', icon: FunnelIcon },
  { id: 'pending', label: 'Pending Approvals', icon: ClockIcon },
  { id: 'directory', label: 'Directory', icon: UsersIcon },
  { id: 'announcements', label: 'Announcements', icon: BellIcon },
];

const ACTIVITY_LOGS_PAGE_SIZE = 5;

const getBackendBaseUrl = () => {
  const envUrl = import.meta.env.VITE_BACKEND_URL && import.meta.env.VITE_BACKEND_URL.trim();
  if (envUrl) return envUrl.replace(/\/$/, '');
  if (api?.defaults?.baseURL) return api.defaults.baseURL.replace(/\/$/, '');
  return '';
};

const resolveAssetUrl = (value) => {
  if (!value) return null;
  if (/^https?:\/\//i.test(value)) return value;

  const normalize = (raw = '') => {
    let cleaned = raw.replace(/\\/g, '/').replace(/^\/+/, '');
    if (!cleaned) return '';
    if (/^api\/v1\/media\//i.test(cleaned)) return cleaned.replace(/\/\/+/g, '/');
    if (/^storage\//i.test(cleaned)) cleaned = cleaned.replace(/^storage\//i, '');
    if (/^public\//i.test(cleaned)) cleaned = cleaned.replace(/^public\//i, '');
    return cleaned.replace(/\/\/+/g, '/');
  };

  const base = getBackendBaseUrl();
  const normalizedPath = normalize(value);
  if (!normalizedPath) return null;

  if (!base) {
    return normalizedPath.startsWith('api/v1/media/')
      ? `/${normalizedPath}`
      : `/api/v1/media/${normalizedPath}`;
  }

  if (normalizedPath.startsWith('api/v1/media/')) {
    return `${base}/${normalizedPath}`;
  }

  return `${base}/api/v1/media/${normalizedPath}`;
};

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [activeSection, setActiveSection] = useState('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [darkMode] = useState(false);
  const [stats, setStats] = useState({});
  const [filters, setFilters] = useState(initialFilters);
  const [filterDraft, setFilterDraft] = useState(initialFilters);
  const [directoryDraft, setDirectoryDraft] = useState(initialFilters);
  const [directoryResultsVisible, setDirectoryResultsVisible] = useState(false);
  const [alumni, setAlumni] = useState([]);
  const [alumniLoading, setAlumniLoading] = useState(false);
  const [pendingUsers, setPendingUsers] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [announcementForm, setAnnouncementForm] = useState(initialAnnouncementForm);
  const [announcementStatus, setAnnouncementStatus] = useState('');
  const [showAnnouncementModal, setShowAnnouncementModal] = useState(false);
  const [pendingLoading, setPendingLoading] = useState(false);
  const [logoutLoading, setLogoutLoading] = useState(false);
  const [error, setError] = useState('');
  const [loadErrors, setLoadErrors] = useState([]);
  const [activityLogs, setActivityLogs] = useState([]);
  const [activityLoading, setActivityLoading] = useState(false);
  const [activityPage, setActivityPage] = useState(1);
  const [selectedPendingUser, setSelectedPendingUser] = useState(null);
  const [showPendingDetailModal, setShowPendingDetailModal] = useState(false);
  const [selectedBatch, setSelectedBatch] = useState(initialFilters.batch_year || null);
  const [selectedProgram, setSelectedProgram] = useState(initialFilters.program || null);
  const [selectedSection, setSelectedSection] = useState(initialFilters.section || null);
  const [selectedAnnouncement, setSelectedAnnouncement] = useState(null);
  const [showAnnouncementDetailModal, setShowAnnouncementDetailModal] = useState(false);
  const [announcementDetailForm, setAnnouncementDetailForm] = useState(initialAnnouncementDetailForm);
  const [announcementDetailStatus, setAnnouncementDetailStatus] = useState('');
  const [announcementDetailSaving, setAnnouncementDetailSaving] = useState(false);
  const [announcementDetailDeleting, setAnnouncementDetailDeleting] = useState(false);
  const [filterOptions, setFilterOptions] = useState({ programs: [], colleges: [], sections: [], batch_years: [] });
  const [filterOptionsLoading, setFilterOptionsLoading] = useState(false);
  const [cohortResults, setCohortResults] = useState([]);
  const [cohortResultsVisible, setCohortResultsVisible] = useState(false);
  const [cohortResultsError, setCohortResultsError] = useState('');
  const [cohortApplying, setCohortApplying] = useState(false);
  const [alumniDetailModal, setAlumniDetailModal] = useState({
    open: false,
    loading: false,
    error: '',
    student: null,
    documents: [],
    notifications: [],
    summary: null,
  });
  const normalizeAnnouncement = useCallback((item = {}) => ({
    id: item.id,
    group_key: item.group_key ?? null,
    title: item.title || 'Untitled Announcement',
    message: item.message ?? '',
    content: item.content ?? item.message ?? '',
    type: item.type || 'general',
    target: item.target || 'students',
    recipient_scope: item.recipient_scope || 'all',
    recipient_label:
      item.recipient_label || (item.recipient_scope === 'landing' ? 'Landing Page (Public)' : 'All Alumni (General)'),
    recipient_count: typeof item.recipient_count === 'number' ? item.recipient_count : null,
    batch_year: item.batch_year || null,
    program: item.program || null,
    section: item.section || null,
    created_at: item.created_at,
    updated_at: item.updated_at,
    notification_ids: Array.isArray(item.notification_ids) ? item.notification_ids : [],
    audience_type: item.audience_type || (item.target === 'student' ? 'targeted' : 'broadcast'),
  }), []);
  const closeAnnouncementDetailModal = useCallback(() => {
    setShowAnnouncementDetailModal(false);
    setSelectedAnnouncement(null);
    setAnnouncementDetailForm(initialAnnouncementDetailForm);
    setAnnouncementDetailStatus('');
  }, []);
  const handleAnnouncementSelect = useCallback((announcement) => {
    if (!announcement) return;
    setSelectedAnnouncement(announcement);
    setAnnouncementDetailForm({
      title: announcement.title || '',
      message: announcement.content || '',
      type: announcement.type || 'general',
    });
    setAnnouncementDetailStatus('');
    setShowAnnouncementDetailModal(true);
  }, []);
  const isProfileApproved = useCallback((profile = {}) => {
    if (typeof profile.is_approved === 'boolean') {
      return profile.is_approved;
    }
    const status = (profile.status || profile.approval_status || '').toString().toLowerCase();
    return status === 'approved';
  }, []);

  const approvedAlumni = useMemo(() => {
    return (alumni || []).filter((profile) => isProfileApproved(profile));
  }, [alumni, isProfileApproved]);

  const normalizeValue = useCallback((value) => (value ?? '').toString().trim(), []);
  const equalsValue = useCallback(
    (a, b) => normalizeValue(a).toLowerCase() === normalizeValue(b).toLowerCase(),
    [normalizeValue]
  );
  const formatLabel = useCallback(
    (value, fallback = '') => {
      const trimmed = normalizeValue(value);
      return trimmed || fallback;
    },
    [normalizeValue]
  );
  const toKey = useCallback((value) => normalizeValue(value).toLowerCase(), [normalizeValue]);

  const buildCohortSummaries = useCallback(
    (records = []) => {
      const summaryMap = new Map();

      records.forEach((record = {}) => {
        if (!isProfileApproved(record)) {
          return;
        }

        const batchLabel = formatLabel(record.batch_year, 'Unspecified Batch');
        const programLabel = formatLabel(record.program_name || record.program || record.school, 'Unspecified Program');
        const collegeLabel = formatLabel(record.college_name || record.college, 'Unspecified College');
        const sectionLabel = formatLabel(record.section_name || record.section, 'Unspecified Section');

        const key = [batchLabel, programLabel, collegeLabel, sectionLabel]
          .map((part) => part.toLowerCase())
          .join('|');

        if (!summaryMap.has(key)) {
          summaryMap.set(key, {
            key,
            batch_year: batchLabel,
            program: programLabel,
            college: collegeLabel,
            section: sectionLabel,
            count: 0,
          });
        }

        const entry = summaryMap.get(key);
        entry.count += 1;
      });

      return Array.from(summaryMap.values()).sort((a, b) => {
        if (b.count !== a.count) {
          return b.count - a.count;
        }
        return a.program.localeCompare(b.program, undefined, { sensitivity: 'base' });
      });
    },
    [formatLabel, isProfileApproved]
  );

  useEffect(() => {
    fetchStats();
    fetchAlumni();
    fetchPendingUsers();
    fetchAnnouncements();
    fetchActivityLogs();
    fetchFilterOptions();
  }, []);

  useEffect(() => {
    setActivityPage((prev) => {
      const maxPage = Math.max(1, Math.ceil((activityLogs.length || 0) / ACTIVITY_LOGS_PAGE_SIZE));
      return Math.min(prev, maxPage);
    });
  }, [activityLogs.length]);

  useEffect(() => {
    if (!filters.batch_year) {
      setSelectedBatch(null);
      setSelectedProgram(null);
      setSelectedSection(null);
      return;
    }
    setSelectedBatch(filters.batch_year);
  }, [filters.batch_year]);

  useEffect(() => {
    if (!filters.program) {
      setSelectedProgram(null);
      return;
    }
    setSelectedProgram(filters.program);
  }, [filters.program]);

  useEffect(() => {
    if (!filters.section) {
      setSelectedSection(null);
      return;
    }
    setSelectedSection(filters.section);
  }, [filters.section]);

  useEffect(() => {
    setFilterDraft((prev) => ({
      ...prev,
      batch_year: filters.batch_year || '',
      program: filters.program || '',
      college: filters.college || '',
      section: filters.section || '',
    }));
  }, [filters.batch_year, filters.program, filters.college, filters.section]);

  useEffect(() => {
    setDirectoryDraft((prev) => ({
      ...prev,
      batch_year: filters.batch_year || '',
      program: filters.program || '',
      college: filters.college || '',
      section: filters.section || '',
      employment_status: filters.employment_status || '',
      name: filters.name || '',
    }));
  }, [filters.batch_year, filters.program, filters.college, filters.section, filters.employment_status, filters.name]);

  const hasSearchQuery = useMemo(() => Boolean((directoryDraft.name || '').trim()), [directoryDraft.name]);

  const hasDropdownDraftSelection = useMemo(() => {
    return Boolean(
      (directoryDraft.batch_year || '').trim() ||
        (directoryDraft.program || '').trim() ||
        (directoryDraft.college || '').trim() ||
        (directoryDraft.section || '').trim() ||
        (directoryDraft.employment_status || '').trim()
    );
  }, [directoryDraft.batch_year, directoryDraft.program, directoryDraft.college, directoryDraft.section, directoryDraft.employment_status]);

  const directoryHasAnySelection = useMemo(() => hasSearchQuery || hasDropdownDraftSelection, [hasSearchQuery, hasDropdownDraftSelection]);

  useEffect(() => {
    if (hasSearchQuery) {
      setDirectoryResultsVisible(true);
      return;
    }

    if (!directoryResultsVisible) {
      return;
    }

    if (!hasDropdownDraftSelection) {
      setDirectoryResultsVisible(false);
      return;
    }

    const monitoredKeys = ['batch_year', 'program', 'college', 'section', 'employment_status'];
    const hasChanges = monitoredKeys.some((key) => {
      const draftValue = (directoryDraft[key] || '').toString().trim();
      const appliedValue = (filters[key] || '').toString().trim();
      return draftValue !== appliedValue;
    });

    if (hasChanges) {
      setDirectoryResultsVisible(false);
    }
  }, [hasSearchQuery, directoryResultsVisible, hasDropdownDraftSelection, directoryDraft.batch_year, directoryDraft.program, directoryDraft.college, directoryDraft.section, directoryDraft.employment_status, filters.batch_year, filters.program, filters.college, filters.section, filters.employment_status]);

  const handleFetchError = (name, err) => {
    const message = err.response?.data?.message || err.message || 'Failed to load resource';
    setLoadErrors((prev) => {
      const filtered = prev.filter((entry) => entry.name !== name);
      return [...filtered, { name, message, status: err.response?.status }];
    });
    setError('Some data failed to load.');
  };

  const clearFetchError = (name) => {
    setLoadErrors((prev) => {
      const next = prev.filter((entry) => entry.name !== name);
      if (next.length === 0) {
        setError('');
      }
      return next;
    });
  };

  const handleAuthError = (err) => {
    if (err.response?.status === 401) {
      navigate('/login');
    }
  };

  const fetchStats = async () => {
    try {
      const response = await api.get('/api/v1/admin/stats');
      setStats(response.data || {});
      clearFetchError('Stats');
    } catch (err) {
      console.error('Failed to load stats', err);
      handleFetchError('Stats', err);
      handleAuthError(err);
    }
  };

  const fetchAlumni = async (overrideFilters) => {
    const source = overrideFilters || filters;
    const params = {};
    ['batch_year', 'program', 'college', 'section'].forEach((key) => {
      const rawValue = source?.[key];
      const value = typeof rawValue === 'number' ? String(rawValue) : (rawValue || '').toString().trim();
      if (value) {
        params[key] = value;
      }
    });

    setAlumniLoading(true);
    try {
      const response = await api.get('/api/v1/admin/students', { params });
      const payload = Array.isArray(response.data)
        ? response.data
        : Array.isArray(response.data?.data)
          ? response.data.data
          : [];
      setAlumni(payload);
      clearFetchError('Alumni');
      return { data: payload, error: null };
    } catch (err) {
      console.error('Failed to load alumni', err);
      handleFetchError('Alumni', err);
      handleAuthError(err);
      return { data: [], error: err };
    } finally {
      setAlumniLoading(false);
    }
  };

  const fetchFilterOptions = async () => {
    setFilterOptionsLoading(true);
    try {
      const response = await api.get('/api/v1/admin/filters/options');
      const payload = response.data || {};
      setFilterOptions({
        programs: Array.isArray(payload.programs) ? payload.programs : [],
        colleges: Array.isArray(payload.colleges) ? payload.colleges : [],
        sections: Array.isArray(payload.sections) ? payload.sections : [],
        batch_years: Array.isArray(payload.batch_years) ? payload.batch_years : [],
      });
      clearFetchError('Filter Options');
    } catch (err) {
      console.error('Failed to load filter options', err);
      handleFetchError('Filter Options', err);
      handleAuthError(err);
    } finally {
      setFilterOptionsLoading(false);
    }
  };

  const fetchPendingUsers = async () => {
    setPendingLoading(true);
    try {
      const response = await api.get('/api/v1/admin/pending/summary');
      setPendingUsers(response.data || []);
      clearFetchError('Pending');
    } catch (err) {
      console.error('Failed to load pending users', err);
      handleFetchError('Pending', err);
      handleAuthError(err);
    } finally {
      setPendingLoading(false);
    }
  };

  const fetchAnnouncements = async () => {
    try {
      const response = await api.get('/api/v1/admin/announcements');
      const entries = Array.isArray(response.data) ? response.data : response.data?.data || [];
      const grouped = new Map();

      entries.forEach((item) => {
        const normalizedItem = normalizeAnnouncement(item);
        const dedupeKey = normalizedItem.group_key || `legacy-${normalizedItem.id}`;
        if (!grouped.has(dedupeKey)) {
          grouped.set(dedupeKey, { ...normalizedItem });
          return;
        }

        const existing = grouped.get(dedupeKey);
        const normalizedCount = typeof normalizedItem.recipient_count === 'number' ? normalizedItem.recipient_count : null;
        if (typeof existing.recipient_count !== 'number' && normalizedCount !== null) {
          existing.recipient_count = normalizedCount;
        }
        if ((!existing.notification_ids || existing.notification_ids.length === 0) && normalizedItem.notification_ids.length) {
          existing.notification_ids = normalizedItem.notification_ids;
        }
      });

      const normalizedList = Array.from(grouped.values()).sort((a, b) => {
        const aTime = a.created_at ? new Date(a.created_at).getTime() : 0;
        const bTime = b.created_at ? new Date(b.created_at).getTime() : 0;
        return bTime - aTime;
      });

      setAnnouncements(normalizedList);
      clearFetchError('Announcements');
      return normalizedList;
    } catch (err) {
      console.error('Failed to load announcements', err);
      handleFetchError('Announcements', err);
      handleAuthError(err);
      return [];
    }
  };

  const fetchActivityLogs = async () => {
    setActivityLoading(true);
    try {
      const response = await api.get('/api/v1/admin/activity-logs', { params: { limit: 10 } });
      setActivityLogs(Array.isArray(response.data) ? response.data : response.data?.data || []);
      clearFetchError('Activity Logs');
    } catch (err) {
      console.error('Failed to load activity logs', err);
      handleFetchError('Activity Logs', err);
      handleAuthError(err);
    } finally {
      setActivityLoading(false);
    }
  };

  const approve = async (userId) => {
    if (!userId) return;
    try {
      await api.post(`/api/v1/admin/approve/${userId}`);
      setPendingUsers((prev) => prev.filter((user) => user.id !== userId));
      fetchStats();
      fetchAlumni();
    } catch (err) {
      console.error('Approve failed', err);
      alert(err.response?.data?.message || 'Failed to approve user.');
      handleAuthError(err);
    }
  };

  const reject = async (userId) => {
    if (!userId) return;
    if (!window.confirm('Rejecting will permanently delete this registration. Continue?')) return;
    try {
      await api.delete(`/api/v1/admin/reject/${userId}`);
      setPendingUsers((prev) => prev.filter((user) => user.id !== userId));
      fetchStats();
      fetchAlumni();
    } catch (err) {
      console.error('Reject failed', err);
      alert(err.response?.data?.message || 'Failed to reject user.');
      handleAuthError(err);
    }
  };

  const deleteStudent = async (studentId) => {
    if (!studentId) return;
    if (!window.confirm('Delete this alumni profile? This cannot be undone.')) return;
    try {
      await api.delete(`/api/v1/admin/students/${studentId}`);
      setAlumni((prev) => prev.filter((alum) => alum.id !== studentId));
    } catch (err) {
      console.error('Delete student failed', err);
      alert(err.response?.data?.message || 'Failed to delete alumni record.');
      handleAuthError(err);
    }
  };

  const deleteAnnouncement = async (announcementId, options = {}) => {
    const { askConfirmation = true } = options;
    if (!announcementId) return false;
    if (askConfirmation && !window.confirm('Delete this announcement?')) return false;
    try {
      await api.delete(`/api/v1/admin/announcements/${announcementId}`);
      await fetchAnnouncements();
      if (selectedAnnouncement?.id === announcementId) {
        closeAnnouncementDetailModal();
      }
      return true;
    } catch (err) {
      console.error('Announcement deletion failed', err);
      alert(err.response?.data?.message || 'Failed to delete announcement.');
      handleAuthError(err);
      return false;
    }
  };

  const handleAnnouncementUpdate = async () => {
    if (!selectedAnnouncement) return;
    const trimmedTitle = announcementDetailForm.title.trim();
    const trimmedMessage = announcementDetailForm.message.trim();
    if (!trimmedTitle || !trimmedMessage) {
      setAnnouncementDetailStatus('Title and message are required.');
      return;
    }

    setAnnouncementDetailSaving(true);
    setAnnouncementDetailStatus('');

    try {
      const response = await api.patch(`/api/v1/admin/announcements/${selectedAnnouncement.id}`, {
        title: trimmedTitle,
        message: trimmedMessage,
        type: announcementDetailForm.type || 'general',
      });

      const updatedList = (await fetchAnnouncements()) || [];
      const normalizedResponse = response.data?.announcement
        ? normalizeAnnouncement(response.data.announcement)
        : null;

      const replacement =
        normalizedResponse ||
        updatedList.find((item) => {
          if (selectedAnnouncement.group_key && item.group_key) {
            return item.group_key === selectedAnnouncement.group_key;
          }
          return item.id === selectedAnnouncement.id;
        });

      if (replacement) {
        setSelectedAnnouncement(replacement);
        setAnnouncementDetailForm({
          title: replacement.title || '',
          message: replacement.content || '',
          type: replacement.type || 'general',
        });
      }

      setAnnouncementDetailStatus('Announcement updated successfully.');
    } catch (err) {
      console.error('Announcement update failed', err);
      setAnnouncementDetailStatus(err.response?.data?.message || 'Failed to update announcement.');
      handleAuthError(err);
    } finally {
      setAnnouncementDetailSaving(false);
    }
  };

  const handleAnnouncementDelete = async () => {
    if (!selectedAnnouncement?.id) return;
    setAnnouncementDetailStatus('');
    setAnnouncementDetailDeleting(true);
    try {
      const deleted = await deleteAnnouncement(selectedAnnouncement.id);
      if (!deleted) return;
    } finally {
      setAnnouncementDetailDeleting(false);
    }
  };

  const handleSendMessage = async (event) => {
    event.preventDefault();
    setAnnouncementStatus('');
    const trimmedTitle = announcementForm.title.trim();
    const trimmedMessage = announcementForm.message.trim();
    if (!trimmedTitle || !trimmedMessage) {
      setAnnouncementStatus('Title and message are required.');
      return;
    }

    const scope = announcementForm.recipientScope || 'all';
    const payload = {
      title: trimmedTitle,
      message: trimmedMessage,
      type: announcementForm.type,
      recipient_scope: scope,
      recipient_label: announcementForm.recipientLabel || '',
      batch_year: announcementForm.batch_year || null,
      program: announcementForm.program || null,
      section: announcementForm.section || null,
      recipient_count: announcementForm.recipientCount || 0,
    };

    if (scope === 'landing') {
      payload.target = 'landing';
      payload.recipient_scope = 'landing';
    } else if (scope === 'student' && announcementForm.userId) {
      payload.user_id = Number(announcementForm.userId);
      payload.target = 'student';
      payload.recipient_count = 1;
    } else if (['batch', 'program', 'section'].includes(scope)) {
      if (!announcementForm.recipientUserIds.length) {
        setAnnouncementStatus('No recipients found for the selected group.');
        return;
      }
      payload.user_ids = announcementForm.recipientUserIds;
      payload.recipient_scope = scope;
      payload.target = 'students';
      payload.recipient_count = announcementForm.recipientUserIds.length;
    } else {
      payload.target = 'students';
    }

    try {
      await api.post('/api/v1/admin/notifications/send', payload);
      setAnnouncementStatus('Announcement published successfully.');
      setAnnouncementForm(initialAnnouncementForm);
      fetchAnnouncements();
    } catch (err) {
      console.error('Announcement creation failed', err);
      setAnnouncementStatus(err.response?.data?.message || 'Failed to publish announcement.');
      handleAuthError(err);
    }
  };

  const handleLogout = async () => {
    setLogoutLoading(true);
    try {
      await getCsrfToken();
    } catch (err) {
      console.debug('CSRF fetch failed before logout', err);
    }
    try {
      await api.post('/api/v1/logout');
    } catch (err) {
      console.error('Logout failed', err);
    } finally {
      setLogoutLoading(false);
      navigate('/login');
    }
  };

  const handleNavigate = (section) => {
    setActiveSection(section);
    setSidebarOpen(false);
  };

  const handlePendingDetails = (user) => {
    if (!user) return;
    setSelectedPendingUser(user);
    setShowPendingDetailModal(true);
  };

  const handlePendingModalClose = () => {
    setShowPendingDetailModal(false);
    setSelectedPendingUser(null);
  };

  const applyCohortFilters = useCallback(async () => {
    const payload = {
      batch_year: (filterDraft.batch_year || '').toString().trim(),
      program: (filterDraft.program || '').toString().trim(),
      college: (filterDraft.college || '').toString().trim(),
      section: (filterDraft.section || '').toString().trim(),
    };

    setFilters((prev) => ({
      ...prev,
      ...payload,
    }));

    setCohortApplying(true);
    setCohortResultsVisible(true);
    setCohortResultsError('');

    const { data, error } = await fetchAlumni(payload);

    setCohortApplying(false);

    if (error) {
      setCohortResults([]);
      setCohortResultsError(error.response?.data?.message || 'Unable to load cohort results.');
      return;
    }

    setCohortResults(buildCohortSummaries(data));
  }, [filterDraft, fetchAlumni, buildCohortSummaries]);

  const clearCohortFilters = useCallback(async () => {
    const resetPayload = {
      batch_year: '',
      program: '',
      college: '',
      section: '',
    };

    setFilterDraft((prev) => ({
      ...prev,
      ...resetPayload,
    }));

    setFilters((prev) => ({
      ...prev,
      ...resetPayload,
    }));

    setCohortResults([]);
    setCohortResultsVisible(false);
    setCohortResultsError('');
    setCohortApplying(false);

    await fetchAlumni(resetPayload);
  }, [fetchAlumni]);

  const displayedAlumni = useMemo(() => {
    const contains = (value = '', needle = '') => value.toString().toLowerCase().includes(needle.toLowerCase());
    return approvedAlumni.filter((profile) => {
      if (filters.name) {
        const query = filters.name.toString().trim().toLowerCase();
        const searchableFields = [
          profile.name,
          profile.email,
          profile.batch_year,
          profile.program_name,
          profile.program,
          profile.section_name,
          profile.section,
        ];
        const matches = searchableFields.some((field) => contains(field || '', query));
        if (!matches) return false;
      }
      if (filters.batch_year && !equalsValue(profile.batch_year, filters.batch_year)) return false;
      if (filters.program) {
        const source = profile.program_name || profile.program || profile.school || '';
        if (!equalsValue(source, filters.program)) return false;
      }
      if (filters.college) {
        const source = profile.college_name || profile.college || '';
        if (!equalsValue(source, filters.college)) return false;
      }
      if (filters.section) {
        const source = profile.section_name || profile.section || '';
        if (!equalsValue(source, filters.section)) return false;
      }
      if (filters.employment_status) {
        const status = (profile.employment_status || '').toLowerCase();
        if (status !== filters.employment_status.toLowerCase()) return false;
      }
      return true;
    });
  }, [approvedAlumni, filters.batch_year, filters.program, filters.college, filters.section, filters.employment_status, filters.name, equalsValue]);

  const groupedDirectory = useMemo(() => {
    const batchMap = new Map();
    (approvedAlumni || []).forEach((profile) => {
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
          alumni: [],
        });
      }
      const sectionEntry = programEntry.sections.get(sectionKey);
      sectionEntry.alumni.push(profile);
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
                alumni: section.alumni.sort((aProfile, bProfile) => (aProfile.name || '').localeCompare(bProfile.name || '')),
              })),
          })),
        }));
      }, [approvedAlumni, formatLabel, toKey]);

  const availableColleges = useMemo(() => {
    const map = new Map();
    (approvedAlumni || []).forEach((profile = {}) => {
      if (directoryDraft.batch_year && !equalsValue(profile.batch_year, directoryDraft.batch_year)) {
        return;
      }
      if (directoryDraft.program) {
        const programName = profile.program_name || profile.program || profile.school || '';
        if (!equalsValue(programName, directoryDraft.program)) {
          return;
        }
      }
      if (directoryDraft.section) {
        const sectionName = profile.section_name || profile.section || '';
        if (!equalsValue(sectionName, directoryDraft.section)) {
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
  }, [approvedAlumni, directoryDraft.batch_year, directoryDraft.program, directoryDraft.section, equalsValue, formatLabel]);

  const handleDraftBatchSelect = useCallback(
    (batchLabel) => {
      setDirectoryDraft((prev) => {
        const isSame = equalsValue(prev.batch_year, batchLabel);
        return {
          ...prev,
          batch_year: isSame ? '' : batchLabel,
          program: '',
          section: '',
        };
      });
    },
    [equalsValue]
  );

  const handleDraftProgramSelect = useCallback(
    (programLabel) => {
      setDirectoryDraft((prev) => {
        if (!prev.batch_year) {
          return prev;
        }
        const isSame = equalsValue(prev.program, programLabel);
        return {
          ...prev,
          program: isSame ? '' : programLabel,
          section: '',
        };
      });
    },
    [equalsValue]
  );

  const handleDraftSectionSelect = useCallback(
    (sectionLabel) => {
      setDirectoryDraft((prev) => {
        if (!prev.batch_year || !prev.program) {
          return prev;
        }
        const isSame = equalsValue(prev.section, sectionLabel);
        return {
          ...prev,
          section: isSame ? '' : sectionLabel,
        };
      });
    },
    [equalsValue]
  );

  const handleDraftCollegeSelect = useCallback(
    (collegeLabel) => {
      setDirectoryDraft((prev) => ({
        ...prev,
        college: equalsValue(prev.college, collegeLabel) ? '' : collegeLabel,
      }));
    },
    [equalsValue]
  );

  const handleDraftEmploymentSelect = useCallback((value) => {
    setDirectoryDraft((prev) => ({ ...prev, employment_status: value }));
  }, []);

  const handleDraftNameChange = useCallback(
    (value) => {
      setDirectoryDraft((prev) => ({ ...prev, name: value }));
      setFilters((prev) => {
        if ((prev.name || '') === value) {
          return prev;
        }
        return { ...prev, name: value };
      });
      setDirectoryResultsVisible((prev) => {
        if (value.trim()) {
          return true;
        }
        if (!hasDropdownDraftSelection) {
          return false;
        }
        return prev;
      });
    },
    [hasDropdownDraftSelection]
  );

  const applyDirectoryFilters = useCallback(() => {
    if (!hasDropdownDraftSelection) {
      return;
    }

    setFilters((prev) => ({
      ...prev,
      batch_year: directoryDraft.batch_year || '',
      program: directoryDraft.program || '',
      college: directoryDraft.college || '',
      section: directoryDraft.section || '',
      employment_status: directoryDraft.employment_status || '',
      name: directoryDraft.name || '',
    }));
    setDirectoryResultsVisible(true);
  }, [directoryDraft, hasDropdownDraftSelection]);

  const resetDirectoryFilters = useCallback(() => {
    setFilters((prev) => ({
      ...prev,
      ...initialFilters,
    }));
    setDirectoryDraft(initialFilters);
    setDirectoryResultsVisible(false);
  }, []);

  const handleAlumniQuickView = useCallback(
    async (profile) => {
      if (!profile?.id) {
        return;
      }

      setAlumniDetailModal({
        open: true,
        loading: true,
        error: '',
        student: null,
        documents: [],
        notifications: [],
        summary: profile,
      });

      try {
        const response = await api.get(`/api/v1/admin/students/${profile.id}`);
        setAlumniDetailModal({
          open: true,
          loading: false,
          error: '',
          student: response.data?.student || null,
          documents: Array.isArray(response.data?.documents_status) ? response.data.documents_status : [],
          notifications: Array.isArray(response.data?.notifications) ? response.data.notifications : [],
          summary: profile,
        });
      } catch (err) {
        console.error('Failed to load alumni profile', err);
        setAlumniDetailModal((prev) => ({
          ...prev,
          loading: false,
          error: err.response?.data?.message || 'Unable to load alumni profile.',
        }));
        handleAuthError(err);
      }
    },
    [handleAuthError]
  );

  const closeAlumniDetailModal = useCallback(() => {
    setAlumniDetailModal({
      open: false,
      loading: false,
      error: '',
      student: null,
      documents: [],
      notifications: [],
      summary: null,
    });
  }, []);

  const paginatedActivityLogs = useMemo(() => {
    const start = (activityPage - 1) * ACTIVITY_LOGS_PAGE_SIZE;
    return activityLogs.slice(start, start + ACTIVITY_LOGS_PAGE_SIZE);
  }, [activityLogs, activityPage]);

  const totalActivityPages = useMemo(
    () => Math.max(1, Math.ceil((activityLogs.length || 0) / ACTIVITY_LOGS_PAGE_SIZE)),
    [activityLogs.length]
  );

  const statsCards = [
    { label: 'Total Alumni', value: Number(stats.total_students || 0), icon: UsersIcon, color: 'from-blue-500 to-cyan-500' },
    { label: 'Approved Alumni', value: Number(stats.approved_students || 0), icon: CheckCircleIcon, color: 'from-emerald-500 to-green-500' },
    { label: 'Programs', value: Number(stats.programs_count || 0), icon: AcademicCapIcon, color: 'from-purple-500 to-indigo-500' },
    { label: 'Colleges', value: Number(stats.colleges_count || 0), icon: ChartBarIcon, color: 'from-orange-500 to-red-500' },
    { label: 'Pending Registrations', value: Number(stats.pending_applicants || 0), icon: ClockIcon, color: 'from-amber-500 to-yellow-500' },
    { label: 'Events / News', value: Number(stats.events_count || announcements.length || 0), icon: BellIcon, color: 'from-pink-500 to-rose-500' },
  ];

  const knownSections = NAV_ITEMS.map((item) => item.id);

  return (
    <div
      className={`${darkMode ? 'dark' : ''} min-h-screen flex bg-gradient-to-br from-minsu-surface to-gray-100 dark:from-gray-900 dark:to-gray-950`}
      style={{
        '--minsu-primary': MinsuColors.primary,
        '--minsu-secondary': MinsuColors.secondary,
        '--minsu-accent': MinsuColors.accent,
        '--minsu-gold': MinsuColors.gold,
        '--minsu-light': MinsuColors.light,
      }}
    >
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
              initial={{ x: -320 }}
              animate={{ x: 0 }}
              exit={{ x: -320 }}
              className="fixed inset-y-0 left-0 w-80 bg-white shadow-2xl z-50 lg:hidden"
            >
              <SidebarContent
                activeSection={activeSection}
                onNavigate={handleNavigate}
                navItems={NAV_ITEMS}
                setShowAnnouncementModal={setShowAnnouncementModal}
                handleLogout={handleLogout}
                logoutLoading={logoutLoading}
                onClose={() => setSidebarOpen(false)}
              />
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <div className="flex flex-1 w-full">
        <aside className="hidden lg:flex lg:w-80 lg:flex-col bg-white/95 backdrop-blur border-r border-gray-200 shadow-2xl">
          <SidebarContent
                activeSection={activeSection}
                onNavigate={handleNavigate}
                navItems={NAV_ITEMS}
                setShowAnnouncementModal={setShowAnnouncementModal}
                handleLogout={handleLogout}
                logoutLoading={logoutLoading}
          />
        </aside>

        <main className="flex-1 min-h-screen overflow-y-auto px-4 py-6 sm:px-6 lg:px-10 space-y-6">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div>
              <p className="text-sm font-medium text-gray-500">Administrative Control Center</p>
              <h1 className="text-2xl font-black text-gray-900">MinSU Admin Dashboard</h1>
            </div>
            <button
              onClick={() => setSidebarOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white shadow border border-gray-200 text-sm font-semibold text-gray-700 lg:hidden"
            >
              <Bars3Icon className="h-5 w-5" />
              Menu
            </button>
          </div>

          {loadErrors.length > 0 && (
            <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 shadow">
              <p className="font-semibold mb-2">Some data failed to load.</p>
              <ul className="space-y-1">
                {loadErrors.map((entry) => (
                  <li key={entry.name} className="flex items-start gap-2">
                    <span className="font-semibold">{entry.name}:</span>
                    <span className="flex-1">{entry.message}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {error && loadErrors.length === 0 && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 shadow">{error}</div>
          )}

          <div className="space-y-6">
            {activeSection === 'overview' && (
              <>
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {statsCards.map((card, index) => (
                    <motion.div
                      key={card.label}
                      initial={{ opacity: 0, y: 16 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.05 }}
                      className={`p-5 rounded-2xl text-white shadow-xl bg-gradient-to-br ${card.color}`}
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm text-white/80">{card.label}</p>
                          <p className="text-3xl font-black mt-2">{Number(card.value || 0).toLocaleString()}</p>
                        </div>
                        <card.icon className="h-10 w-10 text-white/80" />
                      </div>
                    </motion.div>
                  ))}
                </div>

                <OverviewPanel
                  pendingCount={pendingUsers.length}
                  announcements={announcements}
                  onNavigate={handleNavigate}
                  setShowAnnouncementModal={setShowAnnouncementModal}
                  activityLogs={paginatedActivityLogs}
                  activityLoading={activityLoading}
                  activityPage={activityPage}
                  activityPages={totalActivityPages}
                  onActivityPageChange={setActivityPage}
                  totalActivityLogs={activityLogs.length}
                />
              </>
            )}

            {activeSection === 'filters' && (
              <div className="space-y-6">
                <FiltersPanel
                  draftFilters={filterDraft}
                  setDraftFilters={setFilterDraft}
                  onApply={applyCohortFilters}
                  onClear={clearCohortFilters}
                  options={filterOptions}
                  loadingOptions={filterOptionsLoading}
                  applying={cohortApplying}
                />
                <FilterResultsPanel
                  results={cohortResults}
                  loading={cohortApplying}
                  visible={cohortResultsVisible}
                  error={cohortResultsError}
                />
              </div>
            )}

            {activeSection === 'pending' && (
              <PendingPanel
                pendingUsers={pendingUsers}
                loading={pendingLoading}
                approve={approve}
                reject={reject}
                onViewDetails={handlePendingDetails}
              />
            )}

            {activeSection === 'directory' && (
              <DirectoryPanel
                filters={filters}
                draftFilters={directoryDraft}
                onPendingShortcut={() => handleNavigate('pending')}
                setShowAnnouncementModal={setShowAnnouncementModal}
                displayedAlumni={displayedAlumni}
                deleteStudent={deleteStudent}
                groupedDirectory={groupedDirectory}
                selectedBatch={selectedBatch}
                selectedProgram={selectedProgram}
                selectedSection={selectedSection}
                equalsValue={equalsValue}
                onDraftBatchSelect={handleDraftBatchSelect}
                onDraftProgramSelect={handleDraftProgramSelect}
                onDraftSectionSelect={handleDraftSectionSelect}
                onDraftCollegeSelect={handleDraftCollegeSelect}
                onDraftEmploymentSelect={handleDraftEmploymentSelect}
                onDraftNameChange={handleDraftNameChange}
                onApplyFilters={applyDirectoryFilters}
                onResetFilters={resetDirectoryFilters}
                resultsVisible={directoryResultsVisible && (hasSearchQuery || hasDropdownDraftSelection)}
                hasDropdownSelection={directoryHasAnySelection}
                hasDropdownDraftSelection={hasDropdownDraftSelection}
                hasSearchQuery={hasSearchQuery}
                availableColleges={availableColleges}
                onQuickView={handleAlumniQuickView}
                detailModalState={alumniDetailModal}
              />
            )}

            {activeSection === 'announcements' && (
              <AnnouncementsPanel
                announcements={announcements}
                deleteAnnouncement={deleteAnnouncement}
                setShowAnnouncementModal={setShowAnnouncementModal}
                onAnnouncementSelect={handleAnnouncementSelect}
              />
            )}

            {!knownSections.includes(activeSection) && (
              <div className="rounded-2xl border border-gray-200 bg-white p-6 text-gray-600">
                Select a section from the sidebar to continue.
              </div>
            )}
          </div>
        </main>
      </div>

      <AnnouncementDetailModal
        show={showAnnouncementDetailModal}
        announcement={selectedAnnouncement}
        onClose={closeAnnouncementDetailModal}
        formState={announcementDetailForm}
        setFormState={setAnnouncementDetailForm}
        status={announcementDetailStatus}
        onUpdate={handleAnnouncementUpdate}
        updating={announcementDetailSaving}
        onDelete={handleAnnouncementDelete}
        deleting={announcementDetailDeleting}
      />

      <AnnouncementModal
        showAnnouncementModal={showAnnouncementModal}
        setShowAnnouncementModal={setShowAnnouncementModal}
        announcementForm={announcementForm}
        setAnnouncementForm={setAnnouncementForm}
        announcementStatus={announcementStatus}
        handleSendMessage={handleSendMessage}
        alumni={approvedAlumni}
        recipientHierarchy={groupedDirectory}
      />
      <PendingDetailModal show={showPendingDetailModal} onClose={handlePendingModalClose} pendingUser={selectedPendingUser} />
      <AlumniDetailModal state={alumniDetailModal} onClose={closeAlumniDetailModal} />
    </div>
  );
}

function OverviewPanel({
  pendingCount,
  announcements,
  onNavigate,
  setShowAnnouncementModal,
  activityLogs = [],
  activityLoading,
  totalActivityLogs = 0,
  activityPage = 1,
  activityPages = 1,
  onActivityPageChange,
}) {
  const latestAnnouncement = announcements[0];
  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="grid gap-6 lg:grid-cols-2">
      <div className="p-6 rounded-2xl border border-gray-200 bg-white shadow-lg space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-gray-500">Pending approvals</p>
            <p className="text-4xl font-black text-gray-900">{pendingCount}</p>
          </div>
          <button
            onClick={() => onNavigate('pending')}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-[var(--minsu-primary)] to-[var(--minsu-secondary)] text-white font-semibold shadow hover:shadow-lg transition"
          >
            Review
          </button>
        </div>
        <p className="text-sm text-gray-500">Process alumni requests to keep the directory updated.</p>
        <div className="flex items-center justify-between border-t border-gray-100 pt-4">
          <div>
            <p className="text-sm text-gray-500">Publish announcement</p>
            <p className="text-lg font-semibold text-gray-900">Reach everyone instantly</p>
          </div>
          <button
            onClick={() => setShowAnnouncementModal(true)}
            className="px-4 py-2 rounded-xl bg-white border border-gray-200 text-[var(--minsu-primary)] font-semibold shadow-sm hover:border-[var(--minsu-primary)]"
          >
            Compose
          </button>
        </div>
      </div>

      <div className="p-6 rounded-2xl border border-gray-200 bg-white shadow-lg space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-gray-500">Announcements</p>
            <p className="text-3xl font-black text-gray-900">{announcements.length}</p>
          </div>
          <button onClick={() => onNavigate('announcements')} className="px-4 py-2 rounded-xl bg-gray-100 text-gray-700 font-semibold hover:bg-gray-200">
            Manage
          </button>
        </div>
        {latestAnnouncement ? (
          <div className="space-y-2">
            <p className="text-xs uppercase tracking-wide text-gray-500">Latest</p>
            <h3 className="text-lg font-bold text-gray-900">{latestAnnouncement.title}</h3>
            <p className="text-sm text-gray-600 line-clamp-3">{latestAnnouncement.content}</p>
            <p className="text-xs text-gray-400">
              Posted {new Date(latestAnnouncement.created_at).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })}
            </p>
          </div>
        ) : (
          <p className="text-sm text-gray-500">No announcements yet. Publish one to get started.</p>
        )}
      </div>
      <ActivityLogsPanel
        logs={activityLogs}
        loading={activityLoading}
        totalCount={totalActivityLogs}
        page={activityPage}
        pageCount={activityPages}
        onPageChange={onActivityPageChange}
      />
    </motion.div>
  );
}

function ActivityLogsPanel({ logs = [], loading, totalCount = 0, page = 1, pageCount = 1, onPageChange }) {
  const hasLogs = logs.length > 0;
  const disablePrev = page <= 1;
  const disableNext = page >= pageCount;

  const goToPage = (nextPage) => {
    if (!onPageChange) return;
    const bounded = Math.min(Math.max(nextPage, 1), Math.max(pageCount, 1));
    onPageChange(bounded);
  };

  return (
    <div className="p-6 rounded-2xl border border-gray-200 bg-white shadow-lg space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-gray-500">Overall Activity Logs</p>
          <p className="text-3xl font-black text-gray-900">{totalCount}</p>
        </div>
        <div className="text-sm text-gray-500 flex items-center gap-1">
          {loading ? 'Updating…' : 'Live feed'}
          <span className={`w-2 h-2 rounded-full ${loading ? 'bg-amber-400 animate-pulse' : 'bg-emerald-500'}`} />
        </div>
      </div>
      {loading && !hasLogs ? (
        <div className="text-center py-12 text-gray-500">Loading latest activities…</div>
      ) : !hasLogs ? (
        <div className="text-center py-12 text-gray-500">No recent updates from alumni.</div>
      ) : (
        <div className="space-y-3">
          {logs.map((log) => {
            const { actorName, detail } = formatActivityLogEntry(log);
            const avatarUrl = getActivityAvatar(log);
            const initials = getInitials(actorName);

            return (
              <div
                key={log.id || `${log.alumni_id}-${log.updated_at}`}
                className="flex items-start gap-3 p-4 rounded-xl border border-gray-100 bg-gray-50"
              >
                <div className="w-10 h-10 rounded-full overflow-hidden bg-gradient-to-br from-[var(--minsu-primary)] to-[var(--minsu-accent)] text-white flex items-center justify-center font-bold">
                  {avatarUrl ? (
                    <img src={avatarUrl} alt={actorName} className="w-full h-full object-cover" />
                  ) : (
                    <span>{initials}</span>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-gray-600 leading-snug">
                    <span className="font-semibold text-gray-900">{actorName}</span>{' '}
                    {detail}
                  </p>
                  <p className="text-xs text-gray-500 mt-2">
                    {log.updated_at ? new Date(log.updated_at).toLocaleString() : '—'}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}
      <div className="flex items-center justify-between pt-4 border-t border-gray-100">
        <p className="text-xs text-gray-500">Page {Math.min(page, pageCount || 1)} of {pageCount || 1}</p>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => goToPage(page - 1)}
            disabled={disablePrev}
            className="px-3 py-2 rounded-lg border border-gray-200 text-sm font-semibold text-gray-600 hover:border-[var(--minsu-primary)] hover:text-[var(--minsu-primary)] transition disabled:opacity-40 disabled:hover:border-gray-200 disabled:hover:text-gray-600"
          >
            Previous
          </button>
          <button
            type="button"
            onClick={() => goToPage(page + 1)}
            disabled={disableNext}
            className="px-3 py-2 rounded-lg border border-gray-200 text-sm font-semibold text-gray-600 hover:border-[var(--minsu-primary)] hover:text-[var(--minsu-primary)] transition disabled:opacity-40 disabled:hover:border-gray-200 disabled:hover:text-gray-600"
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
}

function formatActivityLogEntry(log = {}) {
  const actorName = resolveActivityActorName(log);
  const pronoun = resolvePossessivePronoun(log);
  const description = (log.description || '').trim();
  const descriptionDetail = extractDescriptionDetail(description, actorName, pronoun);

  if (descriptionDetail) {
    return { actorName, detail: descriptionDetail };
  }

  const fieldLabel = resolveActivityFieldLabel(log);
  const verb = resolveActivityVerb(description);
  let detail;

  if (verb === 'added') {
    const value = log.new_value || log.value;
    detail = `added ${value ? `"${value}" to ${fieldLabel}` : fieldLabel}`;
  } else if (verb === 'removed') {
    const value = log.old_value || log.previous_value;
    detail = `removed ${value ? `"${value}" from ${fieldLabel}` : fieldLabel}`;
  } else if (verb === 'uploaded') {
    detail = `uploaded new ${fieldLabel}`;
  } else {
    detail = `updated ${pronoun} ${fieldLabel}${buildValueChangeDetail(log)}`;
  }

  return { actorName, detail: detail.trim() };
}

function resolveActivityActorName(log = {}) {
  const name = (log.alumni_name || log.name || 'Unknown alumni').trim();
  return name || 'Unknown alumni';
}

function resolvePossessivePronoun(log = {}) {
  const gender = (log.alumni_gender || log.gender || log.sex || log.user_gender || '').toString().toLowerCase();
  if (gender.startsWith('m')) return 'his';
  if (gender.startsWith('f')) return 'her';
  return 'their';
}

function resolveActivityFieldLabel(log = {}) {
  const source = log.field_label || log.field || log.changed_field || 'profile information';
  const cleaned = source.replace(/_/g, ' ').trim();
  return cleaned
    ? cleaned.replace(/\b\w/g, (char) => char.toUpperCase())
    : 'Profile Information';
}

function resolveActivityVerb(description = '') {
  const text = description.toLowerCase();
  if (text.includes('removed') || text.includes('deleted')) return 'removed';
  if (text.includes('added')) return 'added';
  if (text.includes('upload')) return 'uploaded';
  return 'updated';
}

function extractDescriptionDetail(description = '', actorName = '', pronoun = 'their') {
  if (!description) return '';
  let detail = description;
  if (actorName) {
    const pattern = new RegExp(`^${escapeRegExp(actorName)}\\s+`, 'i');
    detail = detail.replace(pattern, '').trim();
  }
  if (!detail) return '';
  if (/^updated\b/i.test(detail)) {
    detail = detail.replace(/^updated\b/i, `updated ${pronoun}`);
  } else {
    detail = detail.replace(/\b(his|her|their)\b/i, pronoun);
  }
  return detail;
}

function buildValueChangeDetail(log = {}) {
  const oldValue = log.old_value ?? log.previous_value;
  const newValue = log.new_value ?? log.value;
  if (oldValue && newValue && oldValue !== newValue) {
    return ` from "${oldValue}" to "${newValue}"`;
  }
  if (!oldValue && newValue) {
    return ` to "${newValue}"`;
  }
  if (oldValue && !newValue) {
    return ` (previously "${oldValue}")`;
  }
  return '';
}

function escapeRegExp(value = '') {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function getActivityAvatar(log = {}) {
  const candidates = [
    log.profile_photo_url,
    log.photo_url,
    log.avatar_url,
    log.avatar,
    log.profile_photo_path,
    log.profile_photo,
    log.profile_image,
  ];

  for (const candidate of candidates) {
    const resolved = resolveAssetUrl(candidate);
    if (resolved) {
      return resolved;
    }
  }

  return null;
}

function getInitials(name = '') {
  const parts = name.split(' ').filter(Boolean);
  if (!parts.length) return '?';
  return parts
    .slice(0, 2)
    .map((segment) => segment.charAt(0).toUpperCase())
    .join('');
}

function FiltersPanel({
  draftFilters,
  setDraftFilters,
  onApply,
  onClear,
  options = {},
  loadingOptions = false,
  applying = false,
}) {
  const programs = Array.isArray(options.programs) ? options.programs : [];
  const colleges = Array.isArray(options.colleges) ? options.colleges : [];
  const sections = Array.isArray(options.sections) ? options.sections : [];
  const batchYears = Array.isArray(options.batch_years) ? options.batch_years : [];

  const normalizeText = (value) => (value ?? '').toString().trim().toLowerCase();
  const normalizeYear = (value) => (value ?? '').toString().trim();
  const normalizedBatchYear = normalizeYear(draftFilters.batch_year);

  const availablePrograms = useMemo(() => {
    if (!normalizedBatchYear) {
      return programs;
    }

    const allowedProgramKeys = new Set(
      sections
        .filter((section) => normalizeYear(section.batch_year) === normalizedBatchYear)
        .map((section) => normalizeText(section.program_name))
        .filter(Boolean)
    );

    if (!allowedProgramKeys.size) {
      return programs;
    }

    return programs.filter((program) => allowedProgramKeys.has(normalizeText(program.name)));
  }, [programs, sections, normalizedBatchYear]);

  const availableColleges = useMemo(() => {
    if (!normalizedBatchYear) {
      return colleges;
    }

    const allowedCollegeIds = new Set(
      availablePrograms
        .map((program) => program.college_id)
        .filter((id) => id !== null && id !== undefined)
        .map((id) => id.toString())
    );

    if (!allowedCollegeIds.size) {
      return colleges;
    }

    return colleges.filter((college) => allowedCollegeIds.has((college.id ?? '').toString()));
  }, [colleges, availablePrograms, normalizedBatchYear]);

  const availableSections = useMemo(() => {
    return sections.filter((section) => {
      const matchesBatch = normalizedBatchYear ? normalizeYear(section.batch_year) === normalizedBatchYear : true;
      const matchesProgram = draftFilters.program
        ? normalizeText(section.program_name) === normalizeText(draftFilters.program)
        : true;
      return matchesBatch && matchesProgram;
    });
  }, [sections, draftFilters.program, normalizedBatchYear]);

  const handleChange = (key, value, extra = {}) => {
    setDraftFilters((prev) => ({
      ...prev,
      [key]: value,
      ...extra,
    }));
  };

  const handleBatchChange = (value) => {
    setDraftFilters((prev) => ({
      ...prev,
      batch_year: value,
      program: '',
      college: '',
      section: '',
    }));
  };

  const hasActiveDraft = Boolean(
    (draftFilters.batch_year || '').trim() ||
      (draftFilters.program || '').trim() ||
      (draftFilters.college || '').trim() ||
      (draftFilters.section || '').trim() ||
      (draftFilters.employment_status || '').trim()
  );

  const dependentFieldsDisabled = !normalizedBatchYear;
  const hasBatchOptions = batchYears.length > 0;
  const renderedBatchYears = batchYears.map((year) => year?.toString() ?? '').filter(Boolean);
  const includeCustomBatchOption =
    normalizedBatchYear && !renderedBatchYears.includes(normalizedBatchYear);

  return (
    <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} className="bg-white rounded-2xl shadow-xl border border-gray-200 overflow-hidden">
      <div className="p-6 border-b border-gray-200 bg-gradient-to-r from-[var(--minsu-primary)] to-[var(--minsu-secondary)]">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-white/20 backdrop-blur-sm">
              <FunnelIcon className="h-5 w-5 text-white" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white">Cohort Filters</h2>
              <p className="text-sm text-white/90">Filter alumni by batch, program, college, and section</p>
              {loadingOptions && <p className="text-xs text-white/80 mt-1">Loading dropdown options…</p>}
            </div>
          </div>
          <div className="flex items-center gap-2">
            {hasActiveDraft && (
              <button
                type="button"
                onClick={onClear}
                className="px-4 py-2 rounded-lg border border-white/40 text-white text-sm font-semibold hover:bg-white/10 transition"
                disabled={applying}
              >
                Clear
              </button>
            )}
            <button
              onClick={onApply}
              disabled={applying}
              className={`px-4 py-2 rounded-lg text-sm font-semibold shadow transition-all hover:scale-105 ${
                applying ? 'bg-white/60 text-[var(--minsu-primary)] cursor-not-allowed' : 'bg-white text-[var(--minsu-primary)]'
              }`}
            >
              {applying ? 'Applying…' : 'Apply Filters'}
            </button>
          </div>
        </div>
      </div>
      <div className="p-6 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {hasBatchOptions ? (
            <select
              value={normalizedBatchYear}
              onChange={(e) => handleBatchChange(e.target.value)}
              className="px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[var(--minsu-primary)] focus:border-[var(--minsu-primary)] transition-all bg-gray-50 focus:bg-white"
            >
              <option value="">Batch Year</option>
              {renderedBatchYears.map((year) => (
                <option key={year} value={year}>
                  {year}
                </option>
              ))}
              {includeCustomBatchOption && (
                <option value={normalizedBatchYear}>{normalizedBatchYear}</option>
              )}
            </select>
          ) : (
            <input
              value={draftFilters.batch_year}
              onChange={(e) => handleBatchChange(e.target.value)}
              type="text"
              inputMode="numeric"
              placeholder="Batch Year"
              className="px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[var(--minsu-primary)] focus:border-[var(--minsu-primary)] transition-all bg-gray-50 focus:bg-white"
            />
          )}
          <select
            value={draftFilters.program}
            onChange={(e) => handleChange('program', e.target.value, { section: '' })}
            className="px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[var(--minsu-primary)] focus:border-[var(--minsu-primary)] transition-all bg-gray-50 focus:bg-white"
            disabled={dependentFieldsDisabled || (loadingOptions && availablePrograms.length === 0)}
          >
            <option value="">Program</option>
            {availablePrograms.map((program) => (
              <option key={program.id || program.name} value={program.name}>
                {program.name}
              </option>
            ))}
          </select>
          <select
            value={draftFilters.college}
            onChange={(e) => handleChange('college', e.target.value)}
            className="px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[var(--minsu-primary)] focus:border-[var(--minsu-primary)] transition-all bg-gray-50 focus:bg-white"
            disabled={dependentFieldsDisabled || (loadingOptions && availableColleges.length === 0)}
          >
            <option value="">College</option>
            {availableColleges.map((college) => (
              <option key={college.id || college.name} value={college.name}>
                {college.name}
              </option>
            ))}
          </select>
          <select
            value={draftFilters.section}
            onChange={(e) => handleChange('section', e.target.value)}
            className="px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[var(--minsu-primary)] focus:border-[var(--minsu-primary)] transition-all bg-gray-50 focus:bg-white"
            disabled={dependentFieldsDisabled || (loadingOptions && availableSections.length === 0)}
          >
            <option value="">Section</option>
            {availableSections.map((section) => (
              <option key={section.id || section.name} value={section.name}>
                {section.name}
                {section.batch_year ? ` • ${section.batch_year}` : ''}
              </option>
            ))}
          </select>
        </div>
        {!loadingOptions && programs.length === 0 && colleges.length === 0 && sections.length === 0 && (
          <p className="text-sm text-gray-500">No dropdown data yet. Add colleges, programs, and sections in the backend to enable these filters.</p>
        )}
      </div>
    </motion.div>
  );
}

function FilterResultsPanel({ results = [], loading = false, visible = false, error = '' }) {
  const totalApproved = Array.isArray(results)
    ? results.reduce((sum, entry) => sum + (entry.count || 0), 0)
    : 0;

  const cohortSummaryLabel = `${results.length} cohort${results.length === 1 ? '' : 's'} • ${totalApproved} approved alumni`;

  let bodyContent;
  if (!visible) {
    bodyContent = <div className="py-12 text-center text-gray-500">Apply filters to view cohort breakdown.</div>;
  } else if (loading) {
    bodyContent = <div className="py-12 text-center text-gray-500">Applying filters…</div>;
  } else if (error) {
    bodyContent = <div className="py-12 text-center text-red-600">{error}</div>;
  } else if (!results.length) {
    bodyContent = <div className="py-12 text-center text-gray-500">No cohorts match the selected filters.</div>;
  } else {
    bodyContent = results.map((cohort) => (
      <div
        key={cohort.key || `${cohort.batch_year}-${cohort.program}-${cohort.section}-${cohort.college}`}
        className="flex flex-col md:flex-row md:items-center gap-4 border border-gray-100 rounded-2xl p-4 hover:bg-gray-50 transition"
      >
        <div className="flex-1">
          <p className="font-semibold text-gray-900">{cohort.program}</p>
          <p className="text-sm text-gray-500">{cohort.college}</p>
        </div>
        <div className="flex flex-wrap gap-2 text-xs text-gray-600">
          <span className="inline-flex items-center gap-1 rounded-full bg-gray-100 px-3 py-1 font-semibold text-gray-700">
            Batch {cohort.batch_year}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-gray-100 px-3 py-1 font-semibold text-gray-700">
            Section {cohort.section}
          </span>
        </div>
        <div className="text-right">
          <p className="text-2xl font-black text-[var(--minsu-primary)]">{cohort.count}</p>
          <p className="text-xs text-gray-500">Approved alumni</p>
        </div>
      </div>
    ));
  }

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="bg-white rounded-2xl shadow-xl border border-gray-200 overflow-hidden">
      <div className="p-6 border-b border-gray-100">
        <p className="text-xs uppercase font-semibold text-gray-500 tracking-wide">Filtered Results</p>
        <h3 className="text-lg font-bold text-gray-900">Cohort Breakdown</h3>
        {!visible && <p className="text-sm text-gray-500">Apply filters to view cohort breakdown.</p>}
        {visible && loading && <p className="text-sm text-gray-500">Applying filters…</p>}
        {visible && !loading && !error && (
          <p className="text-sm text-gray-500">{cohortSummaryLabel}</p>
        )}
        {visible && error && <p className="text-sm text-red-600">{error}</p>}
      </div>
      <div className="p-6 space-y-4">{bodyContent}</div>
    </motion.div>
  );
}

function PendingPanel({ pendingUsers, loading, approve, reject, onViewDetails }) {
  return (
    <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="bg-white rounded-2xl shadow-xl border border-gray-200 overflow-hidden">
      <div className="p-6 border-b border-gray-200 bg-gradient-to-r from-[var(--minsu-primary)] to-[var(--minsu-secondary)]">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-white/20 backdrop-blur-sm">
              <ClockIcon className="h-5 w-5 text-white" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white">Pending Approvals</h2>
              <p className="text-sm text-white/90">Review new alumni registrations</p>
            </div>
          </div>
          <div className="text-2xl font-black text-white bg-white/20 px-4 py-2 rounded-xl backdrop-blur-sm">{pendingUsers.length}</div>
        </div>
      </div>
      <div className="p-6 max-h-96 overflow-y-auto space-y-4">
        {loading && pendingUsers.length === 0 ? (
          <div className="text-center py-12 text-gray-500">Fetching latest registrations...</div>
        ) : pendingUsers.length === 0 ? (
          <div className="text-center py-12">
            <CheckCircleIcon className="h-16 w-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-600 mb-2">All caught up!</h3>
            <p className="text-gray-500">No pending registrations to review.</p>
          </div>
        ) : (
          pendingUsers.map((user, index) => {
            const displayName = user?.name || user?.full_name || 'Unknown User';
            const displayEmail = user?.email || user?.email_address || 'No email provided';
            const displayInitial = displayName.trim().charAt(0).toUpperCase() || 'U';
            const profileUrl = resolveAssetUrl(
              user?.profile_photo_url ||
                user?.profile_picture_url ||
                user?.profile_picture_path ||
                user?.profile_photo_path
            );
            const college = user?.college || user?.department || 'Department not provided';
            const employmentStatus = (() => {
              const raw = (user?.employment_status || 'unknown').replace(/_/g, ' ');
              return raw.replace(/\b\w/g, (char) => char.toUpperCase());
            })();
            const employmentDetails = (() => {
              if ((user?.employment_status || '').toLowerCase() === 'employed') {
                const role = user?.position || 'Position not set';
                const company = user?.company || 'Company not set';
                return `${role} • ${company}`;
              }
              return user?.employment_reason || 'No reason provided';
            })();

            return (
            <motion.div
              key={user.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
              className="p-4 bg-gray-50 rounded-xl border border-gray-200 hover:shadow-md transition-shadow group"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-full bg-gradient-to-br from-[var(--minsu-primary)] to-[var(--minsu-accent)] text-white flex items-center justify-center font-bold text-lg shadow-lg overflow-hidden">
                    {profileUrl ? (
                      <img src={profileUrl} alt={displayName} className="w-full h-full object-cover" loading="lazy" />
                    ) : (
                      displayInitial
                    )}
                  </div>
                  <div>
                    <h4 className="font-bold text-gray-900 group-hover:text-[var(--minsu-primary)] transition-colors">{displayName}</h4>
                    <p className="text-sm text-gray-600">{displayEmail}</p>
                    <p className="text-xs text-gray-500 mt-1">Applied {user.created_at ? new Date(user.created_at).toLocaleDateString() : '—'}</p>
                    <p className="text-xs text-gray-500">{college}</p>
                    <p className="text-xs text-gray-500 mt-1 font-semibold">{employmentStatus}</p>
                    <p className="text-xs text-gray-600 truncate max-w-xs">{employmentDetails}</p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => onViewDetails?.(user)}
                    className="px-4 py-2 rounded-lg border border-gray-300 text-gray-700 font-semibold hover:border-[var(--minsu-primary)] hover:text-[var(--minsu-primary)] transition-all hover:scale-105 active:scale-95"
                  >
                    View
                  </button>
                  <button onClick={() => approve(user.id)} className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold shadow transition-all hover:scale-105 active:scale-95">
                    Approve
                  </button>
                  <button onClick={() => reject(user.id)} className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white font-semibold shadow transition-all hover:scale-105 active:scale-95">
                    Reject
                  </button>
                </div>
              </div>
            </motion.div>
            );
          })
        )}
      </div>
    </motion.div>
  );
}

function PendingDetailModal({ show, onClose, pendingUser }) {
  const name = (pendingUser?.name || pendingUser?.full_name || 'Pending Alumni').trim();
  const program = pendingUser?.program || pendingUser?.program_course || 'Not provided';
  const batchYear = pendingUser?.batch_year || pendingUser?.batch || 'Not provided';
  const contact = pendingUser?.contact || pendingUser?.phone || pendingUser?.email || 'Not provided';
  const email = pendingUser?.email || pendingUser?.email_address || 'Not provided';
  const college = pendingUser?.college || pendingUser?.department || 'Not provided';
  const profileUrl = resolveAssetUrl(
    pendingUser?.profile_picture_url ||
      pendingUser?.profile_photo_url ||
      pendingUser?.avatar ||
      pendingUser?.profile_photo_path
  );
  const diplomaUrl = resolveAssetUrl(
    pendingUser?.diploma_url || pendingUser?.diploma_image_url || pendingUser?.diploma_image_path
  );
  const submitted = pendingUser?.submitted_at || pendingUser?.created_at;
  const initials = getInitials(name);
  const employmentStatus = (() => {
    const raw = (pendingUser?.employment_status || 'Not provided').replace(/_/g, ' ');
    return raw.replace(/\b\w/g, (char) => char.toUpperCase());
  })();
  const isEmployed = (pendingUser?.employment_status || '').toLowerCase() === 'employed';
  const employmentReason = pendingUser?.employment_reason;
  const employmentCompany = pendingUser?.company;
  const employmentPosition = pendingUser?.position;

  return (
    <AnimatePresence>
      {show && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl border border-gray-200 overflow-hidden"
          >
            <div className="p-6 border-b border-gray-100 bg-gradient-to-r from-[var(--minsu-primary)] to-[var(--minsu-secondary)] flex items-center justify-between">
              <div>
                <p className="text-sm text-white/80">Pending Registration</p>
                <h2 className="text-2xl font-black text-white">{name}</h2>
              </div>
              <button type="button" onClick={onClose} className="p-2 rounded-lg hover:bg-white/20 transition-colors" aria-label="Close">
                <XCircleIcon className="h-7 w-7 text-white" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              <div className="flex flex-col md:flex-row gap-6">
                <div className="flex items-center gap-4 flex-1">
                  <div className="w-28 h-28 min-w-28 min-h-28 aspect-square rounded-full overflow-hidden bg-gradient-to-br from-[var(--minsu-primary)] to-[var(--minsu-accent)] text-white flex items-center justify-center font-bold text-3xl shadow-lg">
                    {profileUrl ? <img src={profileUrl} alt={name} className="w-full h-full object-cover" /> : <span>{initials}</span>}
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm text-gray-500">Program</p>
                    <h3 className="text-lg font-semibold text-gray-900">{program}</h3>
                    <p className="text-sm text-gray-500">Batch Year</p>
                    <h4 className="text-base font-semibold text-gray-900">{batchYear}</h4>
                    <p className="text-sm text-gray-500">Department / College</p>
                    <h4 className="text-base font-semibold text-gray-900">{college}</h4>
                  </div>
                </div>
                <div className="flex-1 grid gap-3 text-sm">
                  <div>
                    <p className="text-xs uppercase tracking-wide text-gray-500">Email</p>
                    <p className="font-semibold text-gray-900 break-words">{email}</p>
                  </div>
                  <div>
                    <p className="text-xs uppercase tracking-wide text-gray-500">Contact Number</p>
                    <p className="font-semibold text-gray-900">{contact}</p>
                  </div>
                  <div>
                    <p className="text-xs uppercase tracking-wide text-gray-500">Applied On</p>
                    <p className="font-semibold text-gray-900">{submitted ? new Date(submitted).toLocaleString() : '—'}</p>
                  </div>
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="bg-gray-50 rounded-2xl p-4 border border-dashed border-gray-200">
                  <p className="text-xs uppercase tracking-wide text-gray-500">Employment Status</p>
                  <p className="text-lg font-semibold text-gray-900">{employmentStatus}</p>
                  {isEmployed && (
                    <div className="mt-3 space-y-1 text-sm text-gray-600">
                      <p><span className="font-semibold text-gray-800">Position:</span> {employmentPosition || 'Not provided'}</p>
                      <p><span className="font-semibold text-gray-800">Company:</span> {employmentCompany || 'Not provided'}</p>
                    </div>
                  )}
                </div>
                <div className="bg-gray-50 rounded-2xl p-4 border border-dashed border-gray-200">
                  <p className="text-xs uppercase tracking-wide text-gray-500">Employment Reason / Notes</p>
                  <p className="text-sm text-gray-700 mt-1">{employmentReason || (isEmployed ? 'N/A for employed registrants' : 'No reason provided')}</p>
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-sm font-semibold text-gray-700">Diploma / Credential</p>
                <div className="rounded-2xl border border-dashed border-gray-200 p-4 flex items-center justify-center bg-gray-50 min-h-[220px]">
                  {diplomaUrl ? (
                    <img src={diplomaUrl} alt="Diploma" className="max-h-72 rounded-xl object-contain" />
                  ) : (
                    <p className="text-sm text-gray-500">No diploma uploaded</p>
                  )}
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-6 py-3 rounded-xl bg-[var(--minsu-primary)] text-white font-semibold shadow hover:shadow-lg transition-all hover:scale-105 active:scale-95"
                >
                  Close
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

function DirectoryPanel({
  filters,
  draftFilters,
  onPendingShortcut,
  setShowAnnouncementModal,
  displayedAlumni,
  deleteStudent,
  groupedDirectory,
  selectedBatch,
  selectedProgram,
  selectedSection,
  equalsValue,
  onDraftBatchSelect,
  onDraftProgramSelect,
  onDraftSectionSelect,
  onDraftCollegeSelect,
  onDraftEmploymentSelect,
  onDraftNameChange,
  onApplyFilters,
  onResetFilters,
  resultsVisible,
  hasDropdownSelection,
  hasDropdownDraftSelection,
  hasSearchQuery,
  availableColleges,
  onQuickView,
  detailModalState,
}) {
  const [filtersCollapsed, setFiltersCollapsed] = useState(false);
  const [actionMenuId, setActionMenuId] = useState(null);
  const hasAnySelection = Boolean(hasDropdownSelection);
  const canApplyFilters = hasDropdownDraftSelection;

  const draftBatch = draftFilters?.batch_year || '';
  const draftProgram = draftFilters?.program || '';
  const draftSection = draftFilters?.section || '';

  const totalApproved = useMemo(() => groupedDirectory.reduce((sum, batch) => sum + (batch.total || 0), 0), [groupedDirectory]);
  const selectedBatchData = useMemo(() => groupedDirectory.find((batch) => equalsValue(batch.label, selectedBatch)), [groupedDirectory, equalsValue, selectedBatch]);
  const programList = useMemo(() => {
    if (!draftBatch) return [];
    const found = groupedDirectory.find((batch) => equalsValue(batch.label, draftBatch));
    return found?.programs || [];
  }, [draftBatch, groupedDirectory, equalsValue]);
  const selectedProgramData = useMemo(
    () => programList.find((program) => equalsValue(program.label, draftProgram)),
    [programList, equalsValue, draftProgram]
  );
  const sectionList = selectedProgramData?.sections || [];

  const breadcrumbSegments = useMemo(() => {
    const segments = ['Directory'];
    if (selectedBatch) segments.push(selectedBatch);
    if (selectedProgram) segments.push(selectedProgram);
    if (selectedSection) segments.push(selectedSection);
    return segments;
  }, [selectedBatch, selectedProgram, selectedSection]);

  const activeAlumniList = useMemo(() => {
    return [...displayedAlumni].sort((a, b) => {
      const aDate = new Date(a.updated_at || a.created_at || 0).getTime();
      const bDate = new Date(b.updated_at || b.created_at || 0).getTime();
      return bDate - aDate;
    });
  }, [displayedAlumni]);

  const resultsCount = resultsVisible ? activeAlumniList.length : 0;
  const hasActiveFilters = Boolean(filters.name || filters.employment_status || filters.college || selectedBatch || selectedProgram || selectedSection);

  const filterSummaryParts = [];
  if (selectedBatch) filterSummaryParts.push(`Batch Year ${selectedBatch}`);
  if (selectedSection) filterSummaryParts.push(selectedSection);
  if (selectedProgram) filterSummaryParts.push(selectedProgram);
  if (filters.college) filterSummaryParts.push(filters.college);
  const filterSummary = filterSummaryParts.length ? filterSummaryParts.join(' • ') : 'All Batches';

  const resultsEmptyMessage = filterSummaryParts.length
    ? 'No alumni found for the current filters.'
    : 'No alumni available yet.';

  const getAlumniAvatar = (profile = {}) => {
    const candidates = [
      profile.profile_photo_url,
      profile.profilePhotoUrl,
      profile.photo_url,
      profile.photo,
      profile.avatar_url,
      profile.avatar,
      profile.profilePicture,
      profile.profile_picture,
      profile.profile_photo_path,
      profile.profile_photo,
    ];
    for (const candidate of candidates) {
      const resolved = resolveAssetUrl(candidate);
      if (resolved) return resolved;
    }
    return null;
  };

  const getAlumniContact = (profile = {}) =>
    profile.contact ||
    profile.contact_number ||
    profile.contactNumber ||
    profile.phone ||
    profile.phone_number ||
    profile.mobile ||
    profile.mobile_number ||
    profile.contact_info ||
    profile.email ||
    '—';

  useEffect(() => {
    if (!actionMenuId) return;
    const handleClick = (event) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      if (!target.closest('[data-action-menu-root]')) {
        setActionMenuId(null);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [actionMenuId]);

  const handleResetFilters = () => {
    onResetFilters();
  };

  const quickViewLoadingId = detailModalState?.loading ? detailModalState?.summary?.id : null;

  return (
    <div className="space-y-5">
      <div className="sticky top-4 z-20">
        <div className="bg-white border border-gray-200 rounded-2xl shadow-soft p-4 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs uppercase font-semibold text-gray-500 tracking-wide">Directory Filters</p>
              <p className="text-sm text-gray-500">{filterSummary}</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setFiltersCollapsed((prev) => !prev)}
                className="lg:hidden px-3 py-2 rounded-lg border border-gray-200 text-sm font-semibold text-gray-700"
              >
                {filtersCollapsed ? 'Show Filters' : 'Hide Filters'}
              </button>
              {(hasActiveFilters || hasAnySelection) && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="px-3 py-2 rounded-lg border border-gray-200 text-sm font-semibold text-gray-700 hover:border-[var(--minsu-primary)] hover:text-[var(--minsu-primary)]"
                >
                  Clear
                </button>
              )}
              <button
                type="button"
                onClick={onApplyFilters}
                disabled={!canApplyFilters}
                className={`px-4 py-2 rounded-lg text-sm font-semibold shadow-sm transition ${
                  canApplyFilters
                    ? 'bg-[var(--minsu-primary)] text-white hover:shadow'
                    : 'bg-gray-100 text-gray-400 cursor-not-allowed'
                }`}
              >
                Apply Filters
              </button>
            </div>
          </div>

          <div className={`gap-3 md:grid-cols-4 ${filtersCollapsed ? 'hidden lg:grid' : 'grid'}`}>
            <div className="md:col-span-2 flex items-center gap-3 border border-gray-200 rounded-xl px-4 py-2 bg-gray-50">
              <MagnifyingGlassIcon className="h-5 w-5 text-gray-500" />
              <input
                type="text"
                value={draftFilters.name}
                onChange={(e) => onDraftNameChange(e.target.value)}
                placeholder="Search by name"
                className="flex-1 bg-transparent outline-none text-sm"
              />
            </div>
            <select
              value={draftBatch}
              onChange={(e) => onDraftBatchSelect(e.target.value || '')}
              className="px-4 py-2 rounded-xl border border-gray-200 bg-gray-50 focus:ring-2 focus:ring-[var(--minsu-primary)] focus:border-[var(--minsu-primary)] text-sm"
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
              onChange={(e) => onDraftProgramSelect(e.target.value || '')}
              disabled={!draftBatch}
              className="px-4 py-2 rounded-xl border border-gray-200 bg-gray-50 focus:ring-2 focus:ring-[var(--minsu-primary)] focus:border-[var(--minsu-primary)] text-sm disabled:opacity-60"
            >
              <option value="">Program</option>
              {programList.map((program) => (
                <option key={program.key || program.label} value={program.label}>
                  {program.label}
                </option>
              ))}
            </select>
            <select
              value={draftFilters.college || ''}
              onChange={(e) => onDraftCollegeSelect(e.target.value || '')}
              className="px-4 py-2 rounded-xl border border-gray-200 bg-gray-50 focus:ring-2 focus:ring-[var(--minsu-primary)] focus:border-[var(--minsu-primary)] text-sm"
            >
              <option value="">College</option>
              {availableColleges.map((college) => (
                <option key={college.key || college.label} value={college.label}>
                  {college.label} ({college.count})
                </option>
              ))}
            </select>
            <select
              value={draftSection}
              onChange={(e) => onDraftSectionSelect(e.target.value || '')}
              disabled={!draftProgram}
              className="px-4 py-2 rounded-xl border border-gray-200 bg-gray-50 focus:ring-2 focus:ring-[var(--minsu-primary)] focus:border-[var(--minsu-primary)] text-sm disabled:opacity-60"
            >
              <option value="">Section</option>
              {sectionList.map((section) => (
                <option key={section.key || section.label} value={section.label}>
                  {section.label}
                </option>
              ))}
            </select>
            <select
              value={draftFilters.employment_status}
              onChange={(e) => onDraftEmploymentSelect(e.target.value)}
              className="px-4 py-2 rounded-xl border border-gray-200 bg-gray-50 focus:ring-2 focus:ring-[var(--minsu-primary)] focus:border-[var(--minsu-primary)] text-sm"
            >
              <option value="">Employment</option>
              <option value="employed">Employed</option>
              <option value="unemployed">Unemployed</option>
            </select>
          </div>

          <div className="flex flex-wrap gap-2 items-center text-xs text-gray-500">
            <span>Breadcrumb:</span>
            <span className="font-semibold text-gray-700">{breadcrumbSegments.join(' > ')}</span>
            <span className="hidden sm:inline">•</span>
            <span>{resultsCount.toLocaleString()} result{resultsCount === 1 ? '' : 's'}</span>
          </div>
        </div>
      </div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="bg-white rounded-2xl shadow-xl border border-gray-200 overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-b border-gray-100">
          <div>
            <p className="text-sm font-semibold text-gray-900">Alumni ({resultsCount})</p>
            <p className="text-xs text-gray-500">{filterSummary}</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={onPendingShortcut}
              className="px-4 py-2 rounded-xl bg-amber-500 text-white text-sm font-semibold shadow-sm hover:bg-amber-600"
            >
              Pending
            </button>
            <button
              onClick={() => setShowAnnouncementModal(true)}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-[var(--minsu-primary)] to-[var(--minsu-secondary)] text-white text-sm font-semibold shadow-sm"
            >
              New Announcement
            </button>
          </div>
        </div>

        {!resultsVisible ? (
          <div className="p-8 text-center text-gray-500">
            Type a name to search instantly, or choose dropdown filters and click <span className="font-semibold text-gray-700">Apply Filters</span>.
          </div>
        ) : resultsCount === 0 ? (
          <div className="p-8 text-center text-gray-500">{resultsEmptyMessage}</div>
        ) : (
          <div className="overflow-x-auto">
            <div className="min-w-full">
              <div className="hidden md:grid grid-cols-[minmax(220px,2fr)_minmax(150px,1fr)_minmax(120px,1fr)_auto] px-6 py-3 text-xs font-semibold uppercase tracking-wide text-gray-500 bg-gray-50">
                <span>Alumni</span>
                <span>Program / Section</span>
                <span>Status</span>
                <span className="text-right">Actions</span>
              </div>
              <div className="divide-y divide-gray-100">
                {activeAlumniList.map((alumni, index) => {
                  const avatarUrl = getAlumniAvatar(alumni);
                  const initials = getInitials(alumni.name || 'Alumni');
                  const badgeColor = (alumni.employment_status || '').toLowerCase() === 'employed'
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-amber-100 text-amber-800';
                  const contactInfo = getAlumniContact(alumni);

                  return (
                    <div
                      key={alumni.id || index}
                      className="grid md:grid-cols-[minmax(220px,2fr)_minmax(150px,1fr)_minmax(120px,1fr)_auto] px-4 md:px-6 py-4 items-center gap-4 hover:bg-gray-50 transition"
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-full bg-gradient-to-br from-[var(--minsu-primary)] to-[var(--minsu-accent)] text-white flex items-center justify-center font-bold text-lg overflow-hidden shadow">
                          {avatarUrl ? (
                            <img src={avatarUrl} alt={alumni.name} className="w-full h-full object-cover" loading="lazy" />
                          ) : (
                            initials
                          )}
                        </div>
                        <div>
                          <p className="font-semibold text-gray-900">{alumni.name || 'Unnamed Alumni'}</p>
                          <p className="text-sm text-gray-500 break-all">{alumni.email}</p>
                          <p className="text-xs text-gray-400">Batch {alumni.batch_year || '—'}</p>
                        </div>
                      </div>
                      <div className="text-sm text-gray-700">
                        <p className="font-medium">{alumni.program_name || alumni.program || '—'}</p>
                        <p className="text-xs text-gray-500">Section {alumni.section_name || alumni.section || '—'}</p>
                        <p className="text-xs text-gray-500 mt-1">{alumni.college_name || alumni.college || 'College not set'}</p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className={`px-3 py-1 rounded-full text-xs font-semibold ${badgeColor}`}>
                          {alumni.employment_status || 'Unknown'}
                        </span>
                        <button
                          onClick={() => onQuickView(alumni)}
                          className={`text-xs font-semibold ${quickViewLoadingId === alumni.id ? 'text-gray-400 cursor-wait' : 'text-[var(--minsu-primary)]'}`}
                          disabled={quickViewLoadingId === alumni.id}
                        >
                          {quickViewLoadingId === alumni.id ? 'Loading…' : 'Quick view'}
                        </button>
                      </div>
                      <div className="relative justify-self-end" data-action-menu-root>
                        <button
                          onClick={() => setActionMenuId(actionMenuId === alumni.id ? null : alumni.id)}
                          className="p-2 rounded-lg border border-gray-200 text-gray-600 hover:border-[var(--minsu-primary)] hover:text-[var(--minsu-primary)]"
                          aria-label="Actions"
                        >
                          <EllipsisVerticalIcon className="h-5 w-5" />
                        </button>
                        {actionMenuId === alumni.id && (
                          <div className="absolute mt-2 right-0 w-44 bg-white border border-gray-200 rounded-xl shadow-xl z-10">
                            <button
                              onClick={() => {
                                onQuickView(alumni);
                                setActionMenuId(null);
                              }}
                              className="w-full text-left px-4 py-2 text-sm hover:bg-gray-50"
                            >
                              View Details
                            </button>
                            <button
                              onClick={() => {
                                deleteStudent(alumni.id);
                                setActionMenuId(null);
                              }}
                              className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50"
                            >
                              Delete Profile
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </motion.div>

      <div className="text-center text-xs text-gray-400">Total approved alumni: {totalApproved.toLocaleString()}</div>
    </div>
  );
}

function AlumniDetailModal({ state, onClose }) {
  const open = Boolean(state?.open);
  const loading = Boolean(state?.loading);
  const error = state?.error;
  const student = state?.student;
  const documents = Array.isArray(state?.documents) ? state.documents : [];
  const notifications = Array.isArray(state?.notifications) ? state.notifications : [];
  const summary = state?.summary || {};
  const profile = student || summary || {};
  const displayName = profile.name || 'Alumni Profile';
  const avatarCandidates = [
    profile.profile_photo_url,
    profile.profilePhotoUrl,
    profile.photo_url,
    profile.photo,
    profile.profile_photo_path,
    profile.profile_photo,
    profile.avatar_url,
    profile.avatar,
  ];
  const avatarUrl = avatarCandidates.map((candidate) => resolveAssetUrl(candidate)).find(Boolean);
  const initials = getInitials(displayName);
  const contactInfo =
    profile.phone ||
    profile.contact ||
    profile.contact_number ||
    profile.mobile ||
    profile.mobile_number ||
    profile.email ||
    '—';
  const programLabel = profile.program_name || profile.program || profile.school || '—';
  const collegeLabel = profile.college_name || profile.college || '—';
  const sectionLabel = profile.section_name || profile.section || '—';
  const addressLabel = profile.address || profile.address_line || 'Not provided';
  const employmentStatus = profile.employment_status || 'Unknown';
  const employmentReason = profile.employment_reason || 'Not provided';
  const employmentCompany = profile.company || 'Not provided';
  const employmentPosition = profile.position || 'Not provided';

  if (!open) {
    return null;
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50"
        >
          <motion.div
            initial={{ scale: 0.95, y: 20, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.95, y: 20, opacity: 0 }}
            className="bg-white rounded-3xl shadow-2xl w-full max-w-5xl border border-gray-200 flex flex-col max-h-[90vh]"
          >
            <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Detailed Alumni Profile</p>
                <h2 className="text-2xl font-black text-gray-900">{displayName}</h2>
                <p className="text-sm text-gray-500">Batch {profile.batch_year || '—'}</p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="p-2 rounded-full border border-gray-200 hover:bg-gray-100"
                aria-label="Close profile modal"
              >
                <XMarkIcon className="h-5 w-5 text-gray-600" />
              </button>
            </div>

            <div className="p-6 space-y-6 overflow-y-auto flex-1">
              {loading ? (
                <div className="py-16 text-center text-gray-500">Loading full profile…</div>
              ) : error ? (
                <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-red-700 font-semibold">{error}</div>
              ) : (
                <>
                  <div className="flex flex-col lg:flex-row gap-6">
                    <div className="flex items-center gap-4">
                      <div className="w-24 h-24 rounded-2xl bg-gradient-to-br from-[var(--minsu-primary)] to-[var(--minsu-accent)] text-white flex items-center justify-center text-3xl font-bold overflow-hidden shadow">
                        {avatarUrl ? (
                          <img src={avatarUrl} alt={displayName} className="w-full h-full object-cover" />
                        ) : (
                          initials
                        )}
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-gray-500">Primary Email</p>
                        <p className="text-lg font-bold text-gray-900 break-all">{profile.email || '—'}</p>
                        <p className="text-sm text-gray-500 mt-2">Contact</p>
                        <p className="text-base font-semibold text-gray-900">{contactInfo}</p>
                      </div>
                    </div>
                    <div className="flex-1 grid sm:grid-cols-2 gap-4 bg-gray-50 rounded-2xl p-4 border border-gray-100">
                      <div>
                        <p className="text-xs uppercase tracking-wide text-gray-500">Program</p>
                        <p className="font-semibold text-gray-900">{programLabel}</p>
                      </div>
                      <div>
                        <p className="text-xs uppercase tracking-wide text-gray-500">College</p>
                        <p className="font-semibold text-gray-900">{collegeLabel}</p>
                      </div>
                      <div>
                        <p className="text-xs uppercase tracking-wide text-gray-500">Section</p>
                        <p className="font-semibold text-gray-900">{sectionLabel}</p>
                      </div>
                      <div>
                        <p className="text-xs uppercase tracking-wide text-gray-500">Address</p>
                        <p className="font-semibold text-gray-900">{addressLabel}</p>
                      </div>
                    </div>
                  </div>

                  <div className="grid md:grid-cols-2 gap-6">
                    <div className="space-y-3">
                      <h3 className="text-sm font-bold text-gray-700 uppercase tracking-wide">Academic Details</h3>
                      <div className="rounded-2xl border border-gray-200 p-4 bg-white space-y-2 text-sm text-gray-600">
                        <p><span className="font-semibold text-gray-900">Student Number:</span> {profile.student_number || profile.studentNumber || 'Not provided'}</p>
                        <p><span className="font-semibold text-gray-900">Graduation Year:</span> {profile.graduation_year || 'Not provided'}</p>
                        <p><span className="font-semibold text-gray-900">Honors / Awards:</span> {profile.honors || profile.awards || 'Not provided'}</p>
                      </div>
                    </div>
                    <div className="space-y-3">
                      <h3 className="text-sm font-bold text-gray-700 uppercase tracking-wide">Employment</h3>
                      <div className="rounded-2xl border border-gray-200 p-4 bg-white space-y-2 text-sm text-gray-600">
                        <p><span className="font-semibold text-gray-900">Status:</span> {employmentStatus}</p>
                        <p><span className="font-semibold text-gray-900">Position:</span> {employmentPosition}</p>
                        <p><span className="font-semibold text-gray-900">Company:</span> {employmentCompany}</p>
                        <p><span className="font-semibold text-gray-900">Reason / Notes:</span> {employmentReason}</p>
                      </div>
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="text-sm font-bold text-gray-700 uppercase tracking-wide">Requirement Documents</h3>
                      <span className="text-xs text-gray-500">{documents.length} item{documents.length === 1 ? '' : 's'}</span>
                    </div>
                    {documents.length === 0 ? (
                      <div className="rounded-2xl border border-dashed border-gray-200 p-6 text-center text-gray-500">No documents submitted yet.</div>
                    ) : (
                      <div className="space-y-3">
                        {documents.map((entry, idx) => {
                          const requirementName = entry?.requirement?.name || `Requirement ${idx + 1}`;
                          const document = entry?.document;
                          const statusLabel = document?.status || document?.pivot?.status || 'Submitted';
                          const fileUrl = document?.file_url ? resolveAssetUrl(document.file_url) : null;
                          return (
                            <div key={requirementName + idx} className="p-4 rounded-2xl border border-gray-200 flex flex-col sm:flex-row sm:items-center gap-3 justify-between">
                              <div>
                                <p className="font-semibold text-gray-900">{requirementName}</p>
                                <p className="text-sm text-gray-500">Status: {statusLabel}</p>
                              </div>
                              {fileUrl ? (
                                <a
                                  href={fileUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="px-4 py-2 rounded-xl bg-[var(--minsu-primary)] text-white text-sm font-semibold text-center"
                                >
                                  View File
                                </a>
                              ) : (
                                <span className="text-xs text-gray-400">No file uploaded</span>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>

            <div className="px-6 py-4 border-t border-gray-200 flex items-center justify-between">
              <p className="text-xs text-gray-500">Notifications sent: {notifications.length}</p>
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2 rounded-xl bg-[var(--minsu-primary)] text-white font-semibold shadow hover:shadow-lg"
              >
                Close
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function AnnouncementsPanel({ announcements, deleteAnnouncement, setShowAnnouncementModal, onAnnouncementSelect }) {
  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="bg-white rounded-2xl shadow-xl border border-gray-200 overflow-hidden">
      <div className="p-6 border-b border-gray-200 bg-gradient-to-r from-[var(--minsu-primary)] to-[var(--minsu-secondary)]">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-white/20 backdrop-blur-sm">
              <BellIcon className="h-5 w-5 text-white" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white">Announcements</h2>
              <p className="text-sm text-white/90">Manage university communications</p>
            </div>
          </div>
          <button
            onClick={() => setShowAnnouncementModal(true)}
            className="px-4 py-2 rounded-lg bg-white text-[var(--minsu-primary)] text-sm font-semibold shadow hover:shadow-lg transition-all hover:scale-105"
          >
            Create New
          </button>
        </div>
      </div>
      <div className="p-6">
        {announcements.length === 0 ? (
          <div className="text-center py-12">
            <BellIcon className="h-16 w-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-600 mb-2">No announcements yet</h3>
            <p className="text-gray-500">Create your first announcement to get started.</p>
          </div>
        ) : (
          <div className="grid gap-4">
            {announcements.map((announcement, index) => (
              <motion.div
                key={announcement.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
                role="button"
                tabIndex={0}
                onClick={() => onAnnouncementSelect?.(announcement)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    onAnnouncementSelect?.(announcement);
                  }
                }}
                className="p-6 bg-gray-50 rounded-xl border border-gray-200 hover:shadow-md transition-shadow group cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--minsu-primary)]"
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <h4 className="text-lg font-bold text-gray-900 group-hover:text-[var(--minsu-primary)] transition-colors">{announcement.title}</h4>
                    <div className="flex flex-wrap items-center gap-2 mt-2 text-xs font-semibold uppercase tracking-wide">
                      <span className="px-2 py-1 rounded-full bg-white text-[var(--minsu-primary)] border border-[var(--minsu-primary)]">{announcement.type || 'General'}</span>
                      <span className="px-2 py-1 rounded-full bg-white text-gray-700 border border-gray-300">
                        {announcement.recipient_label || 'All Alumni'}
                        {typeof announcement.recipient_count === 'number'
                          ? ` • ${announcement.recipient_count.toLocaleString()} recipient${announcement.recipient_count === 1 ? '' : 's'}`
                          : ''}
                      </span>
                    </div>
                    <p className="text-gray-600 mt-3 leading-relaxed">{announcement.content}</p>
                    <p className="text-sm text-gray-500 mt-3">
                      Posted {new Date(announcement.created_at).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                  <button
                    onClick={(event) => {
                      event.stopPropagation();
                      deleteAnnouncement(announcement.id);
                    }}
                    className="p-2 rounded-lg hover:bg-red-50 text-red-600 transition-all hover:scale-110 ml-4"
                  >
                    <TrashIcon className="h-5 w-5" />
                  </button>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </motion.div>
  );
}

function SidebarContent({ activeSection, onNavigate, navItems, setShowAnnouncementModal, handleLogout, logoutLoading, onClose }) {
  return (
    <>
      <div className="p-6 border-b border-gray-200">
        <div className="flex items-center gap-4">
          <div className="p-3 rounded-xl bg-gradient-to-br from-[var(--minsu-primary)] to-[var(--minsu-accent)] shadow-lg">
            <AcademicCapIcon className="h-8 w-8 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-black text-gray-900">MinSU Admin</h1>
            <p className="text-sm text-gray-600 font-medium">E-YearBook Portal</p>
          </div>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto py-6 space-y-2 px-4">
        {navItems.map((item) => (
          <button
            key={item.id}
            onClick={() => {
              onNavigate(item.id);
              onClose?.();
            }}
            className={`w-full flex items-center gap-4 px-4 py-3 text-left rounded-xl transition-all duration-200 ${
              activeSection === item.id
                ? 'bg-gradient-to-r from-[var(--minsu-primary)] to-[var(--minsu-secondary)] text-white shadow-lg'
                : 'text-gray-700 hover:bg-gray-100 hover:text-[var(--minsu-primary)]'
            }`}
          >
            <item.icon className={`h-5 w-5 ${activeSection === item.id ? 'text-white' : 'text-gray-500'}`} />
            <span className="font-semibold">{item.label}</span>
          </button>
        ))}
      </nav>

      <div className="p-4 border-t border-gray-200 space-y-3">
        <button
          onClick={() => {
            setShowAnnouncementModal(true);
            onClose?.();
          }}
          className="w-full px-4 py-3 rounded-xl bg-gradient-to-r from-[var(--minsu-accent)] to-[var(--minsu-secondary)] text-white font-bold shadow-lg hover:shadow-xl transition-all duration-200 hover:scale-[1.02] active:scale-95"
        >
          New Announcement
        </button>
        <button
          onClick={handleLogout}
          disabled={logoutLoading}
          className="w-full px-4 py-3 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold transition-all duration-200 flex items-center justify-center gap-3 disabled:opacity-50"
        >
          {logoutLoading && <div className="w-4 h-4 border-2 border-gray-600 border-t-transparent rounded-full animate-spin" />}
          <ArrowRightOnRectangleIcon className="h-5 w-5" />
          <span>{logoutLoading ? 'Signing out...' : 'Logout'}</span>
        </button>
      </div>
    </>
  );
}

function AlumniCard({ alumni, index, expandedAlumni, setExpandedAlumni, deleteStudent }) {
  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.02 }} className="border border-gray-200 rounded-xl overflow-hidden bg-white hover:shadow-md transition-shadow">
      <div className="p-4 flex items-center justify-between cursor-pointer hover:bg-gray-50 transition-colors" onClick={() => setExpandedAlumni(expandedAlumni === alumni.id ? null : alumni.id)}>
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-gradient-to-br from-[var(--minsu-primary)] to-[var(--minsu-accent)] text-white flex items-center justify-center font-bold text-lg shadow">
            {alumni.name?.charAt(0).toUpperCase() || 'A'}
          </div>
          <div>
            <h4 className="font-bold text-gray-900">{alumni.name || 'Unnamed Alumni'}</h4>
            <p className="text-sm text-gray-600">{alumni.email}</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <span
            className={`px-3 py-1 rounded-full text-xs font-semibold ${
              alumni.employment_status === 'employed' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'
            }`}
          >
            {alumni.employment_status || 'Unknown'}
          </span>
          {expandedAlumni === alumni.id ? <ChevronUpIcon className="h-5 w-5 text-gray-400" /> : <ChevronDownIcon className="h-5 w-5 text-gray-400" />}
        </div>
      </div>

      <AnimatePresence>
        {expandedAlumni === alumni.id && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="border-t border-gray-100 bg-gray-50 overflow-hidden">
            <div className="p-6">
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 text-sm">
                <div>
                  <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Batch Year</label>
                  <p className="font-semibold text-gray-900">{alumni.batch_year || '—'}</p>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Program</label>
                  <p className="font-semibold text-gray-900">{alumni.program_name || alumni.program || alumni.school || '—'}</p>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">College</label>
                  <p className="font-semibold text-gray-900">{alumni.college_name || alumni.college || '—'}</p>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Section</label>
                  <p className="font-semibold text-gray-900">{alumni.section_name || alumni.section || '—'}</p>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Employment</label>
                  <p className="font-semibold text-gray-900 capitalize">{alumni.employment_status || '—'}</p>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Present Employment</label>
                  <p className="font-semibold text-gray-900">
                    {alumni.position || alumni.company
                      ? `${alumni.position || 'Role not set'}${alumni.company ? ` @ ${alumni.company}` : ''}`
                      : 'No current job info'}
                  </p>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Last Updated</label>
                  <p className="font-semibold text-gray-900">{alumni.updated_at ? new Date(alumni.updated_at).toLocaleDateString() : '—'}</p>
                </div>
                <div className="md:col-span-2 lg:col-span-3">
                  <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Employment Reason / Notes</label>
                  <p className="font-semibold text-gray-900">{alumni.employment_reason || '—'}</p>
                </div>
              </div>
              <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-gray-200">
                <button onClick={() => deleteStudent(alumni.id)} className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white font-semibold text-sm shadow transition-all hover:scale-105 active:scale-95">
                  Delete Alumni
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

function AnnouncementModal({ showAnnouncementModal, setShowAnnouncementModal, announcementForm, setAnnouncementForm, announcementStatus, handleSendMessage, alumni, recipientHierarchy }) {
  return (
    <AnimatePresence>
      {showAnnouncementModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="bg-white rounded-2xl shadow-2xl w-full max-w-5xl border border-gray-200 max-h-[90vh] flex flex-col"
          >
            <div className="p-6 border-b border-gray-200 bg-gradient-to-r from-[var(--minsu-primary)] to-[var(--minsu-secondary)]">
              <div className="flex items-center justify-between">
                <h2 className="text-2xl font-black text-white">Create Announcement</h2>
                <button onClick={() => setShowAnnouncementModal(false)} className="p-2 rounded-lg hover:bg-white/20 transition-colors" aria-label="Close">
                  <XCircleIcon className="h-6 w-6 text-white" />
                </button>
              </div>
            </div>

            <form onSubmit={handleSendMessage} className="flex-1 flex flex-col overflow-hidden">
              <div className="flex-1 overflow-hidden">
                <div className="flex flex-col lg:flex-row gap-6 h-full overflow-hidden p-6">
                  <section className="lg:w-7/12 h-full overflow-y-auto pr-1">
                    <p className="text-sm font-semibold text-gray-700 mb-3">Recipient Scope</p>
                    <RecipientSelect
                      approvedStudents={alumni}
                      hierarchy={recipientHierarchy}
                      announcementForm={announcementForm}
                      setAnnouncementForm={setAnnouncementForm}
                    />
                  </section>

                  <section className="lg:flex-1 flex flex-col gap-4 h-full overflow-y-auto pl-1">
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">Title</label>
                      <input
                        value={announcementForm.title}
                        onChange={(e) => setAnnouncementForm((prev) => ({ ...prev, title: e.target.value }))}
                        required
                        className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[var(--minsu-primary)] focus:border-[var(--minsu-primary)] transition-all bg-gray-50 focus:bg-white"
                        placeholder="Enter announcement title..."
                      />
                    </div>

                    <div className="flex-1 flex flex-col">
                      <label className="block text-sm font-semibold text-gray-700 mb-2">Message</label>
                      <textarea
                        value={announcementForm.message}
                        onChange={(e) => setAnnouncementForm((prev) => ({ ...prev, message: e.target.value }))}
                        required
                        className="w-full flex-1 min-h-[180px] px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[var(--minsu-primary)] focus:border-[var(--minsu-primary)] transition-all bg-gray-50 focus:bg-white resize-none"
                        placeholder="Write your announcement message..."
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">Type</label>
                      <select
                        value={announcementForm.type}
                        onChange={(e) => setAnnouncementForm((prev) => ({ ...prev, type: e.target.value }))}
                        className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[var(--minsu-primary)] focus:border-[var(--minsu-primary)] transition-all bg-gray-50 focus:bg-white"
                      >
                        <option value="general">General Announcement</option>
                        <option value="alert">Important Alert</option>
                        <option value="deadline">Deadline Reminder</option>
                        <option value="document_feedback">Document Feedback</option>
                      </select>
                    </div>

                    {announcementStatus && (
                      <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className={`p-4 rounded-xl border ${
                          announcementStatus.includes('Failed') || announcementStatus.includes('required')
                            ? 'bg-red-50 text-red-700 border-red-200'
                            : 'bg-green-50 text-green-700 border-green-200'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          {announcementStatus.includes('Failed') || announcementStatus.includes('required') ? (
                            <XCircleIcon className="h-5 w-5 flex-shrink-0" />
                          ) : (
                            <CheckCircleIcon className="h-5 w-5 flex-shrink-0" />
                          )}
                          <span className="font-medium">{announcementStatus}</span>
                        </div>
                      </motion.div>
                    )}
                  </section>
                </div>
              </div>

              <div className="flex justify-end gap-3 border-t border-gray-200 bg-gray-50 px-6 py-4">
                <button type="button" onClick={() => setShowAnnouncementModal(false)} className="px-6 py-3 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold transition-all hover:scale-105 active:scale-95">
                  Cancel
                </button>
                <button type="submit" className="px-6 py-3 rounded-xl bg-gradient-to-r from-[var(--minsu-primary)] to-[var(--minsu-secondary)] text-white font-bold shadow-lg hover:shadow-xl transition-all hover:scale-105 active:scale-95">
                  Publish Announcement
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

function AnnouncementDetailModal({
  show,
  announcement,
  onClose,
  formState,
  setFormState,
  status,
  onUpdate,
  updating,
  onDelete,
  deleting,
}) {
  const statusIsError = status?.toLowerCase().includes('fail') || status?.toLowerCase().includes('required') || status?.toLowerCase().includes('error');

  return (
    <AnimatePresence>
      {show && announcement && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl border border-gray-200 max-h-[90vh] flex flex-col"
          >
            <div className="p-6 border-b border-gray-200 bg-gradient-to-r from-[var(--minsu-primary)] to-[var(--minsu-secondary)] text-white">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs uppercase tracking-wide text-white/80">Announcement Details</p>
                  <h2 className="text-2xl font-black leading-tight">{announcement.title}</h2>
                  <p className="text-sm text-white/80">Created on {new Date(announcement.created_at).toLocaleString()}</p>
                </div>
                <button onClick={onClose} className="p-2 rounded-lg hover:bg-white/10 transition-colors" aria-label="Close announcement modal">
                  <XMarkIcon className="h-6 w-6" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-5">
              <div className="flex flex-wrap items-center gap-3 text-xs font-semibold uppercase tracking-wide">
                <span className="px-3 py-1 rounded-full bg-[var(--minsu-primary)]/10 text-[var(--minsu-primary)] border border-[var(--minsu-primary)]/40">
                  {announcement.type || 'General'}
                </span>
                <span className="px-3 py-1 rounded-full bg-gray-100 text-gray-700 border border-gray-200">
                  {announcement.recipient_label || 'All Alumni'}
                </span>
                {typeof announcement.recipient_count === 'number' && (
                  <span className="px-3 py-1 rounded-full bg-gray-100 text-gray-700 border border-gray-200">
                    {announcement.recipient_count.toLocaleString()} recipient{announcement.recipient_count === 1 ? '' : 's'}
                  </span>
                )}
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Title</label>
                <input
                  value={formState.title}
                  onChange={(e) => setFormState((prev) => ({ ...prev, title: e.target.value }))}
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[var(--minsu-primary)] focus:border-[var(--minsu-primary)] transition-all bg-gray-50 focus:bg-white"
                  placeholder="Announcement title"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Type</label>
                <select
                  value={formState.type}
                  onChange={(e) => setFormState((prev) => ({ ...prev, type: e.target.value }))}
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[var(--minsu-primary)] focus:border-[var(--minsu-primary)] transition-all bg-gray-50 focus:bg-white"
                >
                  <option value="general">General</option>
                  <option value="alert">Alert</option>
                  <option value="deadline">Deadline</option>
                  <option value="document_feedback">Document Feedback</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Message</label>
                <textarea
                  value={formState.message}
                  onChange={(e) => setFormState((prev) => ({ ...prev, message: e.target.value }))}
                  className="w-full min-h-[180px] px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[var(--minsu-primary)] focus:border-[var(--minsu-primary)] transition-all bg-gray-50 focus:bg-white"
                  placeholder="Announcement body"
                />
              </div>

              {status && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`p-4 rounded-xl border ${statusIsError ? 'bg-red-50 text-red-700 border-red-200' : 'bg-green-50 text-green-700 border-green-200'}`}
                >
                  {status}
                </motion.div>
              )}
            </div>

            <div className="flex flex-wrap gap-3 justify-between border-t border-gray-200 bg-gray-50 px-6 py-4">
              <button
                type="button"
                onClick={onDelete}
                disabled={updating || deleting}
                className="px-6 py-3 rounded-xl bg-red-100 text-red-700 font-semibold hover:bg-red-200 transition disabled:opacity-50"
              >
                {deleting ? 'Deleting…' : 'Delete'}
              </button>
              <div className="flex gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={onUpdate}
                  disabled={updating || deleting}
                  className="px-6 py-3 rounded-xl bg-gradient-to-r from-[var(--minsu-primary)] to-[var(--minsu-secondary)] text-white font-bold shadow hover:shadow-lg transition disabled:opacity-50"
                >
                  {updating ? 'Saving…' : 'Update'}
                </button>
                <button type="button" onClick={onClose} className="px-6 py-3 rounded-xl bg-white border border-gray-200 text-gray-700 font-semibold hover:bg-gray-100 transition">
                  Close
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

function RecipientSelect({ approvedStudents = [], hierarchy = [], announcementForm, setAnnouncementForm }) {
  const [batchQuery, setBatchQuery] = React.useState('');
  const [programQuery, setProgramQuery] = React.useState('');
  const [sectionQuery, setSectionQuery] = React.useState('');
  const [studentQuery, setStudentQuery] = React.useState('');
  const [batchOpen, setBatchOpen] = React.useState(false);
  const [programOpen, setProgramOpen] = React.useState(false);
  const [sectionOpen, setSectionOpen] = React.useState(false);
  const [studentOpen, setStudentOpen] = React.useState(false);
  const batchRef = React.useRef(null);
  const programRef = React.useRef(null);
  const sectionRef = React.useRef(null);
  const studentRef = React.useRef(null);
  const totalApproved = approvedStudents.length;

  const normalize = React.useCallback((value) => (value ?? '').toString().trim().toLowerCase(), []);

  React.useEffect(() => {
    const handleDocClick = (event) => {
      if (batchRef.current && !batchRef.current.contains(event.target)) setBatchOpen(false);
      if (programRef.current && !programRef.current.contains(event.target)) setProgramOpen(false);
      if (sectionRef.current && !sectionRef.current.contains(event.target)) setSectionOpen(false);
      if (studentRef.current && !studentRef.current.contains(event.target)) setStudentOpen(false);
    };
    document.addEventListener('mousedown', handleDocClick);
    return () => document.removeEventListener('mousedown', handleDocClick);
  }, []);

  const cohortStructure = React.useMemo(() => {
    return (hierarchy || []).map((batch) => {
      const programs = (batch.programs || []).map((program) => {
        const sections = (program.sections || []).map((section) => {
          const alumniList = Array.isArray(section.alumni) ? section.alumni : [];
          const userIds = alumniList.map((alum) => Number(alum.id)).filter(Boolean);
          return {
            key: section.key || section.label,
            label: section.label,
            alumni: alumniList,
            userIds,
          };
        });
        const programUserIds = sections.flatMap((section) => section.userIds);
        return {
          key: program.key || program.label,
          label: program.label,
          sections,
          userIds: programUserIds,
          total: program.total,
        };
      });
      const batchUserIds = programs.flatMap((program) => program.userIds);
      return {
        key: batch.key || batch.label,
        label: batch.label,
        programs,
        userIds: batchUserIds,
        total: batch.total,
      };
    });
  }, [hierarchy]);

  const selectedBatchEntry = React.useMemo(
    () => cohortStructure.find((batch) => normalize(batch.label) === normalize(announcementForm.batch_year)),
    [cohortStructure, announcementForm.batch_year, normalize]
  );

  const selectedProgramEntry = React.useMemo(() => {
    if (!selectedBatchEntry) return null;
    return (selectedBatchEntry.programs || []).find((program) => normalize(program.label) === normalize(announcementForm.program));
  }, [selectedBatchEntry, announcementForm.program, normalize]);

  const selectedSectionEntry = React.useMemo(() => {
    if (!selectedProgramEntry) return null;
    return (selectedProgramEntry.sections || []).find((section) => normalize(section.label) === normalize(announcementForm.section));
  }, [selectedProgramEntry, announcementForm.section, normalize]);

  const filteredBatches = React.useMemo(() => {
    if (!batchQuery.trim()) return cohortStructure;
    const search = normalize(batchQuery);
    return cohortStructure.filter((batch) => normalize(batch.label).includes(search));
  }, [batchQuery, cohortStructure, normalize]);

  const filteredPrograms = React.useMemo(() => {
    if (!selectedBatchEntry) return [];
    if (!programQuery.trim()) return selectedBatchEntry.programs || [];
    const search = normalize(programQuery);
    return (selectedBatchEntry.programs || []).filter((program) => normalize(program.label).includes(search));
  }, [selectedBatchEntry, programQuery, normalize]);

  const filteredSections = React.useMemo(() => {
    if (!selectedProgramEntry) return [];
    if (!sectionQuery.trim()) return selectedProgramEntry.sections || [];
    const search = normalize(sectionQuery);
    return (selectedProgramEntry.sections || []).filter((section) => normalize(section.label).includes(search));
  }, [selectedProgramEntry, sectionQuery, normalize]);

  const filteredStudents = React.useMemo(() => {
    const list = approvedStudents || [];
    if (!studentQuery.trim()) return list.slice(0, 10);
    const search = normalize(studentQuery);
    return list
      .filter((student) => normalize(student.name || '').includes(search) || normalize(student.email || '').includes(search))
      .slice(0, 10);
  }, [approvedStudents, studentQuery, normalize]);

  const applySelection = React.useCallback(
    ({ scope, label, userIds = [], batchYear = '', program = '', section = '', userId = '' }) => {
      setAnnouncementForm((prev) => ({
        ...prev,
        recipientScope: scope,
        recipientLabel: label,
        recipientUserIds: userIds,
        recipientCount:
          scope === 'landing'
            ? 0
            : scope === 'student'
            ? 1
            : scope === 'all'
            ? totalApproved
            : userIds.length,
        batch_year: batchYear,
        program,
        section,
        userId,
      }));
    },
    [setAnnouncementForm, totalApproved]
  );

  const handleResetRecipients = React.useCallback(() => {
    setBatchQuery('');
    setProgramQuery('');
    setSectionQuery('');
    setStudentQuery('');
    applySelection({ scope: 'all', label: 'All Alumni (General)', userIds: [] });
  }, [applySelection]);

  const handleSelectAll = React.useCallback(() => {
    handleResetRecipients();
  }, [handleResetRecipients]);

  const handleSelectLanding = React.useCallback(() => {
    setBatchQuery('');
    setProgramQuery('');
    setSectionQuery('');
    applySelection({ scope: 'landing', label: 'Landing Page (Public Announcement)', userIds: [] });
  }, [applySelection]);

  const selectBatchEntry = (entry) => {
    if (!entry) return;
    setProgramQuery('');
    setSectionQuery('');
    applySelection({
      scope: 'batch',
      label: `Batch ${entry.label}`,
      userIds: entry.userIds,
      batchYear: entry.label,
      program: '',
      section: '',
    });
    setBatchOpen(false);
  };

  const selectProgramEntry = (entry) => {
    if (!entry || !selectedBatchEntry) return;
    setSectionQuery('');
    applySelection({
      scope: 'program',
      label: `${entry.label} • Batch ${selectedBatchEntry.label}`,
      userIds: entry.userIds,
      batchYear: selectedBatchEntry.label,
      program: entry.label,
      section: '',
    });
    setProgramOpen(false);
  };

  const selectSectionEntry = (entry) => {
    if (!entry || !selectedBatchEntry || !selectedProgramEntry) return;
    applySelection({
      scope: 'section',
      label: `${entry.label} • ${selectedProgramEntry.label}`,
      userIds: entry.userIds,
      batchYear: selectedBatchEntry.label,
      program: selectedProgramEntry.label,
      section: entry.label,
    });
    setSectionOpen(false);
  };

  const handleStudentSelection = (student) => {
    if (!student) return;
    applySelection({
      scope: 'student',
      label: `${student.name} (${student.email})`,
      userIds: [],
      userId: student.id,
    });
    setStudentOpen(false);
    setStudentQuery('');
  };

  const scope = announcementForm.recipientScope || 'all';
  const label = announcementForm.recipientLabel || 'All Alumni (General)';
  const countDisplay = React.useMemo(() => {
    if (scope === 'landing') return 'Public';
    if (scope === 'student') return '1';
    if (['batch', 'program', 'section'].includes(scope)) {
      return announcementForm.recipientCount || (announcementForm.recipientUserIds || []).length || 0;
    }
    return announcementForm.recipientCount || (scope === 'all' ? totalApproved : 0);
  }, [scope, announcementForm.recipientCount, announcementForm.recipientUserIds, totalApproved]);

  const scopeBadge = React.useMemo(() => {
    switch (scope) {
      case 'landing':
        return 'Landing Page';
      case 'student':
        return 'Individual';
      case 'batch':
        return 'Batch';
      case 'program':
        return 'Program';
      case 'section':
        return 'Section';
      default:
        return 'All Alumni';
    }
  }, [scope]);

  const cohortPreview = React.useMemo(() => {
    if (!['batch', 'program', 'section'].includes(scope)) return [];
    const ids = new Set((announcementForm.recipientUserIds || []).map((id) => Number(id)));
    if (!ids.size) return [];
    return approvedStudents.filter((student) => ids.has(Number(student.id))).slice(0, 6);
  }, [scope, announcementForm.recipientUserIds, approvedStudents]);

  const recipientsLabel = typeof countDisplay === 'number' ? `${countDisplay} recipient${countDisplay === 1 ? '' : 's'}` : countDisplay;

  const startDropdown = (type) => {
    if (type === 'batch') {
      setBatchOpen(true);
      setProgramOpen(false);
      setSectionOpen(false);
      setStudentOpen(false);
    } else if (type === 'program') {
      setProgramOpen(true);
      setBatchOpen(false);
      setSectionOpen(false);
      setStudentOpen(false);
    } else if (type === 'section') {
      setSectionOpen(true);
      setBatchOpen(false);
      setProgramOpen(false);
      setStudentOpen(false);
    } else if (type === 'student') {
      setStudentOpen(true);
      setBatchOpen(false);
      setProgramOpen(false);
      setSectionOpen(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="p-4 rounded-2xl border border-gray-200 bg-gray-50 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Current Selection</p>
          <p className="text-base font-bold text-gray-900">{label}</p>
          <p className="text-xs text-gray-500">Scope: <span className="font-semibold text-[var(--minsu-primary)]">{scopeBadge}</span></p>
        </div>
        <div className="text-right">
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Recipients</p>
          <p className="text-2xl font-black text-gray-900">{recipientsLabel}</p>
          <p className="text-xs text-gray-500">Automated based on hierarchy</p>
        </div>
        <button
          type="button"
          onClick={handleResetRecipients}
          className="px-4 py-2 rounded-xl bg-white text-sm font-semibold text-[var(--minsu-primary)] border border-[var(--minsu-primary)]/20 hover:bg-[var(--minsu-primary)]/5"
        >
          Reset to All Alumni
        </button>
      </div>

      <div className="space-y-3">
        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Quick Targets</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={handleSelectAll}
            className={`px-4 py-3 rounded-2xl border-2 text-left transition-all ${scope === 'all' ? 'border-[var(--minsu-primary)] bg-white shadow' : 'border-gray-200 hover:border-[var(--minsu-primary)]'}`}
          >
            <p className="text-sm font-bold text-gray-900">All Approved Alumni</p>
            <p className="text-xs text-gray-500">Broadcast to everyone ({totalApproved})</p>
          </button>
          <button
            type="button"
            onClick={handleSelectLanding}
            className={`px-4 py-3 rounded-2xl border-2 text-left transition-all ${scope === 'landing' ? 'border-[var(--minsu-secondary)] bg-white shadow' : 'border-gray-200 hover:border-[var(--minsu-secondary)]'}`}
          >
            <p className="text-sm font-bold text-gray-900">Landing Page (Public)</p>
            <p className="text-xs text-gray-500">Show announcement on alumni portal landing</p>
          </button>
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Cohort Targeting</p>
            <p className="text-sm text-gray-500">Select Batch → Program → Section para tumukoy ng grupo.</p>
          </div>
          {['batch', 'program', 'section'].includes(scope) && <span className="text-xs font-semibold text-[var(--minsu-primary)]">Hierarchical targeting active</span>}
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          <div ref={batchRef} className="relative">
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Step 1 • Batch Year</label>
            <input
              type="text"
              placeholder="Hal. 2023"
              className={`w-full px-4 py-3 border rounded-xl focus:ring-2 focus:ring-[var(--minsu-primary)] focus:border-[var(--minsu-primary)] bg-white ${batchOpen ? 'bg-white' : 'bg-gray-50'}`}
              value={batchOpen ? batchQuery : announcementForm.batch_year}
              onFocus={() => {
                startDropdown('batch');
                setBatchQuery('');
              }}
              onChange={(e) => {
                setBatchQuery(e.target.value);
                startDropdown('batch');
              }}
            />
            {batchOpen && (
              <div className="absolute z-50 mt-2 w-full bg-white border border-gray-200 rounded-2xl shadow-2xl max-h-64 overflow-auto">
                {filteredBatches.length === 0 ? (
                  <div className="px-4 py-3 text-sm text-gray-500">Walang batch na tugma.</div>
                ) : (
                  filteredBatches.map((batch) => (
                    <button
                      key={batch.key || batch.label}
                      type="button"
                      className="w-full text-left px-4 py-3 hover:bg-gray-50 border-b border-gray-100 last:border-b-0"
                      onClick={() => selectBatchEntry(batch)}
                    >
                      <p className="text-sm font-semibold text-gray-900">Batch {batch.label}</p>
                      <p className="text-xs text-gray-500">{batch.total || batch.userIds.length} alumni</p>
                    </button>
                  ))
                )}
              </div>
            )}
          </div>

          <div ref={programRef} className="relative">
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Step 2 • Program / Course</label>
            <input
              type="text"
              placeholder={selectedBatchEntry ? 'Hal. BSIT' : 'Pumili muna ng batch'}
              className={`w-full px-4 py-3 border rounded-xl ${selectedBatchEntry ? 'focus:ring-2 focus:ring-[var(--minsu-secondary)] focus:border-[var(--minsu-secondary)] bg-white' : 'bg-gray-100 text-gray-400 cursor-not-allowed'} `}
              value={programOpen ? programQuery : announcementForm.program}
              disabled={!selectedBatchEntry}
              onFocus={() => {
                if (!selectedBatchEntry) return;
                startDropdown('program');
                setProgramQuery('');
              }}
              onChange={(e) => {
                if (!selectedBatchEntry) return;
                setProgramQuery(e.target.value);
                startDropdown('program');
              }}
            />
            {programOpen && (
              <div className="absolute z-50 mt-2 w-full bg-white border border-gray-200 rounded-2xl shadow-2xl max-h-64 overflow-auto">
                {filteredPrograms.length === 0 ? (
                  <div className="px-4 py-3 text-sm text-gray-500">Walang program para sa batch na ito.</div>
                ) : (
                  filteredPrograms.map((program) => (
                    <button
                      key={program.key || program.label}
                      type="button"
                      className="w-full text-left px-4 py-3 hover:bg-gray-50 border-b border-gray-100 last:border-b-0"
                      onClick={() => selectProgramEntry(program)}
                    >
                      <p className="text-sm font-semibold text-gray-900">{program.label}</p>
                      <p className="text-xs text-gray-500">{program.total || program.userIds.length} alumni</p>
                    </button>
                  ))
                )}
              </div>
            )}
          </div>

          <div ref={sectionRef} className="relative">
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Step 3 • Section</label>
            <input
              type="text"
              placeholder={selectedProgramEntry ? 'Hal. Section 1' : 'Pumili muna ng program'}
              className={`w-full px-4 py-3 border rounded-xl ${selectedProgramEntry ? 'focus:ring-2 focus:ring-[var(--minsu-accent)] focus:border-[var(--minsu-accent)] bg-white' : 'bg-gray-100 text-gray-400 cursor-not-allowed'}`}
              value={sectionOpen ? sectionQuery : announcementForm.section}
              disabled={!selectedProgramEntry}
              onFocus={() => {
                if (!selectedProgramEntry) return;
                startDropdown('section');
                setSectionQuery('');
              }}
              onChange={(e) => {
                if (!selectedProgramEntry) return;
                setSectionQuery(e.target.value);
                startDropdown('section');
              }}
            />
            {sectionOpen && (
              <div className="absolute z-50 mt-2 w-full bg-white border border-gray-200 rounded-2xl shadow-2xl max-h-64 overflow-auto">
                {filteredSections.length === 0 ? (
                  <div className="px-4 py-3 text-sm text-gray-500">Walang section na tugma.</div>
                ) : (
                  filteredSections.map((section) => (
                    <button
                      key={section.key || section.label}
                      type="button"
                      className="w-full text-left px-4 py-3 hover:bg-gray-50 border-b border-gray-100 last:border-b-0"
                      onClick={() => selectSectionEntry(section)}
                    >
                      <p className="text-sm font-semibold text-gray-900">{section.label}</p>
                      <p className="text-xs text-gray-500">{section.userIds.length} alumni</p>
                    </button>
                  ))
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="space-y-3" ref={studentRef}>
        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Specific Alumni</p>
        <div className="relative">
          <input
            type="text"
            placeholder="Search alumni name or email"
            className="w-full px-4 py-3 border rounded-xl focus:ring-2 focus:ring-[var(--minsu-primary)] focus:border-[var(--minsu-primary)] bg-white"
            value={studentOpen ? studentQuery : scope === 'student' ? label : studentQuery}
            onFocus={() => {
              startDropdown('student');
              setStudentQuery('');
            }}
            onChange={(e) => {
              setStudentQuery(e.target.value);
              startDropdown('student');
            }}
          />
          {studentOpen && (
            <div className="absolute z-50 mt-2 w-full bg-white border border-gray-200 rounded-2xl shadow-2xl max-h-64 overflow-auto">
              {filteredStudents.length === 0 ? (
                <div className="px-4 py-3 text-sm text-gray-500">No matching alumni found.</div>
              ) : (
                filteredStudents.map((student) => (
                  <button
                    key={student.id}
                    type="button"
                    className="w-full text-left px-4 py-3 hover:bg-gray-50 border-b border-gray-100 last:border-b-0"
                    onClick={() => handleStudentSelection(student)}
                  >
                    <p className="text-sm font-semibold text-gray-900">{student.name}</p>
                    <p className="text-xs text-gray-500">{student.email}</p>
                  </button>
                ))
              )}
            </div>
          )}
        </div>
      </div>

      {cohortPreview.length > 0 && (
        <div className="border border-gray-200 rounded-2xl bg-white p-4">
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Recipient Preview (first {cohortPreview.length})</p>
          <div className="flex flex-wrap gap-2">
            {cohortPreview.map((student) => (
              <span key={student.id} className="px-3 py-1 rounded-full bg-gray-100 text-sm text-gray-700">
                {student.name}
              </span>
            ))}
          </div>
          {typeof countDisplay === 'number' && countDisplay > cohortPreview.length && (
            <p className="text-xs text-gray-500 mt-2">+{countDisplay - cohortPreview.length} pang alumni ang makakatanggap.</p>
          )}
        </div>
      )}
    </div>
  );
}
