import React, { useEffect, useState } from 'react';
import { authFetch } from '../utils/auth';

const API_BASE_URL = 'http://localhost:3001/api';

interface ActiveBooking {
  booking_id: number;
  guest_name: string;
  room_number: string;
  room_type: string;
  check_in_date: string;
  expected_check_out_date: string;
  number_of_guests: number;
  advance_payment: number;
  price_per_night: number;
  nights: number;
}

const CheckOut: React.FC = () => {
  const [activeBookings, setActiveBookings] = useState<ActiveBooking[]>([]);
  const [selectedBooking, setSelectedBooking] = useState<ActiveBooking | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  
  const [checkoutData, setCheckoutData] = useState({
    actual_check_out_date: new Date().toISOString().split('T')[0],
    additional_charges: '',
    additional_charges_description: '',
    payment_method: 'Cash',
    discount: '',
    discount_reason: ''
  });

  const [billSummary, setBillSummary] = useState({
    numberOfNights: 0,
    roomCharges: 0,
    additionalCharges: 0,
    subtotal: 0,
    discount: 0,
    tax: 0,
    totalAmount: 0,
    advancePaid: 0,
    balanceDue: 0
  });

  useEffect(() => {
    fetchActiveBookings();
  }, []);

  useEffect(() => {
    if (selectedBooking) {
      calculateBill();
    }
  }, [selectedBooking, checkoutData]);

  const fetchActiveBookings = async () => {
    try {
      setLoading(true);
      const response = await authFetch(`${API_BASE_URL}/bookings/active`);
      if (response.ok) {
        const data = await response.json();
        setActiveBookings(data);
      }
    } catch (err) {
      console.error('Error fetching active bookings:', err);
    } finally {
      setLoading(false);
    }
  };

  const calculateBill = () => {
    if (!selectedBooking) return;

    const numberOfNights = selectedBooking.nights || 1;

    const checkInDate = new Date(selectedBooking.check_in_date);
    const checkOutDate = new Date(checkoutData.actual_check_out_date);
  

    const roomCharges = numberOfNights * parseFloat(String(selectedBooking.price_per_night));
    const additionalCharges = parseFloat(checkoutData.additional_charges) || 0;
    const subtotal = roomCharges + additionalCharges;
    const discount = parseFloat(checkoutData.discount) || 0;
    const tax = (subtotal - discount) * 0.12; // 12% GST
    const totalAmount = subtotal - discount + tax;
    const advancePaid = parseFloat(String(selectedBooking.advance_payment)) || 0;
    const balanceDue = totalAmount - advancePaid;

    setBillSummary({
      numberOfNights,
      roomCharges,
      additionalCharges,
      subtotal,
      discount,
      tax,
      totalAmount,
      advancePaid,
      balanceDue
    });
  };

  const handleCheckout = async () => {
    if (!selectedBooking) return;

    if (!confirm(`Confirm checkout for ${selectedBooking.guest_name}? Balance due: ₹${parseFloat(String(billSummary.balanceDue || 0)).toFixed(2)}`)) {
      return;
    }

    try {
      const response = await authFetch(`${API_BASE_URL}/bookings/${selectedBooking.booking_id}/checkout`, {
        method: 'POST',
        body: JSON.stringify({
          actual_check_out_date: checkoutData.actual_check_out_date,
          additional_charges: parseFloat(checkoutData.additional_charges) || 0,
          additional_charges_description: checkoutData.additional_charges_description || '',
          payment_method: checkoutData.payment_method,
          discount: parseFloat(checkoutData.discount) || 0,
          discount_reason: checkoutData.discount_reason || '',
          total_amount: billSummary.totalAmount,
          balance_due: billSummary.balanceDue  // ✅ FIXED: Added this line
        })
      });

      if (response.ok) {
        alert('Check-out completed successfully!');
        setSelectedBooking(null);
        setCheckoutData({
          actual_check_out_date: new Date().toISOString().split('T')[0],
          additional_charges: '',
          additional_charges_description: '',
          payment_method: 'Cash',
          discount: '',
          discount_reason: ''
        });
        fetchActiveBookings();
      } else {
        const data = await response.json();
        alert(data.message || 'Failed to complete check-out');
      }
    } catch (err) {
      alert('Error processing check-out');
      console.error(err);
    }
  };

  const filteredBookings = activeBookings.filter(booking =>
    booking.guest_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    booking.room_number.includes(searchTerm)
  );

  if (loading) return <div>Loading active bookings...</div>;

  return (
    <>
      <div className="header">
        <h1>Check-Out</h1>
      </div>

      <div className="dashboard-section">
        <h3>Active Bookings</h3>
        <input
          type="text"
          placeholder="Search by guest name or room number..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          style={{ 
            width: '100%', 
            padding: '10px', 
            marginBottom: '15px',
            border: '1px solid #ddd',
            borderRadius: '4px'
          }}
        />

        <table className="data-table">
          <thead>
            <tr>
              <th>Guest Name</th>
              <th>Room</th>
              <th>Check-in Date</th>
              <th>Expected Check-out</th>
              <th>Nights</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {filteredBookings.length === 0 ? (
              <tr>
                <td colSpan={6} style={{ textAlign: 'center' }}>
                  No active bookings found
                </td>
              </tr>
            ) : (
              filteredBookings.map((booking) => {
                const nights = Math.ceil((new Date().getTime() - new Date(booking.check_in_date).getTime()) / (1000 * 3600 * 24));
                return (
                  <tr key={booking.booking_id}>
                    <td>{booking.guest_name}</td>
                    <td>Room {booking.room_number} ({booking.room_type})</td>
                    <td>{new Date(booking.check_in_date).toLocaleDateString()}</td>
                    <td>{new Date(booking.expected_check_out_date).toLocaleDateString()}</td>
                    <td>{booking.nights || 0} night(s)</td> 
                    <td className="action-buttons">
                      <button onClick={() => setSelectedBooking(booking)}>
                        Process Check-out
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {selectedBooking && (
        <div className="dashboard-section" style={{ marginTop: '20px' }}>
          <h3>Check-Out: {selectedBooking.guest_name}</h3>
          
          <div style={{ 
            display: 'grid', 
            gridTemplateColumns: '1fr 1fr', 
            gap: '30px',
            marginTop: '20px'
          }}>
            <div>
              <h4>Booking Details</h4>
              <div style={{ marginBottom: '10px' }}>
                <strong>Room:</strong> {selectedBooking.room_number} ({selectedBooking.room_type})
              </div>
              <div style={{ marginBottom: '10px' }}>
                <strong>Check-in:</strong> {new Date(selectedBooking.check_in_date).toLocaleDateString()}
              </div>
              <div style={{ marginBottom: '10px' }}>
                <strong>Number of Guests:</strong> {selectedBooking.number_of_guests}
              </div>
              <div style={{ marginBottom: '10px' }}>
                <strong>Advance Paid:</strong> ₹{parseFloat(String(selectedBooking.advance_payment || 0)).toFixed(2)}
              </div>

              <h4 style={{ marginTop: '20px' }}>Check-Out Details</h4>
              <form style={{ marginTop: '15px' }}>
                <div className="form-group">
                  <label>Actual Check-out Date *</label>
                  <input
                    type="date"
                    value={checkoutData.actual_check_out_date}
                    onChange={(e) => setCheckoutData({...checkoutData, actual_check_out_date: e.target.value})}
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Additional Charges (₹)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={checkoutData.additional_charges}
                    onChange={(e) => setCheckoutData({...checkoutData, additional_charges: e.target.value})}
                    placeholder="0.00"
                  />
                </div>

                <div className="form-group">
                  <label>Additional Charges Description</label>
                  <textarea
                    value={checkoutData.additional_charges_description}
                    onChange={(e) => setCheckoutData({...checkoutData, additional_charges_description: e.target.value})}
                    rows={2}
                    placeholder="e.g., Mini bar, room service"
                  />
                </div>

                <div className="form-group">
                  <label>Discount (₹)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={checkoutData.discount}
                    onChange={(e) => setCheckoutData({...checkoutData, discount: e.target.value})}
                    placeholder="0.00"
                  />
                </div>

                <div className="form-group">
                  <label>Discount Reason</label>
                  <input
                    type="text"
                    value={checkoutData.discount_reason}
                    onChange={(e) => setCheckoutData({...checkoutData, discount_reason: e.target.value})}
                    placeholder="e.g., Loyalty customer"
                  />
                </div>

                <div className="form-group">
                  <label>Payment Method *</label>
                  <select
                    value={checkoutData.payment_method}
                    onChange={(e) => setCheckoutData({...checkoutData, payment_method: e.target.value})}
                    required
                  >
                    <option value="Cash">Cash</option>
                    <option value="Card">Card</option>
                    <option value="UPI">UPI</option>
                    <option value="Online">Online Transfer</option>
                  </select>
                </div>
              </form>
            </div>

            <div>
              <h4>Bill Summary</h4>
              <table className="data-table" style={{ marginTop: '15px' }}>
                <tbody>
                  <tr>
                    <td><strong>Number of Nights:</strong></td>
                    <td>{billSummary.numberOfNights}</td>
                  </tr>
                  <tr>
                    <td><strong>Room Charges:</strong></td>
                    <td>₹{parseFloat(String(billSummary.roomCharges || 0)).toFixed(2)}</td>
                  </tr>
                  <tr>
                    <td><strong>Additional Charges:</strong></td>
                    <td>₹{parseFloat(String(billSummary.additionalCharges || 0)).toFixed(2)}</td>
                  </tr>
                  <tr>
                    <td><strong>Subtotal:</strong></td>
                    <td>₹{parseFloat(String(billSummary.subtotal || 0)).toFixed(2)}</td>
                  </tr>
                  <tr>
                    <td><strong>Discount:</strong></td>
                    <td>- ₹{parseFloat(String(billSummary.discount || 0)).toFixed(2)}</td>
                  </tr>
                  <tr>
                    <td><strong>Tax (12% GST):</strong></td>
                    <td>₹{parseFloat(String(billSummary.tax || 0)).toFixed(2)}</td>
                  </tr>
                  <tr style={{ borderTop: '2px solid #333', fontWeight: 'bold', fontSize: '1.1em' }}>
                    <td><strong>Total Amount:</strong></td>
                    <td>₹{parseFloat(String(billSummary.totalAmount || 0)).toFixed(2)}</td>
                  </tr>
                  <tr>
                    <td><strong>Advance Paid:</strong></td>
                    <td>- ₹{parseFloat(String(billSummary.advancePaid || 0)).toFixed(2)}</td>
                  </tr>
                  <tr style={{ 
                    backgroundColor: billSummary.balanceDue > 0 ? '#fff3cd' : '#d4edda',
                    fontWeight: 'bold',
                    fontSize: '1.2em'
                  }}>
                    <td><strong>Balance Due:</strong></td>
                    <td>₹{parseFloat(String(billSummary.balanceDue || 0)).toFixed(2)}</td>
                  </tr>
                </tbody>
              </table>

              <div style={{ marginTop: '20px', display: 'flex', gap: '10px' }}>
                <button 
                  onClick={handleCheckout}
                  style={{ flex: 1 }}
                >
                  Complete Check-Out
                </button>
                <button 
                  onClick={() => setSelectedBooking(null)}
                  style={{ flex: 1, backgroundColor: '#6c757d' }}
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default CheckOut;
