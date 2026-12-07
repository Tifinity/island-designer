import { imgPath } from '../constants';

export function showToast(message: string, duration = 3000): void {
  const el = document.createElement('div');
  const icon = document.createElement('img');
  icon.src = `${imgPath}acnh/leaf.png`;
  icon.alt = '';
  icon.setAttribute('aria-hidden', 'true');
  Object.assign(icon.style, {
    width: '20px',
    height: '20px',
    objectFit: 'contain',
    flex: '0 0 auto',
  });
  const text = document.createElement('span');
  text.textContent = message;
  el.append(icon, text);

  Object.assign(el.style, {
    position: 'fixed',
    bottom: '32px',
    left: '50%',
    transform: 'translateX(-50%) translateY(18px) scale(0.92)',
    display: 'inline-flex',
    alignItems: 'center',
    gap: '8px',
    background: '#fffdf5',
    color: '#1f6447',
    border: '2px solid #3da87a',
    padding: '9px 18px 9px 14px',
    borderRadius: '999px',
    fontFamily: 'var(--acnh-font, "TTNorms", sans-serif)',
    fontSize: '14px',
    fontWeight: '800',
    boxShadow: '0 3px 0 #2c8a62, 0 12px 28px rgba(45, 102, 74, 0.24)',
    zIndex: '10000',
    opacity: '0',
    transition: 'opacity 0.24s ease, transform 0.3s cubic-bezier(.22, 1.24, .36, 1)',
    pointerEvents: 'none',
  });
  document.body.appendChild(el);
  requestAnimationFrame(() => {
    el.style.opacity = '1';
    el.style.transform = 'translateX(-50%) translateY(0) scale(1)';
  });
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transform = 'translateX(-50%) translateY(14px) scale(0.94)';
    setTimeout(() => el.remove(), 300);
  }, duration);
}
