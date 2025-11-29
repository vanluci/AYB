import React from 'react';
import { AcademicCapIcon } from '@heroicons/react/24/outline';

export default function SidebarBrand() {
  return (
    <div className="p-6 border-b border-gray-200">
      <div className="flex items-center space-x-3">
        <div className="bg-gradient-to-r from-blue-600 to-purple-600 p-2 rounded-xl">
          <AcademicCapIcon className="h-6 w-6 text-white" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-gray-900">AYB<span className="text-blue-600">Admin</span></h1>
          <p className="text-sm text-gray-600">Management Portal</p>
        </div>
      </div>
    </div>
  );
}
