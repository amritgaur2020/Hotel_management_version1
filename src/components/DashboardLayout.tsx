"use client";

import React, { useEffect, useState } from 'react';
import { Link, Outlet, useNavigate } from 'react-router-dom';
import { getAuthData, clearAuthData } from '../utils/auth'; // Re-use existing auth utility

const DashboardLayout: React.FC = () => {
  const navigate = useNavigate();
  const [userRole, setUserRole] = useState<string | null>(null);
  const [username, setUsername] = useState<string | null>(null);

  useEffect(() => {
    const { role, username: loggedInUsername } = getAuthData();
    if (!role || !loggedInUsername) {
      navigate('/login'); // Redirect to login if not authenticated
    } else {
      setUserRole(role);
      setUsername(loggedInUsername);
    }
  }, [navigate]);

  const handleLogout = () => {
    clearAuthData();
    navigate('/login');
  };

  if (!userRole || !username) {
    return null; // Or a loading spinner
  }

  return (
    <div className="dashboard-layout">
      <div className="sidebar">
        <h3>Hotel Management</h3>
        <nav>
          <ul>
            <li><Link to="/dashboard" className={location.pathname === '/dashboard' ? 'active' : ''}>Dashboard</Link></li>
            <li><Link to="/rooms" className={location.pathname === '/rooms' ? 'active' : ''}>Room Management</Link></li>
            <li><Link to="/guests" className={location.pathname === '/guests' ? 'active' : ''}>Guest Management</Link></li>
            <li><Link to="/checkin" className={location.pathname === '/checkin' ? 'active' : ''}>Check-in</Link></li>
            <li><Link to="/checkout" className={location.pathname === '/checkout' ? 'active' : ''}>Check-out</Link></li>
            <li><Link to="/billing" className={location.pathname === '/billing' ? 'active' : ''}>Billing & Invoicing</Link></li>
            {userRole === 'Admin' && (
              <li><Link to="/settings" className={location.pathname === '/settings' ? 'active' : ''}>Settings</Link></li>
            )}
          </ul>
        </nav>
        <div style={{ marginTop: 'auto', paddingTop: '20px', borderTop: '1px solid #444' }}>
          <p className="user-info">Logged in as: {username} ({userRole})</p>
          <button id="logout-button" className="logout-button" onClick={handleLogout}>Logout</button>
        </div>
      </div>
      <div className="main-content">
        <div className="header">
          <h1 id="page-title">{location.pathname.substring(1).charAt(0).toUpperCase() + location.pathname.substring(1).slice(1).replace('-', ' ')}</h1>
        </div>
        <div id="content-area">
          <Outlet /> {/* This is where the routed components will render */}
        </div>
      </div>
    </div>
  );
};

export default DashboardLayout;