 
export const showMessage = (
  elementId: string, 
  message: string, 
  isError: boolean = true
): void => {
  const element = document.getElementById(elementId);
  if (element) {
    element.textContent = message;
    element.className = isError ? 'alert-error' : 'alert-success';
    element.style.display = 'block';
  }
};

export const clearMessage = (elementId: string): void => {
  const element = document.getElementById(elementId);
  if (element) {
    element.textContent = '';
    element.style.display = 'none';
    element.className = '';
  }
};

export const confirmAction = (
  title: string,
  message: string,
  onConfirm: () => void
): void => {
  const overlay = document.getElementById('confirmation-dialog-overlay');
  const titleElement = document.getElementById('confirmation-dialog-title');
  const messageElement = document.getElementById('confirmation-dialog-message');
  const confirmButton = document.getElementById('confirm-button');
  const cancelButton = document.getElementById('cancel-button');

  if (!overlay || !titleElement || !messageElement || !confirmButton || !cancelButton) {
    return;
  }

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
