// public/js/utils/ui.js

/**
 * Displays a message in a designated element.
 * @param {string} elementId - The ID of the HTML element to display the message in.
 * @param {string} message - The message text.
 * @param {boolean} [isError=true] - True for error message (red), false for success message (green).
 */
const showMessage = (elementId, message, isError = true) => {
    const element = document.getElementById(elementId);
    if (element) {
        element.textContent = message;
        element.className = isError ? 'alert-error' : 'alert-success';
        element.style.display = 'block';
    }
};

/**
 * Clears a message from a designated element.
 * @param {string} elementId - The ID of the HTML element to clear the message from.
 */
const clearMessage = (elementId) => {
    const element = document.getElementById(elementId);
    if (element) {
        element.textContent = '';
        element.style.display = 'none';
        element.className = '';
    }
};

/**
 * Displays a confirmation dialog and executes a callback based on user action.
 * @param {string} title - The title of the confirmation dialog.
 * @param {string} message - The message displayed in the dialog.
 * @param {Function} onConfirm - Callback function to execute if the user confirms.
 */
const confirmAction = (title, message, onConfirm) => {
    const overlay = document.getElementById('confirmation-dialog-overlay');
    const titleElement = document.getElementById('confirmation-dialog-title');
    const messageElement = document.getElementById('confirmation-dialog-message');
    const confirmButton = document.getElementById('confirm-button');
    const cancelButton = document.getElementById('cancel-button');

    titleElement.textContent = title;
    messageElement.textContent = message;
    overlay.classList.remove('hidden');

    const handleConfirm = () => {
        onConfirm();
        overlay.classList.add('hidden');
        confirmButton.removeEventListener('click', handleConfirm);
        cancelButton.removeEventListener('click', handleCancel);
    };

    const handleCancel = () => {
        overlay.classList.add('hidden');
        confirmButton.removeEventListener('click', handleConfirm);
        cancelButton.removeEventListener('click', handleCancel);
    };

    confirmButton.addEventListener('click', handleConfirm);
    cancelButton.addEventListener('click', handleCancel);
};