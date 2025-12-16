import React, { useEffect, useState } from 'react';
import { authFetch } from '../utils/auth';

const API_BASE_URL = 'http://localhost:3001/api';

interface Guest {
  guest_id: number;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  address?: string;
  id_proof_type?: string;
  id_proof_number?: string;
  created_at?: string;
}

const Guests: React.FC = () => {
  const [guests, setGuests] = useState<Guest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [editingGuest, setEditingGuest] = useState<Guest | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  
  const [formData, setFormData] = useState({
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    address: '',
    id_proof_type: 'Passport',
    id_proof_number: ''
  });

  useEffect(() => {
    fetchGuests();
  }, []);

  const fetchGuests = async () => {
    try {
      setLoading(true);
      const response = await authFetch(`${API_BASE_URL}/guests`);
      if (response.ok) {
        const data = await response.json();
        setGuests(data);
      } else {
        setError('Failed to fetch guests');
      }
    } catch (err) {
      setError('Error loading guests');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      const url = editingGuest 
        ? `${API_BASE_URL}/guests/${editingGuest.guest_id}`
        : `${API_BASE_URL}/guests`;
      
      const method = editingGuest ? 'PUT' : 'POST';
      
      const response = await authFetch(url, {
        method,
        body: JSON.stringify(formData)
      });

      if (response.ok) {
        fetchGuests();
        resetForm();
        setShowForm(false);
        alert(editingGuest ? 'Guest updated successfully!' : 'Guest added successfully!');
      } else {
        const data = await response.json();
        alert(data.message || 'Failed to save guest');
      }
    } catch (err) {
      alert('Error saving guest');
      console.error(err);
    }
  };

  const handleEdit = (guest: Guest) => {
    setEditingGuest(guest);
    setFormData({
      first_name: guest.first_name,
      last_name: guest.last_name,
      email: guest.email,
      phone: guest.phone,
      address: guest.address || '',
      id_proof_type: guest.id_proof_type || 'Passport',
      id_proof_number: guest.id_proof_number || ''
    });
    setShowForm(true);
  };

  const handleDelete = async (guestId: number) => {
    if (!confirm('Are you sure you want to delete this guest?')) return;
    
    try {
      const response = await authFetch(`${API_BASE_URL}/guests/${guestId}`, {
        method: 'DELETE'
      });

      if (response.ok) {
        fetchGuests();
        alert('Guest deleted successfully!');
      } else {
        const data = await response.json();
        alert(data.message || 'Failed to delete guest');
      }
    } catch (err) {
      alert('Error deleting guest');
      console.error(err);
    }
  };

  const resetForm = () => {
    setFormData({
      first_name: '',
      last_name: '',
      email: '',
      phone: '',
      address: '',
      id_proof_type: 'Passport',
      id_proof_number: ''
    });
    setEditingGuest(null);
  };

  const handleCancel = () => {
    resetForm();
    setShowForm(false);
  };

  const filteredGuests = guests.filter(guest => 
    guest.first_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    guest.last_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    guest.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
    guest.phone.includes(searchTerm)
  );

  if (loading) return <div>Loading guests...</div>;
  if (error) return <div className="error-message">{error}</div>;

  return (
    <>
      <div className="header">
        <h1>Guest Management</h1>
        <button onClick={() => setShowForm(true)}>+ Add New Guest</button>
      </div>

      {showForm && (
        <div className="form-section">
          <h3>{editingGuest ? 'Edit Guest' : 'Add New Guest'}</h3>
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label>First Name *</label>
              <input
                type="text"
                value={formData.first_name}
                onChange={(e) => setFormData({...formData, first_name: e.target.value})}
                required
              />
            </div>

            <div className="form-group">
              <label>Last Name *</label>
              <input
                type="text"
                value={formData.last_name}
                onChange={(e) => setFormData({...formData, last_name: e.target.value})}
                required
              />
            </div>

            <div className="form-group">
              <label>Email *</label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({...formData, email: e.target.value})}
                required
              />
            </div>

            <div className="form-group">
              <label>Phone *</label>
              <input
                type="tel"
                value={formData.phone}
                onChange={(e) => setFormData({...formData, phone: e.target.value})}
                required
              />
            </div>

            <div className="form-group">
              <label>ID Proof Type</label>
              <select
                value={formData.id_proof_type}
                onChange={(e) => setFormData({...formData, id_proof_type: e.target.value})}
              >
                <option value="Passport">Passport</option>
                <option value="Driving License">Driving License</option>
                <option value="Aadhar Card">Aadhar Card</option>
                <option value="Voter ID">Voter ID</option>
              </select>
            </div>

            <div className="form-group">
              <label>ID Proof Number</label>
              <input
                type="text"
                value={formData.id_proof_number}
                onChange={(e) => setFormData({...formData, id_proof_number: e.target.value})}
              />
            </div>

            <div className="form-group full-width">
              <label>Address</label>
              <textarea
                value={formData.address}
                onChange={(e) => setFormData({...formData, address: e.target.value})}
                rows={3}
              />
            </div>

            <div className="form-group full-width" style={{ display: 'flex', gap: '10px' }}>
              <button type="submit">
                {editingGuest ? 'Update Guest' : 'Add Guest'}
              </button>
              <button type="button" onClick={handleCancel} style={{ backgroundColor: '#6c757d' }}>
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="dashboard-section">
        <div style={{ marginBottom: '20px' }}>
          <input
            type="text"
            placeholder="Search guests by name, email, or phone..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{ padding: '10px', width: '100%', maxWidth: '400px' }}
          />
        </div>

        <h3>All Guests ({filteredGuests.length})</h3>
        <table className="data-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Phone</th>
              <th>ID Proof</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredGuests.length === 0 ? (
              <tr>
                <td colSpan={5} style={{ textAlign: 'center' }}>
                  {searchTerm ? 'No guests found matching your search.' : 'No guests found. Add your first guest!'}
                </td>
              </tr>
            ) : (
              filteredGuests.map((guest) => (
                <tr key={guest.guest_id}>
                  <td>{guest.first_name} {guest.last_name}</td>
                  <td>{guest.email}</td>
                  <td>{guest.phone}</td>
                  <td>{guest.id_proof_type}: {guest.id_proof_number}</td>
                  <td className="action-buttons">
                    <button 
                      className="edit-button" 
                      onClick={() => handleEdit(guest)}
                    >
                      Edit
                    </button>
                    <button 
                      className="delete-button" 
                      onClick={() => handleDelete(guest.guest_id)}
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

export default Guests;
