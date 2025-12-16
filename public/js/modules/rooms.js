// public/js/modules/rooms.js

// Dependencies from utils
// Assumes showMessage, clearMessage, confirmAction, authFetch, getAuthData are available globally or passed.

const API_BASE_URL = 'http://localhost:3000/api'; // Define API_BASE_URL here for modularity

/**
 * Renders the room management page content and sets up event listeners.
 * @param {string} role - The role of the logged-in user.
 * @param {HTMLElement} contentArea - The DOM element where content should be rendered.
 */
const renderRoomManagementPageContent = async (role, contentArea) => {
    contentArea.innerHTML = `
        <div class="form-section">
            <h3>Add New Room</h3>
            <form id="add-room-form">
                <div class="form-group">
                    <label for="room-number">Room Number:</label>
                    <input type="text" id="room-number" name="room_number" required>
                </div>
                <div class="form-group">
                    <label for="room-type">Room Type:</label>
                    <select id="room-type" name="room_type" required>
                        <option value="Single">Single</option>
                        <option value="Double">Double</option>
                        <option value="Deluxe">Deluxe</option>
                        <option value="Suite">Suite</option>
                    </select>
                </div>
                <div class="form-group">
                    <label for="floor">Floor:</label>
                    <input type="number" id="floor" name="floor" required min="1">
                </div>
                <div class="form-group">
                    <label for="base-price">Base Price:</label>
                    <input type="number" id="base-price" name="base_price" required min="0" step="0.01">
                </div>
                <button type="submit" class="full-width">Add Room</button>
                <p id="add-room-message" class="full-width"></p>
            </form>
        </div>
        <div class="form-section">
            <h3>All Rooms</h3>
            <table class="data-table">
                <thead>
                    <tr>
                        <th>Room No.</th>
                        <th>Type</th>
                        <th>Floor</th>
                        <th>Price</th>
                        <th>Status</th>
                        <th>Actions</th>
                    </tr>
                </thead>
                <tbody id="rooms-table-body">
                    <!-- Rooms will be loaded here -->
                    <tr><td colspan="6" class="text-center">Loading rooms...</td></tr>
                </tbody>
            </table>
        </div>
    `;
    await loadRooms(role);

    const addRoomForm = document.getElementById('add-room-form');
    if (addRoomForm) {
        addRoomForm.addEventListener('submit', handleAddRoom);
    }
};

/**
 * Fetches and displays all rooms in the table.
 * @param {string} role - The role of the logged-in user.
 */
const loadRooms = async (role) => {
    const roomsTableBody = document.getElementById('rooms-table-body');
    if (!roomsTableBody) return;

    roomsTableBody.innerHTML = '<tr><td colspan="6" class="text-center">Loading rooms...</td></tr>';
    clearMessage('add-room-message');

    try {
        const response = await authFetch(`${API_BASE_URL}/rooms`);
        const rooms = await response.json();

        if (response.ok) {
            roomsTableBody.innerHTML = '';
            if (rooms.length === 0) {
                roomsTableBody.innerHTML = '<tr><td colspan="6" class="text-center">No rooms found.</td></tr>';
            } else {
                rooms.forEach(room => {
                    const row = roomsTableBody.insertRow();
                    row.innerHTML = `
                        <td>${room.room_number}</td>
                        <td>${room.room_type}</td>
                        <td>${room.floor}</td>
                        <td>${room.base_price.toFixed(2)}</td>
                        <td>${room.status}</td>
                        <td class="action-buttons">
                            ${role === 'Admin' ? `<button class="edit-button" data-id="${room.id}">Edit</button>` : ''}
                            ${role === 'Admin' ? `<button class="delete-button" data-id="${room.id}">Delete</button>` : ''}
                        </td>
                    `;
                });

                if (role === 'Admin') {
                    roomsTableBody.querySelectorAll('.edit-button').forEach(button => {
                        button.addEventListener('click', (e) => openEditRoomModal(e.target.dataset.id));
                    });
                    roomsTableBody.querySelectorAll('.delete-button').forEach(button => {
                        button.addEventListener('click', (e) => confirmAction('Delete Room', 'Are you sure you want to delete this room? This action cannot be undone.', () => deleteRoom(e.target.dataset.id)));
                    });
                }
            }
        } else {
            roomsTableBody.innerHTML = `<tr><td colspan="6" class="text-center alert-error">${rooms.message || 'Failed to load rooms.'}</td></tr>`;
        }
    } catch (error) {
        console.error('Error loading rooms:', error);
        roomsTableBody.innerHTML = `<tr><td colspan="6" class="text-center alert-error">An unexpected error occurred while loading rooms.</td></tr>`;
    }
};

/**
 * Handles the submission of the add room form.
 * @param {Event} e - The form submission event.
 */
const handleAddRoom = async (e) => {
    e.preventDefault();
    clearMessage('add-room-message');

    const formData = new FormData(e.target);
    const roomData = Object.fromEntries(formData.entries());
    roomData.floor = parseInt(roomData.floor);
    roomData.base_price = parseFloat(roomData.base_price);

    try {
        const response = await authFetch(`${API_BASE_URL}/rooms`, {
            method: 'POST',
            body: JSON.stringify(roomData),
        });

        const data = await response.json();

        if (response.ok) {
            showMessage('add-room-message', data.message, false);
            e.target.reset();
            const { role } = getAuthData();
            loadRooms(role);
        } else {
            showMessage('add-room-message', data.message || 'Failed to add room.');
        }
    } catch (error) {
        console.error('Error adding room:', error);
        showMessage('add-room-message', 'An unexpected error occurred. Please try again.');
    }
};

/**
 * Opens the edit room modal and populates it with room data.
 * @param {string} roomId - The ID of the room to edit.
 */
const openEditRoomModal = async (roomId) => {
    const editRoomModalOverlay = document.getElementById('edit-room-modal-overlay');
    const editRoomForm = document.getElementById('edit-room-form');
    clearMessage('edit-room-message');

    try {
        const response = await authFetch(`${API_BASE_URL}/rooms/${roomId}`);
        const room = await response.json();

        if (response.ok) {
            document.getElementById('edit-room-id').value = room.id;
            document.getElementById('edit-room-number').value = room.room_number;
            document.getElementById('edit-room-type').value = room.room_type;
            document.getElementById('edit-floor').value = room.floor;
            document.getElementById('edit-base-price').value = room.base_price;
            document.getElementById('edit-status').value = room.status;
            editRoomModalOverlay.classList.remove('hidden');
        } else {
            showMessage('edit-room-message', room.message || 'Failed to fetch room for editing.');
        }
    } catch (error) {
        console.error('Error fetching room for edit:', error);
        showMessage('edit-room-message', 'An unexpected error occurred. Please try again.');
    }

    if (editRoomForm) {
        editRoomForm.removeEventListener('submit', handleEditRoom); // Prevent multiple listeners
        editRoomForm.addEventListener('submit', handleEditRoom);
    }
    document.getElementById('cancel-edit-room').onclick = () => editRoomModalOverlay.classList.add('hidden');
};

/**
 * Handles the submission of the edit room form.
 * @param {Event} e - The form submission event.
 */
const handleEditRoom = async (e) => {
    e.preventDefault();
    clearMessage('edit-room-message');

    const roomId = document.getElementById('edit-room-id').value;
    const formData = new FormData(e.target);
    const roomData = Object.fromEntries(formData.entries());
    roomData.floor = parseInt(roomData.floor);
    roomData.base_price = parseFloat(roomData.base_price);

    try {
        const response = await authFetch(`${API_BASE_URL}/rooms/${roomId}`, {
            method: 'PUT',
            body: JSON.stringify(roomData),
        });

        const data = await response.json();

        if (response.ok) {
            showMessage('edit-room-message', data.message, false);
            document.getElementById('edit-room-modal-overlay').classList.add('hidden');
            const { role } = getAuthData();
            loadRooms(role);
        } else {
            showMessage('edit-room-message', data.message || 'Failed to update room.');
        }
    } catch (error) {
        console.error('Error updating room:', error);
        showMessage('edit-room-message', 'An unexpected error occurred. Please try again.');
    }
};

/**
 * Deletes a room after confirmation.
 * @param {string} roomId - The ID of the room to delete.
 */
const deleteRoom = async (roomId) => {
    try {
        const response = await authFetch(`${API_BASE_URL}/rooms/${roomId}`, {
            method: 'DELETE',
        });

        const data = await response.json();
        const { role } = getAuthData();

        if (response.ok) {
            showMessage('add-room-message', data.message, false);
            loadRooms(role);
        } else {
            showMessage('add-room-message', data.message || 'Failed to delete room.');
        }
    } catch (error) {
        console.error('Error deleting room:', error);
        showMessage('add-room-message', 'An unexpected error occurred. Please try again.');
    }
};