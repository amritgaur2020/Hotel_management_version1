import React, { useEffect, useState } from 'react';
import { API_BASE_URL, authFetch } from '../utils/auth';

interface DashboardSummary {
  todayCheckIns: number;
  todayCheckOuts: number;
  availableRooms: number;
  occupiedRooms: number;
  todayRevenue: number;
}

interface UpcomingBooking {
  booking_id: number;
  check_in_date: string;
  expected_check_out_date: string;
  guest_name: string;
  room_number: string;
  room_type: string;
}

const Dashboard: React.FC = () => {
  const [summary, setSummary] = useState<DashboardSummary>({
    todayCheckIns: 0,
    todayCheckOuts: 0,
    availableRooms: 0,
    occupiedRooms: 0,
    todayRevenue: 0
  });
  
  const [upcomingBookings, setUpcomingBookings] = useState<UpcomingBooking[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        setLoading(true);
        const [summaryRes, bookingsRes] = await Promise.all([
          authFetch(`${API_BASE_URL}/dashboard/summary`),
          authFetch(`${API_BASE_URL}/dashboard/upcoming-bookings`)
        ]);
        
        if (summaryRes.ok) {
          const summaryData = await summaryRes.json();
          console.log('📊 Dashboard summary received:', summaryData);
          setSummary(summaryData);
        }
        
        if (bookingsRes.ok) {
          const bookingsData = await bookingsRes.json();
          console.log('📅 Upcoming bookings received:', bookingsData);
          setUpcomingBookings(bookingsData);
        }
      } catch (error) {
        console.error('❌ Error fetching dashboard data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  return (
    <div className="dashboard">
      <div className="header">
        <h1>Dashboard</h1>
        <div className="header-date">
          {new Date().toLocaleDateString('en-US', { 
            weekday: 'long', 
            year: 'numeric', 
            month: 'long', 
            day: 'numeric' 
          })}
        </div>
      </div>

      {/* Dashboard Stats Cards */}
      <div className="dashboard-stats">
        <div className="stat-card">
          <h3>Today's Check-ins</h3>
          <div className="stat-value">{summary.todayCheckIns}</div>
        </div>
        <div className="stat-card">
          <h3>Today's Check-outs</h3>
          <div className="stat-value">{summary.todayCheckOuts}</div>
        </div>
        <div className="stat-card">
          <h3>Available Rooms</h3>
          <div className="stat-value">{summary.availableRooms}</div>
        </div>
        <div className="stat-card">
          <h3>Occupied Rooms</h3>
          <div className="stat-value">{summary.occupiedRooms}</div>
        </div>
        <div className="stat-card">
          <h3>Today's Revenue</h3>
          <div className="stat-value">₹{summary.todayRevenue.toFixed(2)}</div>
        </div>
      </div>

      {/* Upcoming Bookings Section */}
      <div className="dashboard-section">
        <h3>Upcoming Bookings (Next 7 Days)</h3>
        {loading ? (
          <p>Loading...</p>
        ) : upcomingBookings.length > 0 ? (
          <table className="data-table">
            <thead>
              <tr>
                <th>Guest Name</th>
                <th>Room</th>
                <th>Check-in Date</th>
                <th>Check-out Date</th>
              </tr>
            </thead>
            <tbody>
              {upcomingBookings.map((booking) => (
                <tr key={booking.booking_id}>
                  <td>{booking.guest_name}</td>
                  <td>Room {booking.room_number} ({booking.room_type})</td>
                  <td>{new Date(booking.check_in_date).toLocaleDateString()}</td>
                  <td>{new Date(booking.expected_check_out_date).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p>No upcoming bookings in the next 7 days.</p>
        )}
      </div>
    </div>
  );
};

export default Dashboard;
