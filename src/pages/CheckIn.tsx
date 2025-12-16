import React, { useEffect, useState } from 'react';
import { authFetch } from '../utils/auth';

const API_BASE_URL = 'http://localhost:3001/api';

interface Room {
  room_id: number;
  room_number: string;
  room_type: string;
  price_per_night: number;
}

interface Guest {
  guest_id: number;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
}

const CheckIn: React.FC = () => {
  const [availableRooms, setAvailableRooms] = useState<Room[]>([]);
  const [guests, setGuests] = useState<Guest[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedGuest, setSelectedGuest] = useState<Guest | null>(null);
  const [searchGuest, setSearchGuest] = useState('');
  const [showNewGuestForm, setShowNewGuestForm] = useState(false);
  
  const [formData, setFormData] = useState({
    guest_id: '',
    room_id: '',
    check_in_date: new Date().toISOString().split('T')[0],
    expected_check_out_date: '',
    number_of_guests: '1',
    advance_payment: '',
    special_requests: ''
  });

  const [newGuestData, setNewGuestData] = useState({
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    address: '',
    id_proof_type: 'Passport',
    id_proof_number: ''
  });

  useEffect(() => {
    fetchAvailableRooms();
    fetchGuests();
  }, []);

  const fetchAvailableRooms = async () => {
    try {
      const response = await authFetch(`${API_BASE_URL}/rooms?status=Available`);
      if (response.ok) {
        const data = await response.json();
        setAvailableRooms(data);
      }
    } catch (err) {
      console.error('Error fetching rooms:', err);
    }
  };

  const fetchGuests = async () => {
    try {
      const response = await authFetch(`${API_BASE_URL}/guests`);
      if (response.ok) {
        const data = await response.json();
        setGuests(data);
      }
    } catch (err) {
      console.error('Error fetching guests:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateNewGuest = async () => {
    try {
      const response = await authFetch(`${API_BASE_URL}/guests`, {
        method: 'POST',
        body: JSON.stringify(newGuestData)
      });

      if (response.ok) {
        const newGuest = await response.json();
        await fetchGuests();
        setFormData({...formData, guest_id: newGuest.guest_id.toString()});
        setSelectedGuest(newGuest);
        setShowNewGuestForm(false);
        alert('Guest added successfully!');
      } else {
        const data = await response.json();
        alert(data.message || 'Failed to add guest');
      }
    } catch (err) {
      alert('Error adding guest');
      console.error(err);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.guest_id || !formData.room_id) {
      alert('Please select both guest and room');
      return;
    }

    try {
      const response = await authFetch(`${API_BASE_URL}/bookings/check-in`, {
        method: 'POST',
        body: JSON.stringify({
          ...formData,
          guest_id: parseInt(formData.guest_id),
          room_id: parseInt(formData.room_id),
          number_of_guests: parseInt(formData.number_of_guests),
          advance_payment: parseFloat(formData.advance_payment) || 0
        })
      });

      if (response.ok) {
        alert('Check-in successful!');
        resetForm();
        fetchAvailableRooms();
      } else {
        const data = await response.json();
        alert(data.message || 'Check-in failed');
      }
    } catch (err) {
      alert('Error during check-in');
      console.error(err);
    }
  };

  const resetForm = () => {
    setFormData({
      guest_id: '',
      room_id: '',
      check_in_date: new Date().toISOString().split('T')[0],
      expected_check_out_date: '',
      number_of_guests: '1',
      advance_payment: '',
      special_requests: ''
    });
    setSelectedGuest(null);
    setSearchGuest('');
  };

  const filteredGuests = guests.filter(guest => 
    guest.first_name.toLowerCase().includes(searchGuest.toLowerCase()) ||
    guest.last_name.toLowerCase().includes(searchGuest.toLowerCase()) ||
    guest.phone.includes(searchGuest) ||
    guest.email.toLowerCase().includes(searchGuest.toLowerCase())
  );

  if (loading) return <div>Loading...</div>;

  return (
    <>
      <div className="header">
        <h1>Check-in</h1>
      </div>

      <div className="form-section">
        <h3>New Check-in</h3>
        <form onSubmit={handleSubmit}>
          {/* Guest Selection */}
          <div className="form-group full-width">
            <label>Select Guest *</label>
            {!selectedGuest ? (
              <>
                <input
                  type="text"
                  placeholder="Search guest by name, phone, or email..."
                  value={searchGuest}
                  onChange={(e) => setSearchGuest(e.target.value)}
                  style={{ marginBottom: '10px' }}
                />
                {searchGuest && (
                  <div style={{ 
                    maxHeight: '200px', 
                    overflowY: 'auto', 
                    border: '1px solid #ddd', 
                    borderRadius: '5px',
                    marginBottom: '10px'
                  }}>
                    {filteredGuests.map(guest => (
                      <div
                        key={guest.guest_id}
                        onClick={() => {
                          setSelectedGuest(guest);
                          setFormData({...formData, guest_id: guest.guest_id.toString()});
                          setSearchGuest('');
                        }}
                        style={{
                          padding: '10px',
                          cursor: 'pointer',
                          borderBottom: '1px solid #eee'
                        }}
                        onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#f5f5f5'}
                        onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'white'}
                      >
                        <strong>{guest.first_name} {guest.last_name}</strong><br />
                        {guest.email} | {guest.phone}
                      </div>
                    ))}
                  </div>
                )}
                <button 
                  type="button" 
                  onClick={() => setShowNewGuestForm(!showNewGuestForm)}
                  style={{ backgroundColor: '#28a745' }}
                >
                  + Add New Guest
                </button>
              </>
            ) : (
              <div style={{ 
                padding: '15px', 
                backgroundColor: '#e7f3ff', 
                borderRadius: '5px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center'
              }}>
                <div>
                  <strong>{selectedGuest.first_name} {selectedGuest.last_name}</strong><br />
                  {selectedGuest.email} | {selectedGuest.phone}
                </div>
                <button 
                  type="button"
                  onClick={() => {
                    setSelectedGuest(null);
                    setFormData({...formData, guest_id: ''});
                  }}
                  style={{ backgroundColor: '#dc3545' }}
                >
                  Change Guest
                </button>
              </div>
            )}
          </div>

          {/* New Guest Form */}
          {showNewGuestForm && (
            <div style={{ 
              padding: '20px', 
              backgroundColor: '#f8f9fa', 
              borderRadius: '5px', 
              marginBottom: '20px',
              gridColumn: '1 / -1'
            }}>
              <h4>New Guest Details</h4>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
                <div className="form-group">
                  <label>First Name *</label>
                  <input
                    type="text"
                    value={newGuestData.first_name}
                    onChange={(e) => setNewGuestData({...newGuestData, first_name: e.target.value})}
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Last Name *</label>
                  <input
                    type="text"
                    value={newGuestData.last_name}
                    onChange={(e) => setNewGuestData({...newGuestData, last_name: e.target.value})}
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Email *</label>
                  <input
                    type="email"
                    value={newGuestData.email}
                    onChange={(e) => setNewGuestData({...newGuestData, email: e.target.value})}
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Phone *</label>
                  <input
                    type="tel"
                    value={newGuestData.phone}
                    onChange={(e) => setNewGuestData({...newGuestData, phone: e.target.value})}
                    required
                  />
                </div>
                <div className="form-group">
                  <label>ID Proof Type</label>
                  <select
                    value={newGuestData.id_proof_type}
                    onChange={(e) => setNewGuestData({...newGuestData, id_proof_type: e.target.value})}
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
                    value={newGuestData.id_proof_number}
                    onChange={(e) => setNewGuestData({...newGuestData, id_proof_number: e.target.value})}
                  />
                </div>
              </div>
              <button 
                type="button" 
                onClick={handleCreateNewGuest}
                style={{ marginTop: '10px', backgroundColor: '#28a745' }}
              >
                Create Guest
              </button>
            </div>
          )}

          {/* Room Selection */}
          <div className="form-group">
            <label>Select Room *</label>
            <select
              value={formData.room_id}
              onChange={(e) => setFormData({...formData, room_id: e.target.value})}
              required
            >
              <option value="">-- Select Room --</option>
              {availableRooms.map(room => (
                <option key={room.room_id} value={room.room_id}>
                  Room {room.room_number} - {room.room_type} (₹{room.price_per_night}/night)
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label>Check-in Date *</label>
            <input
              type="date"
              value={formData.check_in_date}
              onChange={(e) => setFormData({...formData, check_in_date: e.target.value})}
              required
            />
          </div>

          <div className="form-group">
            <label>Expected Check-out Date *</label>
            <input
              type="date"
              value={formData.expected_check_out_date}
              onChange={(e) => setFormData({...formData, expected_check_out_date: e.target.value})}
              min={formData.check_in_date}
              required
            />
          </div>

          <div className="form-group">
            <label>Number of Guests *</label>
            <input
              type="number"
              min="1"
              value={formData.number_of_guests}
              onChange={(e) => setFormData({...formData, number_of_guests: e.target.value})}
              required
            />
          </div>

          <div className="form-group">
            <label>Advance Payment</label>
            <input
              type="number"
              step="0.01"
              value={formData.advance_payment}
              onChange={(e) => setFormData({...formData, advance_payment: e.target.value})}
              placeholder="0.00"
            />
          </div>

          <div className="form-group full-width">
            <label>Special Requests</label>
            <textarea
              value={formData.special_requests}
              onChange={(e) => setFormData({...formData, special_requests: e.target.value})}
              rows={3}
              placeholder="Any special requirements..."
            />
          </div>

          <div className="form-group full-width">
            <button type="submit" style={{ backgroundColor: '#007bff' }}>
              Complete Check-in
            </button>
          </div>
        </form>
      </div>
    </>
  );
};

export default CheckIn;
