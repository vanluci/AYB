import React from 'react';
import {
  ChartBarIcon,
  DocumentTextIcon,
  BellIcon,
  InboxIcon,
  UserCircleIcon
} from '@heroicons/react/24/outline';

export default function StudentSidebar({ activeTab, setActiveTab, stats = {}, onNavClick }) {
  const items = [
    { id: 'dashboard', name: 'Dashboard', icon: ChartBarIcon },
    { id: 'requirements', name: 'Requirements', icon: DocumentTextIcon },
    { id: 'announcements', name: 'Announcements', icon: BellIcon },
    { id: 'monitor', name: 'Monitor Application', icon: InboxIcon },
    { id: 'profile', name: 'Profile', icon: UserCircleIcon },
  ];

  return (
    <nav className="p-4 space-y-2">
      {items.map((item) => (
        <button
          key={item.id}
          onClick={() => {
            // call provided handler if present, otherwise fallback to setActiveTab
            if (onNavClick) {
              onNavClick(item.id);
            } else {
              setActiveTab(item.id);
            }
            // Additional behavior for requirements: update hash so other UI can react
            if (item.id === 'requirements') {
              try { window.location.hash = 'requirements'; } catch (e) { /* ignore */ }
            }
          }}
          className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl transition-all duration-200 ${
            activeTab === item.id
              ? 'bg-gradient-to-r from-blue-50 to-purple-50 text-blue-600 border border-blue-200'
              : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
          }`}
        >
          <item.icon className="h-5 w-5" />
          <span className="font-medium">{item.name}</span>
          {item.id === 'monitor' && stats.pending_requirements > 0 && (
            <span className="ml-auto bg-yellow-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
              {stats.pending_requirements}
            </span>
          )}
        </button>
      ))}
    </nav>
  );
}
