const REGION_ID = 'toast-region';
const DEFAULT_DURATION = 5000;

function getRegion() {
  let region = document.getElementById(REGION_ID);

  if (!region) {
    region = document.createElement('div');
    region.id = REGION_ID;
    region.className = 'toast-region';
    document.body.append(region);
  }

  return region;
}

/**
 * Shows a toast announced politely to assistive technology.
 *
 * @param {string} message Text to show
 * @param {Object} [options]
 * @param {'success'|'error'|'info'} [options.type] Visual style
 * @param {number} [options.duration] Milliseconds before auto-dismiss
 * @returns {HTMLElement} Toast element
 */
export default function showToast(message, { type = 'success', duration = DEFAULT_DURATION } = {}) {
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.setAttribute('role', type === 'error' ? 'alert' : 'status');

  const text = document.createElement('p');
  text.className = 'toast-message';
  text.textContent = message;

  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'toast-close';
  close.setAttribute('aria-label', 'Dismiss notification');
  close.textContent = '\u00D7';

  toast.append(text, close);
  getRegion().append(toast);

  let timer;
  const dismiss = () => {
    window.clearTimeout(timer);
    toast.remove();
  };

  close.addEventListener('click', dismiss);
  // Pause auto-dismiss while the user is reading or interacting with the toast
  const start = () => { timer = window.setTimeout(dismiss, duration); };
  toast.addEventListener('mouseenter', () => window.clearTimeout(timer));
  toast.addEventListener('focusin', () => window.clearTimeout(timer));
  toast.addEventListener('mouseleave', start);
  toast.addEventListener('focusout', start);
  start();

  return toast;
}
