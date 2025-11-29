import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Landing from './pages/Landing';
import Login from './pages/Login';
import Register from './pages/Register';
import AdminDashboard from './pages/AdminDashboard';
import AlumniDashboard from './pages/AlumniDashboard';
import PendingApprovals from './pages/PendingApprovals';
import './index.css';

export default function App(){
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Landing/>} />
        <Route path="/login" element={<Login/>} />
        <Route path="/register" element={<Register/>} />
        <Route path="/admin" element={<AdminDashboard/>} />
        <Route path="/admin/pending" element={<PendingApprovals/>} />
        <Route path="/student" element={<AlumniDashboard/>} />
        <Route path="/alumni" element={<AlumniDashboard/>} />
        {/** loading screen removed for performance */}
      </Routes>
    </BrowserRouter>
  );
}