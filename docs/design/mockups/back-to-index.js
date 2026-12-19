/* Nút nổi quay về danh sách mockup. Ẩn khi mock đang được nhúng (ví dụ trong trang theo dõi kế hoạch). */
(() => {
  if (window.self !== window.top) return;
  const link = document.createElement('a');
  link.href = 'index.html';
  link.textContent = '← Mọi mockup';
  link.setAttribute('aria-label', 'Quay về danh sách mockup');
  Object.assign(link.style, {
    position: 'fixed',
    left: '16px',
    bottom: '16px',
    zIndex: '2147483647',
    padding: '8px 14px',
    borderRadius: '999px',
    background: 'var(--bg-inverse, #1f2328)',
    color: 'var(--text-inverse, #fff)',
    font: '600 13px/18px var(--font-sans, system-ui, sans-serif)',
    textDecoration: 'none',
    boxShadow: 'var(--shadow-popover, 0 4px 12px rgba(0,0,0,.2))',
    opacity: '0.85',
  });
  link.addEventListener('mouseenter', () => { link.style.opacity = '1'; });
  link.addEventListener('mouseleave', () => { link.style.opacity = '0.85'; });
  document.body.append(link);
})();
