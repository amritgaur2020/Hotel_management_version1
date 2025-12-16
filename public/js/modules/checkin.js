// public/js/modules/checkin.js

// Dependencies from utils
// Assumes showMessage, clearMessage, authFetch, getAuthData are available globally.

const API_BASE_URL = 'http://localhost:3000/api';

/**
 * Renders the check-in page content and sets up event listeners.
 * @param {string} role - The role of the logged-in user.
 * @param {HTMLElement} contentArea - The DOM element where content should be rendered.
 */
const renderCheckinPageContent = async (role, contentArea) => {
    contentArea.innerHTML = `
        <div class="form-section">
            <h3>New Guest Check-in</h3>
            <form id="checkin-form">
                <div class="form-group">
                    <label for="checkin-guest">Guest:</label>
                    <select id="checkin-guest" name="guest_id" required>
                        <option value="">Select Guest</option>
                    </select>
                </div>
                <div class="form-group">
                    <label for="checkin-room">Room:</label>
                    <select id="checkin-room" name="room_id" required>
                        <option value="">Select Room</option>
                    </select>
                </div>
                <div class="form-group">
                    <label for="checkin-date">Check-in Date:</label>
                    <input type="date" id="checkin-date" name="check_in_date" required>
                </div>
                <div class="form-group">
                    <label for="expected-checkout-date">Expected Check-out Date:</label>
                    <input type="date" id="expected-checkout-date" name="expected_check_out_date" required>
                </div>
                <div class="form-group">
                    <label for="number-of-guests">Number of Guests:</label>
                    <input type="number" id="number-of-guests" name="number_of_guests" required min="1">
                </div>
                <div class="form-group">
                    <label for="advance-payment">Advance Payment (₹):</label>
                    <input type="number" id="advance-payment" name="advance_payment" min="0" step="0.01" value="0">
                </div>
                <button type="submit" class="full-width">Complete Check-in</button>
                <p id="checkin-message" class="full-width"></p>
            </form>
        </div>
    `;

    await loadCheckinFormOptions();

    const checkinForm = document.getElementById('checkin-form');
    if (checkinForm) {
        checkinForm.addEventListener('submit', handleCheckin);
    }
};

/**
 * Loads available rooms and guests into the check-in form dropdowns.
 */
const loadCheckinFormOptions = async () => {
    const guestSelect = document.getElementById('checkin-guest');
    const roomSelect = document.getElementById('checkin-room');

    // Set today's date as default for check-in
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('checkin-date').value = today;
    document.getElementById('checkin-date').min = today; // Prevent past dates

    // Set tomorrow's date as default for expected check-out
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    document.getElementById('expected-checkout-date').value = tomorrow.toISOString().split('T')[0];
    document.getElementById('expected-checkout-date').min = tomorrow.toISOString().split('T')[0]; // Prevent past dates

    guestSelect.innerHTML = '<option value="">Loading Guests...</option>';
    roomSelect.innerHTML = '<option value="">Loading Rooms...</option>';

    try {
        const [guestsResponse, roomsResponse] = await Promise.all([
            authFetch(`${API_BASE_URL}/guests`),
            authFetch(`${API_BASE_URL}/bookings/available-rooms`) // Use the new endpoint
        ]);

        const guests = await guestsResponse.json();
        const rooms = await roomsResponse.json();

        // Populate guests
        guestSelect.innerHTML = '<option value="">Select Guest</option>';
        if (guestsResponse.ok && guests.length > 0) {
            guests.forEach(guest => {
                const option = document.createElement('option');
                option.value = guest.id;
                option.textContent = `${guest.full_name} (${guest.phone_number})`;
                guestSelect.appendChild(option);
            });
        } else {
            guestSelect.innerHTML = '<option value="">No Guests Available</option>';
            showMessage('checkin-message', guests.message || 'Failed to load guests.', true);
        }

        // Populate rooms
        roomSelect.innerHTML = '<option value="">Select Room</option>';
        if (roomsResponse.ok && rooms.length > 0) {
            rooms.forEach(room => {
                const option = document.createElement('option');
                option.value = room.id;
                option.textContent = `${room.room_number} (${room.room_type} - ₹${room.base_price.toFixed(2)})`;
                roomSelect.appendChild(option);
            });
        } else {
            roomSelect.innerHTML = '<option value="">No Available Rooms</option>';
            showMessage('checkin-message', rooms.message || 'Failed to load available rooms.', true);
        }

    } catch (error) {
        console.error('Error loading check-in form options:', error);
        showMessage('checkin-message', 'An unexpected error occurred while loading form options.', true);
        guestSelect.innerHTML = '<option value="">Error loading guests</option>';
        roomSelect.innerHTML = '<option value="">Error loading rooms</option>';
    }
};

/**
 * Handles the submission of the check-in form.
 * @param {Event} e - The form submission event.
 */
const handleCheckin = async (e) => {
    e.preventDefault();
    clearMessage('checkin-message');

    const formData = new FormData(e.target);
    const bookingData = Object.fromEntries(formData.entries());

    // Convert to numbers
    bookingData.room_id = parseInt(bookingData.room_id);
    bookingData.guest_id = parseInt(bookingData.guest_id);
    bookingData.number_of_guests = parseInt(bookingData.number_of_guests);
    bookingData.advance_payment = parseFloat(bookingData.advance_payment);

    try {
        const response = await authFetch(`${API_BASE_URL}/bookings`, {
            method: 'POST',
            body: JSON.stringify(bookingData),
        });

        const data = await response.json();

        if (response.ok) {
            showMessage('checkin-message', `Check-in successful! Booking ID: ${data.generatedBookingId}`, false);
            e.target.reset();
            loadCheckinFormOptions(); // Reload options to reflect room status change
        } else {
            showMessage('checkin-message', data.message || 'Failed to complete check-in.', true);
        }
    } catch (error) {
        console.error('Error during check-in:', error);
        showMessage('checkin-message', 'An unexpected error occurred during check-in. Please try again.', true);
    }
};