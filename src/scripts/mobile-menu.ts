/**
 * Accessible full-screen mobile navigation.
 * - aria-expanded on the toggle, `inert` on the closed panel
 * - focus is trapped inside the open menu and returned to the toggle on close
 * - closes on Escape, on link click, and when the viewport grows to desktop width
 */
export function initMobileMenu(): void {
  const toggle = document.querySelector<HTMLButtonElement>('[data-menu-toggle]');
  const menu = document.querySelector<HTMLElement>('[data-mobile-menu]');
  const label = document.querySelector<HTMLElement>('[data-menu-label]');
  if (!toggle || !menu) return;

  const root = document.documentElement;
  const desktop = window.matchMedia('(min-width: 1024px)');

  const focusables = () =>
    [toggle, ...menu.querySelectorAll<HTMLElement>('a[href], button:not([disabled])')].filter(
      (el) => el.offsetParent !== null || el === toggle,
    );

  const setOpen = (open: boolean, restoreFocus = true) => {
    toggle.setAttribute('aria-expanded', String(open));
    if (label) label.textContent = open ? 'Close menu' : 'Open menu';
    menu.dataset.open = String(open);
    menu.inert = !open;
    if (open) {
      root.setAttribute('data-menu-open', '');
      root.style.overflow = 'hidden';
      requestAnimationFrame(() => menu.querySelector<HTMLElement>('a[href]')?.focus({ preventScroll: true }));
    } else {
      root.removeAttribute('data-menu-open');
      root.style.overflow = '';
      if (restoreFocus) toggle.focus({ preventScroll: true });
    }
  };

  toggle.addEventListener('click', () => setOpen(toggle.getAttribute('aria-expanded') !== 'true'));

  menu.querySelectorAll<HTMLAnchorElement>('[data-menu-link]').forEach((link) =>
    link.addEventListener('click', () => setOpen(false, false)),
  );

  document.addEventListener('keydown', (e) => {
    if (menu.dataset.open !== 'true') return;
    if (e.key === 'Escape') {
      e.preventDefault();
      setOpen(false);
      return;
    }
    if (e.key === 'Tab') {
      const items = focusables();
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  });

  desktop.addEventListener('change', (e) => {
    if (e.matches && menu.dataset.open === 'true') setOpen(false, false);
  });
}
