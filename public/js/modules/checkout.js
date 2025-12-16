// public/js/modules/checkout.js

// Dependencies from utils
// Assumes showMessage, clearMessage, confirmAction, authFetch, getAuthData are available globally.

const API_BASE_URL = 'http://localhost:3000/api';

/**
 * Renders the check-out page content and sets up event listeners.
 * @param {string} role - The role of the logged-in user.
 * @param {HTMLElement} contentArea - The DOM element where content should be rendered.
 */
const renderCheckoutPageContent = async (role, contentArea) => {
    contentArea.innerHTML = `
        <div class="form-section">
            <h3>Active Bookings for Check-out</h3>
            <p id="checkout-message" class="full-width"></p>
            <table class="data-table">
                <thead>
                    <tr>
                        <th>Booking ID</th>
                        <th>Guest Name</th>
                        <th>Room No.</th>
                        <th>Check-in Date</th>
                        <th>Expected Check-out Date</th>
                        <th>Actions</th>
                    </tr>
                </thead>
                <tbody id="active-bookings-table-body">
                    <!-- Active bookings will be loaded here -->
                    <tr><td colspan="6" class="text-center">Loading active bookings...</td></tr>
                </tbody>
            </table>
        </div>
    `;
    await loadActiveBookingsForCheckout(role);
};

/**
 * Fetches and displays active bookings in the table.
 * @param {string} role - The role of the logged-in user.
 */
const loadActiveBookingsForCheckout = async (role) => {
    const activeBookingsTableBody = document.getElementById('active-bookings-table-body');
    if (!activeBookingsTableBody) return;

    activeBookingsTableBody.innerHTML = '<tr><td colspan="6" class="text-center">Loading active bookings...</td></tr>';
    clearMessage('checkout-message');

    try {
        const response = await authFetch(`${API_BASE_URL}/bookings/active-for-checkout`);
        const bookings = await response.json();

        if (response.ok) {
            activeBookingsTableBody.innerHTML = '';
            if (bookings.length === 0) {
                activeBookingsTableBody.innerHTML = '<tr><td colspan="6" class="text-center">No active bookings found.</td></tr>';
            } else {
                bookings.forEach(booking => {
                    const row = activeBookingsTableBody.insertRow();
                    row.innerHTML = `
                        <td>${booking.booking_id}</td>
                        <td>${booking.guest_name} (${booking.guest_phone})</td>
                        <td>${booking.room_number} (${booking.room_type})</td>
                        <td>${booking.check_in_date}</td>
                        <td>${booking.expected_check_out_date}</td>
                        <td class="action-buttons">
                            <button class="confirm-button" data-id="${booking.id}">Check-out</button>
                        </td>
                    `;
                });

                activeBookingsTableBody.querySelectorAll('.confirm-button').forEach(button => {
                    button.addEventListener('click', (e) => confirmAction('Confirm Check-out', 'Are you sure you want to check out this guest? This will mark the booking as completed and the room as cleaning.', () => handleCheckout(e.target.dataset.id)));
                });
            }
        } else {
            activeBookingsTableBody.innerHTML = `<tr><td colspan="6" class="text-center alert-error">${bookings.message || 'Failed to load active bookings.'}</td></tr>`;
        }
    } catch (error) {
        console.error('Error loading active bookings for checkout:', error);
        activeBookingsTableBody.innerHTML = `<tr><td colspan="6" class="text-center alert-error">An unexpected error occurred while loading active bookings.</td></tr>`;
    }
};

/**
 * Handles the check-out process for a given booking.
 * @param {string} bookingId - The ID of the booking to check out.
 */
const handleCheckout = async (bookingId) => {
    clearMessage('checkout-message');

    try {
        const response = await authFetch(`${API_BASE_URL}/bookings/${bookingId}/checkout`, {
            method: 'POST',
            body: JSON.stringify({}), // No specific body needed for this endpoint
        });

        const data = await response.json();
        const { role } = getAuthData();

        if (response.ok) {
            showMessage('checkout-message', data.message, false);
            loadActiveBookingsForCheckout(role); // Reload the list
        } else {
            showMessage('checkout-message', data.message || 'Failed to complete check-out.', true);
        }
    } catch (error) {
        console.error('Error during check-out:', error);
        showMessage('checkout-message', 'An unexpected error occurred during check-out. Please try again.', true);
    }
};