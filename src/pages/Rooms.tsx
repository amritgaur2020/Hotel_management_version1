import React, { useEffect, useState } from 'react';
import { authFetch } from '../utils/auth';

const API_BASE_URL = 'http://localhost:3001/api';

interface Room {
  room_id: number;
  room_number: string;
  room_type: string;
  price_per_night: number;
  status: 'Available' | 'Occupied' | 'Maintenance';
  max_occupancy: number;
  description?: string;
}

const Rooms: React.FC = () => {
  const [rooms, setRooms] = useState<Room[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [editingRoom, setEditingRoom] = useState<Room | null>(null);
  
  // Form state
  const [formData, setFormData] = useState({
    room_number: '',
    room_type: 'Single',
    price_per_night: '',
    status: 'Available',
    max_occupancy: '1',
    description: ''
  });

  useEffect(() => {
    fetchRooms();
  }, []);

  const fetchRooms = async () => {
    try {
      setLoading(true);
      const response = await authFetch(`${API_BASE_URL}/rooms`);
      if (response.ok) {
        const data = await response.json();
        setRooms(data);
      } else {
        setError('Failed to fetch rooms');
      }
    } catch (err) {
      setError('Error loading rooms');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      const url = editingRoom 
        ? `${API_BASE_URL}/rooms/${editingRoom.room_id}`
        : `${API_BASE_URL}/rooms`;
      
      const method = editingRoom ? 'PUT' : 'POST';
      
      const response = await authFetch(url, {
        method,
        body: JSON.stringify({
          ...formData,
          price_per_night: parseFloat(formData.price_per_night),
          max_occupancy: parseInt(formData.max_occupancy)
        })
      });

      if (response.ok) {
        fetchRooms();
        resetForm();
        setShowForm(false);
      } else {
        const data = await response.json();
        alert(data.message || 'Failed to save room');
      }
    } catch (err) {
      alert('Error saving room');
      console.error(err);
    }
  };

  const handleEdit = (room: Room) => {
    setEditingRoom(room);
    setFormData({
      room_number: room.room_number,
      room_type: room.room_type,
      price_per_night: room.price_per_night.toString(),
      status: room.status,
      max_occupancy: room.max_occupancy.toString(),
      description: room.description || ''
    });
    setShowForm(true);
  };

  const handleDelete = async (roomId: number) => {
    if (!confirm('Are you sure you want to delete this room?')) return;
    
    try {
      const response = await authFetch(`${API_BASE_URL}/rooms/${roomId}`, {
        method: 'DELETE'
      });

      if (response.ok) {
        fetchRooms();
      } else {
        const data = await response.json();
        alert(data.message || 'Failed to delete room');
      }
    } catch (err) {
      alert('Error deleting room');
      console.error(err);
    }
  };

  const resetForm = () => {
    setFormData({
      room_number: '',
      room_type: 'Single',
      price_per_night: '',
      status: 'Available',
      max_occupancy: '1',
      description: ''
    });
    setEditingRoom(null);
  };

  const handleCancel = () => {
    resetForm();
    setShowForm(false);
  };

  if (loading) return <div>Loading rooms...</div>;
  if (error) return <div className="error-message">{error}</div>;

  return (
    <>
      <div className="header">
        <h1>Room Management</h1>
        <button onClick={() => setShowForm(true)}>+ Add New Room</button>
      </div>

      {showForm && (
        <div className="form-section">
          <h3>{editingRoom ? 'Edit Room' : 'Add New Room'}</h3>
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label>Room Number *</label>
              <input
                type="text"
                value={formData.room_number}
                onChange={(e) => setFormData({...formData, room_number: e.target.value})}
                required
              />
            </div>

            <div className="form-group">
              <label>Room Type *</label>
              <select
                value={formData.room_type}
                onChange={(e) => setFormData({...formData, room_type: e.target.value})}
                required
              >
                <option value="Single">Single</option>
                <option value="Double">Double</option>
                <option value="Suite">Suite</option>
                <option value="Deluxe">Deluxe</option>
              </select>
            </div>

            <div className="form-group">
              <label>Price per Night *</label>
              <input
                type="number"
                step="0.01"
                value={formData.price_per_night}
                onChange={(e) => setFormData({...formData, price_per_night: e.target.value})}
                required
              />
            </div>

            <div className="form-group">
              <label>Max Occupancy *</label>
              <input
                type="number"
                value={formData.max_occupancy}
                onChange={(e) => setFormData({...formData, max_occupancy: e.target.value})}
                required
              />
            </div>

            <div className="form-group">
              <label>Status *</label>
              <select
                value={formData.status}
                onChange={(e) => setFormData({...formData, status: e.target.value})}
                required
              >
                <option value="Available">Available</option>
                <option value="Occupied">Occupied</option>
                <option value="Maintenance">Maintenance</option>
              </select>
            </div>

            <div className="form-group full-width">
              <label>Description</label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({...formData, description: e.target.value})}
                rows={3}
              />
            </div>

            <div className="form-group full-width" style={{ display: 'flex', gap: '10px' }}>
              <button type="submit">
                {editingRoom ? 'Update Room' : 'Add Room'}
              </button>
              <button type="button" onClick={handleCancel} style={{ backgroundColor: '#6c757d' }}>
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="dashboard-section">
        <h3>All Rooms ({rooms.length})</h3>
        <table className="data-table">
          <thead>
            <tr>
              <th>Room Number</th>
              <th>Type</th>
              <th>Price/Night</th>
              <th>Max Occupancy</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {rooms.length === 0 ? (
              <tr>
                <td colSpan={6} style={{ textAlign: 'center' }}>
                  No rooms found. Add your first room!
                </td>
              </tr>
            ) : (
              rooms.map((room) => (
                <tr key={room.room_id}>
                  <td>{room.room_number}</td>
                  <td>{room.room_type}</td>
                  <td>₹{parseFloat(String(room.price_per_night || 0)).toFixed(2)}</td>
                  <td>{room.max_occupancy}</td>
                  <td>
                    <span style={{ 
                      padding: '4px 8px', 
                      borderRadius: '4px',
                      backgroundColor: room.status === 'Available' ? '#d4edda' : 
                                      room.status === 'Occupied' ? '#f8d7da' : '#fff3cd',
                      color: room.status === 'Available' ? '#155724' : 
                             room.status === 'Occupied' ? '#721c24' : '#856404'
                    }}>
                      {room.status}
                    </span>
                  </td>
                  <td className="action-buttons">
                    <button 
                      className="edit-button" 
                      onClick={() => handleEdit(room)}
                    >
                      Edit
                    </button>
                    <button 
                      className="delete-button" 
                      onClick={() => handleDelete(room.room_id)}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </>
  );
};

export default Rooms;
