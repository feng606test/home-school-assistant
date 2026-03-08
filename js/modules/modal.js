/**
 * Confirm modal utility
 */

let modalResolve = null;

export function showConfirm(title, message) {
  return new Promise(resolve => {
    modalResolve = resolve;
    const modal = document.getElementById('confirmModal');
    document.getElementById('modalTitle').textContent = title;
    document.getElementById('modalMessage').textContent = message;
    modal.classList.add('visible');
  });
}

export function initModal() {
  const modal = document.getElementById('confirmModal');
  const confirmBtn = document.getElementById('modalConfirmBtn');
  const cancelBtn = document.getElementById('modalCancelBtn');

  function close(result) {
    modal.classList.remove('visible');
    if (modalResolve) {
      modalResolve(result);
      modalResolve = null;
    }
  }

  confirmBtn.addEventListener('click', () => close(true));
  cancelBtn.addEventListener('click', () => close(false));
  modal.addEventListener('click', (e) => {
    if (e.target === modal) close(false);
  });
}
