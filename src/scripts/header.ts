/**
 * Sticky header: gains a background once the page scrolls, hides while scrolling down
 * past the hero and reappears on any upward scroll. Uses a single rAF-throttled listener.
 */
export function initHeader(): void {
  const header = document.querySelector<HTMLElement>('[data-header]');
  if (!header) return;

  let lastY = window.scrollY;
  let ticking = false;

  const update = () => {
    const y = window.scrollY;
    const menuOpen = document.documentElement.hasAttribute('data-menu-open');
    header.dataset.scrolled = String(y > 8);
    const goingDown = y > lastY + 4;
    const goingUp = y < lastY - 4;
    if (!menuOpen && goingDown && y > window.innerHeight * 0.6) header.dataset.hidden = 'true';
    else if (goingUp || y < 80 || menuOpen) header.dataset.hidden = 'false';
    lastY = y;
    ticking = false;
  };

  window.addEventListener(
    'scroll',
    () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    },
    { passive: true },
  );

  // Keyboard users tabbing into a hidden header should always see it.
  header.addEventListener('focusin', () => (header.dataset.hidden = 'false'));
  update();
}
