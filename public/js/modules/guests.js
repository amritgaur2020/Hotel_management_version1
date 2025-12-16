// public/js/modules/guests.js

// Dependencies from utils
// Assumes showMessage, clearMessage, confirmAction, authFetch, getAuthData are available globally.

const API_BASE_URL = 'http://localhost:3000/api';

/**
 * Renders the guest management page content and sets up event listeners.
 * @param {string} role - The role of the logged-in user.
 * @param {HTMLElement} contentArea - The DOM element where content should be rendered.
 */
const renderGuestManagementPageContent = async (role, contentArea) => {
    contentArea.innerHTML = `
        <div class="form-section">
            <h3>Add New Guest</h3>
            <form id="add-guest-form">
                <div class="form-group">
                    <label for="guest-full-name">Full Name:</label>
                    <input type="text" id="guest-full-name" name="full_name" required>
                </div>
                <div class="form-group">
                    <label for="guest-phone-number">Phone Number:</label>
                    <input type="text" id="guest-phone-number" name="phone_number" required>
                </div>
                <div class="form-group">
                    <label for="guest-email">Email:</label>
                    <input type="email" id="guest-email" name="email">
                </div>
                <div class="form-group">
                    <label for="guest-id-type">ID Type:</label>
                    <select id="guest-id-type" name="id_type" required>
                        <option value="Aadhaar">Aadhaar</option>
                        <option value="Passport">Passport</option>
                        <option value="Driving License">Driving License</option>
                        <option value="Other">Other</option>
                    </select>
                </div>
                <div class="form-group">
                    <label for="guest-id-number">ID Number:</label>
                    <input type="text" id="guest-id-number" name="id_number" required>
                </div>
                <div class="form-group full-width">
                    <label for="guest-address">Address:</label>
                    <textarea id="guest-address" name="address" rows="3"></textarea>
                </div>
                <button type="submit" class="full-width">Add Guest</button>
                <p id="add-guest-message" class="full-width"></p>
            </form>
        </div>
        <div class="form-section">
            <h3>All Guests</h3>
            <table class="data-table">
                <thead>
                    <tr>
                        <th>Name</th>
                        <th>Phone</th>
                        <th>Email</th>
                        <th>ID Type</th>
                        <th>ID Number</th>
                        <th>Actions</th>
                    </tr>
                </thead>
                <tbody id="guests-table-body">
                    <!-- Guests will be loaded here -->
                    <tr><td colspan="6" class="text-center">Loading guests...</td></tr>
                </tbody>
            </table>
        </div>
    `;
    await loadGuests(role);

    const addGuestForm = document.getElementById('add-guest-form');
    if (addGuestForm) {
        addGuestForm.addEventListener('submit', handleAddGuest);
    }
};

/**
 * Fetches and displays all guests in the table.
 * @param {string} role - The role of the logged-in user.
 */
const loadGuests = async (role) => {
    const guestsTableBody = document.getElementById('guests-table-body');
    if (!guestsTableBody) return;

    guestsTableBody.innerHTML = '<tr><td colspan="6" class="text-center">Loading guests...</td></tr>';
    clearMessage('add-guest-message');

    try {
        const response = await authFetch(`${API_BASE_URL}/guests`);
        const guests = await response.json();

        if (response.ok) {
            guestsTableBody.innerHTML = '';
            if (guests.length === 0) {
                guestsTableBody.innerHTML = '<tr><td colspan="6" class="text-center">No guests found.</td></tr>';
            } else {
                guests.forEach(guest => {
                    const row = guestsTableBody.insertRow();
                    row.innerHTML = `
                        <td>${guest.full_name}</td>
                        <td>${guest.phone_number}</td>
                        <td>${guest.email || '-'}</td>
                        <td>${guest.id_type}</td>
                        <td>${guest.id_number}</td>
                        <td class="action-buttons">
                            <button class="edit-button" data-id="${guest.id}">Edit</button>
                            ${role === 'Admin' ? `<button class="delete-button" data-id="${guest.id}">Delete</button>` : ''}
                        </td>
                    `;
                });

                guestsTableBody.querySelectorAll('.edit-button').forEach(button => {
                    button.addEventListener('click', (e) => openEditGuestModal(e.target.dataset.id));
                });
                if (role === 'Admin') {
                    guestsTableBody.querySelectorAll('.delete-button').forEach(button => {
                        button.addEventListener('click', (e) => confirmAction('Delete Guest', 'Are you sure you want to delete this guest? This action cannot be undone.', () => deleteGuest(e.target.dataset.id)));
                    });
                }
            }
        } else {
            guestsTableBody.innerHTML = `<tr><td colspan="6" class="text-center alert-error">${guests.message || 'Failed to load guests.'}</td></tr>`;
        }
    } catch (error) {
        console.error('Error loading guests:', error);
        guestsTableBody.innerHTML = `<tr><td colspan="6" class="text-center alert-error">An unexpected error occurred while loading guests.</td></tr>`;
    }
};

/**
 * Handles the submission of the add guest form.
 * @param {Event} e - The form submission event.
 */
const handleAddGuest = async (e) => {
    e.preventDefault();
    clearMessage('add-guest-message');

    const formData = new FormData(e.target);
    const guestData = Object.fromEntries(formData.entries());

    try {
        const response = await authFetch(`${API_BASE_URL}/guests`, {
            method: 'POST',
            body: JSON.stringify(guestData),
        });

        const data = await response.json();

        if (response.ok) {
            showMessage('add-guest-message', data.message, false);
            e.target.reset();
            const { role } = getAuthData();
            loadGuests(role);
        } else {
            showMessage('add-guest-message', data.message || 'Failed to add guest.');
        }
    } catch (error) {
        console.error('Error adding guest:', error);
        showMessage('add-guest-message', 'An unexpected error occurred. Please try again.');
    }
};

/**
 * Opens the edit guest modal and populates it with guest data.
 * @param {string} guestId - The ID of the guest to edit.
 */
const openEditGuestModal = async (guestId) => {
    const editGuestModalOverlay = document.getElementById('edit-guest-modal-overlay');
    const editGuestForm = document.getElementById('edit-guest-form');
    clearMessage('edit-guest-message');

    try {
        const response = await authFetch(`${API_BASE_URL}/guests/${guestId}`);
        const guest = await response.json();

        if (response.ok) {
            document.getElementById('edit-guest-id').value = guest.id;
            document.getElementById('edit-guest-full-name').value = guest.full_name;
            document.getElementById('edit-guest-phone-number').value = guest.phone_number;
            document.getElementById('edit-guest-email').value = guest.email;
            document.getElementById('edit-guest-id-type').value = guest.id_type;
            document.getElementById('edit-guest-id-number').value = guest.id_number;
            document.getElementById('edit-guest-address').value = guest.address;
            editGuestModalOverlay.classList.remove('hidden');
        } else {
            showMessage('edit-guest-message', guest.message || 'Failed to fetch guest for editing.');
        }
    } catch (error) {
        console.error('Error fetching guest for edit:', error);
        showMessage('edit-guest-message', 'An unexpected error occurred. Please try again.');
    }

    if (editGuestForm) {
        editGuestForm.removeEventListener('submit', handleEditGuest); // Prevent multiple listeners
        editGuestForm.addEventListener('submit', handleEditGuest);
    }
    document.getElementById('cancel-edit-guest').onclick = () => editGuestModalOverlay.classList.add('hidden');
};

/**
 * Handles the submission of the edit guest form.
 * @param {Event} e - The form submission event.
 */
const handleEditGuest = async (e) => {
    e.preventDefault();
    clearMessage('edit-guest-message');

    const guestId = document.getElementById('edit-guest-id').value;
    const formData = new FormData(e.target);
    const guestData = Object.fromEntries(formData.entries());

    try {
        const response = await authFetch(`${API_BASE_URL}/guests/${guestId}`, {
            method: 'PUT',
            body: JSON.stringify(guestData),
        });

        const data = await response.json();
        const { role } = getAuthData();

        if (response.ok) {
            showMessage('edit-guest-message', data.message, false);
            document.getElementById('edit-guest-modal-overlay').classList.add('hidden');
            loadGuests(role);
        } else {
            showMessage('edit-guest-message', data.message || 'Failed to update guest.');
        }
    } catch (error) {
        console.error('Error updating guest:', error);
        showMessage('edit-guest-message', 'An unexpected error occurred. Please try again.');
    }
};

/**
 * Deletes a guest after confirmation.
 * @param {string} guestId - The ID of the guest to delete.
 */
const deleteGuest = async (guestId) => {
    try {
        const response = await authFetch(`${API_BASE_URL}/guests/${guestId}`, {
            method: 'DELETE',
        });

        const data = await response.json();
        const { role } = getAuthData();

        if (response.ok) {
            showMessage('add-guest-message', data.message, false);
            loadGuests(role);
        } else {
            showMessage('add-guest-message', data.message || 'Failed to delete guest.');
        }
    } catch (error) {
        console.error('Error deleting guest:', error);
        showMessage('add-guest-message', 'An unexpected error occurred. Please try again.');
    }
};