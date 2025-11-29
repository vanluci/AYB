import React from 'react';
import { ArrowRightOnRectangleIcon } from '@heroicons/react/24/outline';

export default function SidebarLogout({ onLogoutClick }) {
  return (
    <div className="px-6 py-5 border-t border-gray-200">
      <button
        onClick={onLogoutClick}
        className="w-full flex items-center gap-3 px-4 py-3 text-gray-600 hover:bg-red-50 hover:text-red-600 rounded-xl transition-colors duration-150"
      >
        <ArrowRightOnRectangleIcon className="h-5 w-5" />
        <span className="font-medium">Logout</span>
      </button>
    </div>
  );
}
