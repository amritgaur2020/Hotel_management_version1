import React, { useState, useEffect } from 'react';
import { authFetch, getAuthData } from '../utils/auth';

const API_BASE_URL = 'http://localhost:3001/api';

const Settings: React.FC = () => {
  const { username, role } = getAuthData();
  const [activeTab, setActiveTab] = useState('hotel');
  
  const [hotelSettings, setHotelSettings] = useState({
    hotel_name: '',
    address: '',
    phone: '',
    email: '',
    tax_rate: '12',
    currency_symbol: '₹',
    check_in_time: '14:00',
    check_out_time: '12:00'
  });

  const [passwordData, setPasswordData] = useState({
    current_password: '',
    new_password: '',
    confirm_password: ''
  });

  useEffect(() => {
    fetchHotelSettings();
  }, []);

  const fetchHotelSettings = async () => {
    try {
      const response = await authFetch(`${API_BASE_URL}/settings/hotel`);
      if (response.ok) {
        const data = await response.json();
        if (data) {
          setHotelSettings(data);
        }
      }
    } catch (err) {
      console.error('Error fetching hotel settings:', err);
    }
  };

  const handleSaveHotelSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      const response = await authFetch(`${API_BASE_URL}/settings/hotel`, {
        method: 'PUT',
        body: JSON.stringify(hotelSettings)
      });

      if (response.ok) {
        alert('Hotel settings updated successfully!');
      } else {
        alert('Failed to update settings');
      }
    } catch (err) {
      alert('Error saving settings');
      console.error(err);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();

    if (passwordData.new_password !== passwordData.confirm_password) {
      alert('New passwords do not match!');
      return;
    }

    if (passwordData.new_password.length < 6) {
      alert('Password must be at least 6 characters long!');
      return;
    }

    try {
      const response = await authFetch(`${API_BASE_URL}/auth/change-password`, {
        method: 'POST',
        body: JSON.stringify({
          current_password: passwordData.current_password,
          new_password: passwordData.new_password
        })
      });

      if (response.ok) {
        alert('Password changed successfully!');
        setPasswordData({
          current_password: '',
          new_password: '',
          confirm_password: ''
        });
      } else {
        const data = await response.json();
        alert(data.message || 'Failed to change password');
      }
    } catch (err) {
      alert('Error changing password');
      console.error(err);
    }
  };

  return (
    <>
      <div className="header">
        <h1>Settings</h1>
      </div>

      {/* Tabs */}
      <div style={{ marginBottom: '20px', borderBottom: '2px solid #ddd' }}>
        <button
          onClick={() => setActiveTab('hotel')}
          style={{
            padding: '10px 20px',
            backgroundColor: activeTab === 'hotel' ? '#007bff' : 'transparent',
            color: activeTab === 'hotel' ? 'white' : '#333',
            border: 'none',
            borderBottom: activeTab === 'hotel' ? '3px solid #007bff' : 'none',
            cursor: 'pointer',
            marginRight: '10px'
          }}
        >
          Hotel Settings
        </button>
        <button
          onClick={() => setActiveTab('account')}
          style={{
            padding: '10px 20px',
            backgroundColor: activeTab === 'account' ? '#007bff' : 'transparent',
            color: activeTab === 'account' ? 'white' : '#333',
            border: 'none',
            borderBottom: activeTab === 'account' ? '3px solid #007bff' : 'none',
            cursor: 'pointer'
          }}
        >
          Account Settings
        </button>
      </div>

      {/* Hotel Settings Tab */}
      {activeTab === 'hotel' && (
        <div className="form-section">
          <h3>Hotel Information</h3>
          <form onSubmit={handleSaveHotelSettings}>
            <div className="form-group">
              <label>Hotel Name *</label>
              <input
                type="text"
                value={hotelSettings.hotel_name}
                onChange={(e) => setHotelSettings({...hotelSettings, hotel_name: e.target.value})}
                required
              />
            </div>

            <div className="form-group">
              <label>Email *</label>
              <input
                type="email"
                value={hotelSettings.email}
                onChange={(e) => setHotelSettings({...hotelSettings, email: e.target.value})}
                required
              />
            </div>

            <div className="form-group">
              <label>Phone *</label>
              <input
                type="tel"
                value={hotelSettings.phone}
                onChange={(e) => setHotelSettings({...hotelSettings, phone: e.target.value})}
                required
              />
            </div>

            <div className="form-group full-width">
              <label>Address *</label>
              <textarea
                value={hotelSettings.address}
                onChange={(e) => setHotelSettings({...hotelSettings, address: e.target.value})}
                rows={3}
                required
              />
            </div>

            <div className="form-group">
              <label>Tax Rate (%) *</label>
              <input
                type="number"
                step="0.01"
                value={hotelSettings.tax_rate}
                onChange={(e) => setHotelSettings({...hotelSettings, tax_rate: e.target.value})}
                required
              />
            </div>

            <div className="form-group">
              <label>Currency Symbol *</label>
              <input
                type="text"
                value={hotelSettings.currency_symbol}
                onChange={(e) => setHotelSettings({...hotelSettings, currency_symbol: e.target.value})}
                required
              />
            </div>

            <div className="form-group">
              <label>Check-in Time *</label>
              <input
                type="time"
                value={hotelSettings.check_in_time}
                onChange={(e) => setHotelSettings({...hotelSettings, check_in_time: e.target.value})}
                required
              />
            </div>

            <div className="form-group">
              <label>Check-out Time *</label>
              <input
                type="time"
                value={hotelSettings.check_out_time}
                onChange={(e) => setHotelSettings({...hotelSettings, check_out_time: e.target.value})}
                required
              />
            </div>

            <div className="form-group full-width">
              <button type="submit" style={{ backgroundColor: '#28a745' }}>
                Save Hotel Settings
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Account Settings Tab */}
      {activeTab === 'account' && (
        <div className="form-section">
          <h3>Account Information</h3>
          <div style={{ padding: '20px', backgroundColor: '#f8f9fa', borderRadius: '5px', marginBottom: '30px' }}>
            <p><strong>Username:</strong> {username}</p>
            <p><strong>Role:</strong> {role}</p>
          </div>

          <h3>Change Password</h3>
          <form onSubmit={handleChangePassword}>
            <div className="form-group">
              <label>Current Password *</label>
              <input
                type="password"
                value={passwordData.current_password}
                onChange={(e) => setPasswordData({...passwordData, current_password: e.target.value})}
                required
              />
            </div>

            <div className="form-group">
              <label>New Password *</label>
              <input
                type="password"
                value={passwordData.new_password}
                onChange={(e) => setPasswordData({...passwordData, new_password: e.target.value})}
                required
                minLength={6}
              />
            </div>

            <div className="form-group">
              <label>Confirm New Password *</label>
              <input
                type="password"
                value={passwordData.confirm_password}
                onChange={(e) => setPasswordData({...passwordData, confirm_password: e.target.value})}
                required
                minLength={6}
              />
            </div>

            <div className="form-group full-width">
              <button type="submit" style={{ backgroundColor: '#dc3545' }}>
                Change Password
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
};

export default Settings;
