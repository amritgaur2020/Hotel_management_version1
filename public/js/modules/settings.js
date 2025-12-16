// public/js/modules/settings.js

// Dependencies from utils
// Assumes showMessage, clearMessage, authFetch, getAuthData are available globally.

const API_BASE_URL = 'http://localhost:3000/api';

/**
 * Renders the settings page content and sets up event listeners.
 * @param {string} role - The role of the logged-in user.
 * @param {HTMLElement} contentArea - The DOM element where content should be rendered.
 */
const renderSettingsPageContent = async (role, contentArea) => {
    if (role !== 'Admin') {
        contentArea.innerHTML = '<p class="alert-error">Access Denied: Only Admins can view and modify settings.</p>';
        return;
    }
    contentArea.innerHTML = `
        <div class="form-section">
            <h3>Hotel Settings</h3>
            <form id="settings-form">
                <div class="form-group">
                    <label for="hotel-name">Hotel Name:</label>
                    <input type="text" id="hotel-name" name="hotel_name" required>
                </div>
                <div class="form-group">
                    <label for="address">Address:</label>
                    <input type="text" id="address" name="address">
                </div>
                <div class="form-group">
                    <label for="gst-number">GST Number:</label>
                    <input type="text" id="gst-number" name="gst_number">
                </div>
                <div class="form-group">
                    <label for="tax-percentage">Tax Percentage (%):</label>
                    <input type="number" id="tax-percentage" name="tax_percentage" min="0" step="0.01">
                </div>
                <div class="form-group">
                    <label for="currency-symbol">Currency Symbol:</label>
                    <input type="text" id="currency-symbol" name="currency_symbol" maxlength="5">
                </div>
                <div class="form-group">
                    <label for="default-checkout-time">Default Check-out Time:</label>
                    <input type="time" id="default-checkout-time" name="default_check_out_time">
                </div>
                <button type="submit" class="full-width">Save Settings</button>
                <p id="settings-message" class="full-width"></p>
            </form>
        </div>
    `;

    await loadSettings();

    const settingsForm = document.getElementById('settings-form');
    if (settingsForm) {
        settingsForm.addEventListener('submit', handleSaveSettings);
    }
};

/**
 * Fetches current hotel settings from the backend and populates the form.
 */
const loadSettings = async () => {
    clearMessage('settings-message');
    try {
        const response = await authFetch(`${API_BASE_URL}/settings`);
        const settings = await response.json();

        if (response.ok) {
            document.getElementById('hotel-name').value = settings.hotel_name || '';
            document.getElementById('address').value = settings.address || '';
            document.getElementById('gst-number').value = settings.gst_number || '';
            document.getElementById('tax-percentage').value = settings.tax_percentage || 0;
            document.getElementById('currency-symbol').value = settings.currency_symbol || '₹';
            document.getElementById('default-checkout-time').value = settings.default_check_out_time || '11:00';
        } else {
            showMessage('settings-message', settings.message || 'Failed to load settings.', true);
        }
    } catch (error) {
        console.error('Error loading settings:', error);
        showMessage('settings-message', 'An unexpected error occurred while loading settings.', true);
    }
};

/**
 * Handles the submission of the settings form to update hotel settings.
 * @param {Event} e - The form submission event.
 */
const handleSaveSettings = async (e) => {
    e.preventDefault();
    clearMessage('settings-message');

    const formData = new FormData(e.target);
    const settingsData = Object.fromEntries(formData.entries());

    // Convert numeric fields
    settingsData.tax_percentage = parseFloat(settingsData.tax_percentage);

    try {
        const response = await authFetch(`${API_BASE_URL}/settings`, {
            method: 'PUT',
            body: JSON.stringify(settingsData),
        });

        const data = await response.json();

        if (response.ok) {
            showMessage('settings-message', data.message, false);
            loadSettings(); // Reload to ensure consistency
        } else {
            showMessage('settings-message', data.message || 'Failed to save settings.', true);
        }
    } catch (error) {
        console.error('Error saving settings:', error);
        showMessage('settings-message', 'An unexpected error occurred while saving settings. Please try again.', true);
    }
};