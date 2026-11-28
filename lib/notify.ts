export type NotificationTone = 'default' | 'success' | 'error';

const TONES: Record<NotificationTone, { bg: string; icon: string }> = {
  default: { bg: '#2B1717', icon: 'fa-circle-check' },
  success: { bg: '#15803d', icon: 'fa-circle-check' },
  error: { bg: '#b91c1c', icon: 'fa-triangle-exclamation' },
};

export function showNotification(message: string, tone: NotificationTone = 'default'): void {
  if (typeof document === 'undefined') return;

  const { bg, icon } = TONES[tone];
  const notification = document.createElement('div');
  notification.setAttribute('role', 'status');
  notification.style.cssText = [
    'position:fixed',
    'left:50%',
    'top:calc(env(safe-area-inset-top, 0px) + 16px)',
    'transform:translateX(-50%) translateY(-12px)',
    `background:${bg}`,
    'color:#fff',
    'padding:12px 18px',
    'border-radius:14px',
    'z-index:200000',
    'display:flex',
    'align-items:center',
    'gap:10px',
    'font-weight:600',
    'font-size:0.9rem',
    'max-width:calc(100vw - 32px)',
    'box-shadow:0 10px 30px rgba(0,0,0,0.25)',
    'opacity:0',
    'transition:opacity 0.25s, transform 0.25s',
  ].join(';');

  notification.innerHTML = `<i class="fas ${icon}"></i><span></span>`;
  const label = notification.querySelector('span');
  if (label) label.textContent = message;

  document.body.appendChild(notification);
  requestAnimationFrame(() => {
    notification.style.opacity = '1';
    notification.style.transform = 'translateX(-50%) translateY(0)';
  });

  window.setTimeout(() => {
    notification.style.opacity = '0';
    notification.style.transform = 'translateX(-50%) translateY(-12px)';
    window.setTimeout(() => notification.remove(), 260);
  }, 2600);
}