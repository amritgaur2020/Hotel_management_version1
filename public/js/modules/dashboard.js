// public/js/modules/dashboard.js

// Dependencies from utils
// Assumes authFetch, getAuthData are available globally.

const API_BASE_URL = 'http://localhost:3000/api';

/**
 * Renders the dashboard page content.
 * @param {string} role - The role of the logged-in user.
 * @param {HTMLElement} contentArea - The DOM element where content should be rendered.
 */
const renderDashboardPageContent = async (role, contentArea) => {
    contentArea.innerHTML = `
        <div class="dashboard-grid">
            <div class="dashboard-card">
                <h4>Today's Check-ins</h4>
                <p class="value" id="today-checkins">0</p>
            </div>
            <div class="dashboard-card">
                <h4>Today's Check-outs</h4>
                <p class="value" id="today-checkouts">0</p>
            </div>
            <div class="dashboard-card">
                <h4>Available Rooms</h4>
                <p class="value" id="available-rooms">0</p>
            </div>
            <div class="dashboard-card">
                <h4>Occupied Rooms</h4>
                <p class="value" id="occupied-rooms">0</p>
            </div>
            <div class="dashboard-card revenue">
                <h4>Total Revenue Today</h4>
                <p class="value" id="total-revenue-today">₹ 0.00</p>
            </div>
        </div>
        <div class="dashboard-section">
            <h3>Upcoming Bookings (Next 7 Days)</h3>
            <table class="data-table">
                <thead>
                    <tr>
                        <th>Booking ID</th>
                        <th>Guest Name</th>
                        <th>Room No.</th>
                        <th>Check-in Date</th>
                        <th>Expected Check-out Date</th>
                    </tr>
                </thead>
                <tbody id="upcoming-bookings-table-body">
                    <tr><td colspan="5" class="text-center">Loading upcoming bookings...</td></tr>
                </tbody>
            </table>
        </div>
    `;
    await loadDashboardData();
};

/**
 * Fetches and displays dashboard summary and upcoming bookings.
 */
const loadDashboardData = async () => {
    try {
        // Fetch summary data
        const summaryResponse = await authFetch(`${API_BASE_URL}/dashboard/summary`);
        const summaryData = await summaryResponse.json();

        if (summaryResponse.ok) {
            document.getElementById('today-checkins').textContent = summaryData.todayCheckins;
            document.getElementById('today-checkouts').textContent = summaryData.todayCheckouts;
            document.getElementById('available-rooms').textContent = summaryData.availableRooms;
            document.getElementById('occupied-rooms').textContent = summaryData.occupiedRooms;

            // Fetch currency symbol from settings
            const settingsResponse = await authFetch(`${API_BASE_URL}/settings`);
            const settings = await settingsResponse.json();
            const currencySymbol = settings.currency_symbol || '₹';

            document.getElementById('total-revenue-today').textContent = `${currencySymbol} ${summaryData.totalRevenueToday}`;
        } else {
            console.error('Failed to load dashboard summary:', summaryData.message);
            // Optionally display an error message on the dashboard
        }

        // Fetch upcoming bookings
        const upcomingBookingsResponse = await authFetch(`${API_BASE_URL}/dashboard/upcoming-bookings`);
        const upcomingBookings = await upcomingBookingsResponse.json();
        const upcomingBookingsTableBody = document.getElementById('upcoming-bookings-table-body');

        if (upcomingBookingsResponse.ok) {
            upcomingBookingsTableBody.innerHTML = '';
            if (upcomingBookings.length === 0) {
                upcomingBookingsTableBody.innerHTML = '<tr><td colspan="5" class="text-center">No upcoming bookings in the next 7 days.</td></tr>';
            } else {
                upcomingBookings.forEach(booking => {
                    const row = upcomingBookingsTableBody.insertRow();
                    row.innerHTML = `
                        <td>${booking.booking_id}</td>
                        <td>${booking.guest_name}</td>
                        <td>${booking.room_number} (${booking.room_type})</td>
                        <td>${booking.check_in_date}</td>
                        <td>${booking.expected_check_out_date}</td>
                    `;
                });
            }
        } else {
            console.error('Failed to load upcoming bookings:', upcomingBookings.message);
            upcomingBookingsTableBody.innerHTML = `<tr><td colspan="5" class="text-center alert-error">${upcomingBookings.message || 'Failed to load upcoming bookings.'}</td></tr>`;
        }

    } catch (error) {
        console.error('Error loading dashboard data:', error);
        // Display a general error message if something unexpected happens
        document.getElementById('today-checkins').textContent = 'Error';
        document.getElementById('today-checkouts').textContent = 'Error';
        document.getElementById('available-rooms').textContent = 'Error';
        document.getElementById('occupied-rooms').textContent = 'Error';
        document.getElementById('total-revenue-today').textContent = 'Error';
        document.getElementById('upcoming-bookings-table-body').innerHTML = `<tr><td colspan="5" class="text-center alert-error">An unexpected error occurred while loading dashboard data.</td></tr>`;
    }
};