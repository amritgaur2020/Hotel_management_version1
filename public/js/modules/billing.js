// public/js/modules/billing.js

// Dependencies from utils
// Assumes showMessage, clearMessage, confirmAction, authFetch, getAuthData are available globally.

const API_BASE_URL = 'http://localhost:3000/api';

/**
 * Renders the billing and invoicing page content and sets up event listeners.
 * @param {string} role - The role of the logged-in user.
 * @param {HTMLElement} contentArea - The DOM element where content should be rendered.
 */
const renderBillingPageContent = async (role, contentArea) => {
    contentArea.innerHTML = `
        <div class="form-section">
            <h3>Generate Invoice for Completed Bookings</h3>
            <p id="generate-invoice-message" class="full-width"></p>
            <table class="data-table">
                <thead>
                    <tr>
                        <th>Booking ID</th>
                        <th>Guest Name</th>
                        <th>Room No.</th>
                        <th>Check-in</th>
                        <th>Check-out</th>
                        <th>Actions</th>
                    </tr>
                </thead>
                <tbody id="pending-invoices-table-body">
                    <!-- Completed bookings without invoices will be loaded here -->
                    <tr><td colspan="6" class="text-center">Loading pending invoices...</td></tr>
                </tbody>
            </table>
        </div>

        <div id="invoice-generation-section" class="form-section hidden">
            <h3>Generate Invoice for Booking: <span id="invoice-booking-id-display"></span></h3>
            <form id="generate-invoice-form">
                <input type="hidden" id="invoice-booking-id" name="booking_id">
                <div class="form-group">
                    <label>Guest Name:</label>
                    <p id="invoice-detail-guest-name"></p>
                </div>
                <div class="form-group">
                    <label>Room Number:</label>
                    <p id="invoice-detail-room-number"></p>
                </div>
                <div class="form-group">
                    <label>Check-in Date:</label>
                    <p id="invoice-detail-checkin-date"></p>
                </div>
                <div class="form-group">
                    <label>Actual Check-out Date:</label>
                    <p id="invoice-detail-actual-checkout-date"></p>
                </div>
                <div class="form-group">
                    <label for="extra-services-charges">Extra Services Charges (₹):</label>
                    <input type="number" id="extra-services-charges" name="extra_services_charges" min="0" step="0.01" value="0">
                </div>
                <div class="form-group">
                    <label for="discount">Discount (₹):</label>
                    <input type="number" id="discount" name="discount" min="0" step="0.01" value="0">
                </div>
                <div class="form-group">
                    <label for="payment-mode">Payment Mode:</label>
                    <select id="payment-mode" name="payment_mode" required>
                        <option value="Cash">Cash</option>
                        <option value="UPI">UPI</option>
                        <option value="Card">Card</option>
                        <option value="Other">Other</option>
                    </select>
                </div>
                <button type="submit" class="full-width">Generate Invoice</button>
                <button type="button" id="cancel-invoice-generation" class="full-width cancel-button" style="margin-top: 10px;">Cancel</button>
                <p id="invoice-form-message" class="full-width"></p>
            </form>
        </div>

        <div class="form-section" style="margin-top: 30px;">
            <h3>All Invoices</h3>
            <p id="all-invoices-message" class="full-width"></p>
            <table class="data-table">
                <thead>
                    <tr>
                        <th>Invoice No.</th>
                        <th>Booking ID</th>
                        <th>Guest Name</th>
                        <th>Room No.</th>
                        <th>Total Amount</th>
                        <th>Date</th>
                        <th>Actions</th>
                    </tr>
                </thead>
                <tbody id="all-invoices-table-body">
                    <!-- All invoices will be loaded here -->
                    <tr><td colspan="7" class="text-center">Loading invoices...</td></tr>
                </tbody>
            </table>
        </div>
    `;

    await loadPendingInvoices(role);
    await loadAllInvoices(role);

    const generateInvoiceForm = document.getElementById('generate-invoice-form');
    if (generateInvoiceForm) {
        generateInvoiceForm.addEventListener('submit', handleGenerateInvoice);
    }
    document.getElementById('cancel-invoice-generation').addEventListener('click', () => {
        document.getElementById('invoice-generation-section').classList.add('hidden');
        clearMessage('invoice-form-message');
    });
};

/**
 * Fetches and displays completed bookings that do not yet have an invoice.
 * @param {string} role - The role of the logged-in user.
 */
const loadPendingInvoices = async (role) => {
    const pendingInvoicesTableBody = document.getElementById('pending-invoices-table-body');
    if (!pendingInvoicesTableBody) return;

    pendingInvoicesTableBody.innerHTML = '<tr><td colspan="6" class="text-center">Loading pending invoices...</td></tr>';
    clearMessage('generate-invoice-message');

    try {
        const response = await authFetch(`${API_BASE_URL}/invoices/pending-invoices`);
        const bookings = await response.json();

        if (response.ok) {
            pendingInvoicesTableBody.innerHTML = '';
            if (bookings.length === 0) {
                pendingInvoicesTableBody.innerHTML = '<tr><td colspan="6" class="text-center">No completed bookings require an invoice.</td></tr>';
            } else {
                bookings.forEach(booking => {
                    const row = pendingInvoicesTableBody.insertRow();
                    row.innerHTML = `
                        <td>${booking.booking_id}</td>
                        <td>${booking.guest_name}</td>
                        <td>${booking.room_number} (${booking.room_type})</td>
                        <td>${booking.check_in_date}</td>
                        <td>${booking.actual_check_out_date}</td>
                        <td class="action-buttons">
                            <button class="edit-button" data-id="${booking.id}">Generate Invoice</button>
                        </td>
                    `;
                });

                pendingInvoicesTableBody.querySelectorAll('.edit-button').forEach(button => {
                    button.addEventListener('click', (e) => openInvoiceGeneration(e.target.dataset.id));
                });
            }
        } else {
            pendingInvoicesTableBody.innerHTML = `<tr><td colspan="6" class="text-center alert-error">${bookings.message || 'Failed to load pending invoices.'}</td></tr>`;
        }
    } catch (error) {
        console.error('Error loading pending invoices:', error);
        pendingInvoicesTableBody.innerHTML = `<tr><td colspan="6" class="text-center alert-error">An unexpected error occurred while loading pending invoices.</td></tr>`;
    }
};

/**
 * Opens the invoice generation section and populates it with booking data.
 * @param {string} bookingId - The ID of the booking to generate an invoice for.
 */
const openInvoiceGeneration = async (bookingId) => {
    const invoiceGenerationSection = document.getElementById('invoice-generation-section');
    clearMessage('invoice-form-message');

    try {
        const response = await authFetch(`${API_BASE_URL}/bookings/${bookingId}`);
        const booking = await response.json();

        if (response.ok) {
            document.getElementById('invoice-booking-id').value = booking.id;
            document.getElementById('invoice-booking-id-display').textContent = booking.booking_id;
            document.getElementById('invoice-detail-guest-name').textContent = booking.guest_name;
            document.getElementById('invoice-detail-room-number').textContent = `${booking.room_number} (${booking.room_type})`;
            document.getElementById('invoice-detail-checkin-date').textContent = booking.check_in_date;
            document.getElementById('invoice-detail-actual-checkout-date').textContent = booking.actual_check_out_date;

            // Reset extra charges and discount
            document.getElementById('extra-services-charges').value = 0;
            document.getElementById('discount').value = 0;
            document.getElementById('payment-mode').value = 'Cash'; // Default payment mode

            invoiceGenerationSection.classList.remove('hidden');
        } else {
            showMessage('generate-invoice-message', booking.message || 'Failed to fetch booking details for invoice generation.');
        }
    } catch (error) {
        console.error('Error fetching booking for invoice generation:', error);
        showMessage('generate-invoice-message', 'An unexpected error occurred. Please try again.');
    }
};

/**
 * Handles the submission of the generate invoice form.
 * @param {Event} e - The form submission event.
 */
const handleGenerateInvoice = async (e) => {
    e.preventDefault();
    clearMessage('invoice-form-message');

    const formData = new FormData(e.target);
    const invoiceData = Object.fromEntries(formData.entries());

    invoiceData.booking_id = parseInt(invoiceData.booking_id);
    invoiceData.extra_services_charges = parseFloat(invoiceData.extra_services_charges);
    invoiceData.discount = parseFloat(invoiceData.discount);

    try {
        const response = await authFetch(`${API_BASE_URL}/invoices`, {
            method: 'POST',
            body: JSON.stringify(invoiceData),
        });

        const data = await response.json();
        const { role } = getAuthData();

        if (response.ok) {
            showMessage('invoice-form-message', data.message, false);
            document.getElementById('invoice-generation-section').classList.add('hidden');
            loadPendingInvoices(role); // Reload pending invoices
            loadAllInvoices(role);     // Reload all invoices
        } else {
            showMessage('invoice-form-message', data.message || 'Failed to generate invoice.', true);
        }
    } catch (error) {
        console.error('Error generating invoice:', error);
        showMessage('invoice-form-message', 'An unexpected error occurred during invoice generation. Please try again.', true);
    }
};

/**
 * Fetches and displays all invoices in the table.
 * @param {string} role - The role of the logged-in user.
 */
const loadAllInvoices = async (role) => {
    const allInvoicesTableBody = document.getElementById('all-invoices-table-body');
    if (!allInvoicesTableBody) return;

    allInvoicesTableBody.innerHTML = '<tr><td colspan="7" class="text-center">Loading invoices...</td></tr>';
    clearMessage('all-invoices-message');

    try {
        const response = await authFetch(`${API_BASE_URL}/invoices`);
        const invoices = await response.json();

        if (response.ok) {
            allInvoicesTableBody.innerHTML = '';
            if (invoices.length === 0) {
                allInvoicesTableBody.innerHTML = '<tr><td colspan="7" class="text-center">No invoices found.</td></tr>';
            } else {
                const settingsResponse = await authFetch(`${API_BASE_URL}/settings`);
                const settings = await settingsResponse.json();
                const currencySymbol = settings.currency_symbol || '₹';

                invoices.forEach(invoice => {
                    const row = allInvoicesTableBody.insertRow();
                    row.innerHTML = `
                        <td>${invoice.invoice_number}</td>
                        <td>${invoice.booking_id}</td>
                        <td>${invoice.guest_name}</td>
                        <td>${invoice.room_number}</td>
                        <td>${currencySymbol} ${invoice.total_amount.toFixed(2)}</td>
                        <td>${invoice.invoice_date}</td>
                        <td class="action-buttons">
                            <button class="edit-button" data-id="${invoice.id}">View Details</button>
                        </td>
                    `;
                });

                allInvoicesTableBody.querySelectorAll('.edit-button').forEach(button => {
                    button.addEventListener('click', (e) => viewInvoiceDetails(e.target.dataset.id));
                });
            }
        } else {
            allInvoicesTableBody.innerHTML = `<tr><td colspan="7" class="text-center alert-error">${invoices.message || 'Failed to load invoices.'}</td></tr>`;
        }
    } catch (error) {
        console.error('Error loading all invoices:', error);
        allInvoicesTableBody.innerHTML = `<tr><td colspan="7" class="text-center alert-error">An unexpected error occurred while loading invoices.</td></tr>`;
    }
};

/**
 * Views full details of an invoice (placeholder for a modal or new page).
 * @param {string} invoiceId - The ID of the invoice to view.
 */
const viewInvoiceDetails = async (invoiceId) => {
    // This could open a modal or navigate to a dedicated invoice detail page.
    // For now, we'll just log to console and show a simple alert.
    try {
        const response = await authFetch(`${API_BASE_URL}/invoices/${invoiceId}`);
        const invoice = await response.json();

        if (response.ok) {
            const settingsResponse = await authFetch(`${API_BASE_URL}/settings`);
            const settings = await settingsResponse.json();
            const currencySymbol = settings.currency_symbol || '₹';

            let details = `Invoice Number: ${invoice.invoice_number}\n`;
            details += `Booking ID: ${invoice.booking_id}\n`;
            details += `Guest: ${invoice.guest_name} (${invoice.guest_phone})\n`;
            details += `Room: ${invoice.room_number} (${invoice.room_type})\n`;
            details += `Check-in: ${invoice.check_in_date}\n`;
            details += `Check-out: ${invoice.actual_check_out_date}\n`;
            details += `Room Charges: ${currencySymbol} ${invoice.room_charges.toFixed(2)}\n`;
            details += `Extra Services: ${currencySymbol} ${invoice.extra_services_charges.toFixed(2)}\n`;
            details += `Discount: ${currencySymbol} ${invoice.discount.toFixed(2)}\n`;
            details += `GST Amount: ${currencySymbol} ${invoice.gst_amount.toFixed(2)} (${settings.tax_percentage || 0}%)\n`;
            details += `Total Amount: ${currencySymbol} ${invoice.total_amount.toFixed(2)}\n`;
            details += `Payment Mode: ${invoice.payment_mode}\n`;
            details += `Invoice Date: ${invoice.invoice_date}\n`;

            alert('Invoice Details:\n\n' + details);
            console.log('Invoice Details:', invoice);
        } else {
            alert(invoice.message || 'Failed to fetch invoice details.');
        }
    } catch (error) {
        console.error('Error viewing invoice details:', error);
        alert('An unexpected error occurred while fetching invoice details.');
    }
};