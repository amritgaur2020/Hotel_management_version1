import React, { useEffect, useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, Link } from 'react-router-dom';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Rooms from './pages/Rooms';
import Guests from './pages/Guests';
import CheckIn from './pages/CheckIn';
import CheckOut from './pages/CheckOut';
import Billing from './pages/Billing';
import Settings from './pages/Settings';
import { getAuthData, handleLogout } from './utils/auth';

// Layout component with sidebar navigation
const DashboardLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { username, role } = getAuthData();

  return (
    <div className="dashboard-layout">
      <div className="sidebar">
        <h3>Hotel Management</h3>
        <nav>
          <ul>
            <li>
              <Link to="/dashboard">Dashboard</Link>
            </li>
            <li>
              <Link to="/rooms">Rooms</Link>
            </li>
            <li>
              <Link to="/guests">Guests</Link>
            </li>
            <li>
              <Link to="/check-in">Check-in</Link>
            </li>
            <li>
              <Link to="/check-out">Check-out</Link>
            </li>
            <li>
              <Link to="/billing">Billing</Link>
            </li>
            <li>
              <Link to="/settings">Settings</Link>
            </li>
          </ul>
        </nav>
        <div style={{ marginTop: 'auto', padding: '20px 0' }}>
          <div className="user-info" style={{ color: 'white', marginBottom: '10px', fontSize: '14px' }}>
            <strong>{username}</strong> ({role})
          </div>
          <button 
            className="logout-button" 
            onClick={handleLogout}
            style={{ width: '100%' }}
          >
            Logout
          </button>
        </div>
      </div>
      <div className="main-content">
        {children}
      </div>
    </div>
  );
};

// Protected Route wrapper
const ProtectedRoute: React.FC<{ children: React.ReactNode; isAuthenticated: boolean }> = ({ 
  children, 
  isAuthenticated 
}) => {
  if (!isAuthenticated) {
    return <Navigate to="/login" />;
  }

  return <DashboardLayout>{children}</DashboardLayout>;
};

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const { token } = getAuthData();
    setIsAuthenticated(!!token);
    setIsLoading(false);
  }, []);

  if (isLoading) {
    return (
      <div style={{ 
        display: 'flex', 
        justifyContent: 'center', 
        alignItems: 'center', 
        height: '100vh',
        fontSize: '1.5em',
        color: '#007bff'
      }}>
        Loading...
      </div>
    );
  }

  return (
    <Router>
      <Routes>
        {/* Public Route - Login */}
        <Route 
          path="/login" 
          element={!isAuthenticated ? <Login /> : <Navigate to="/dashboard" />} 
        />
        
        {/* Protected Routes */}
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute isAuthenticated={isAuthenticated}>
              <Dashboard />
            </ProtectedRoute>
          }
        />
        
        <Route
          path="/rooms"
          element={
            <ProtectedRoute isAuthenticated={isAuthenticated}>
              <Rooms />
            </ProtectedRoute>
          }
        />
        
        <Route
          path="/guests"
          element={
            <ProtectedRoute isAuthenticated={isAuthenticated}>
              <Guests />
            </ProtectedRoute>
          }
        />
        
        <Route
          path="/check-in"
          element={
            <ProtectedRoute isAuthenticated={isAuthenticated}>
              <CheckIn />
            </ProtectedRoute>
          }
        />
        
        <Route
          path="/check-out"
          element={
            <ProtectedRoute isAuthenticated={isAuthenticated}>
              <CheckOut />
            </ProtectedRoute>
          }
        />
        
        <Route
          path="/billing"
          element={
            <ProtectedRoute isAuthenticated={isAuthenticated}>
              <Billing />
            </ProtectedRoute>
          }
        />
        
        <Route
          path="/settings"
          element={
            <ProtectedRoute isAuthenticated={isAuthenticated}>
              <Settings />
            </ProtectedRoute>
          }
        />
        
        {/* Default Route */}
        <Route 
          path="/" 
          element={<Navigate to={isAuthenticated ? "/dashboard" : "/login"} />} 
        />
        
        {/* 404 - Catch all undefined routes */}
        <Route 
          path="*" 
          element={<Navigate to={isAuthenticated ? "/dashboard" : "/login"} />} 
        />
      </Routes>
    </Router>
  );
}

export default App;
