/**
 * Projects page: filter cards by stage. Buttons use aria-pressed; the result count is
 * announced through a polite live region. Without JavaScript every project stays visible.
 */
export function initProjectFilter(): void {
  const bar = document.querySelector<HTMLElement>('[data-filters]');
  const grid = document.querySelector<HTMLElement>('[data-projects]');
  if (!bar || !grid) return;

  const buttons = [...bar.querySelectorAll<HTMLButtonElement>('[data-filter]')];
  const cards = [...grid.querySelectorAll<HTMLElement>('[data-category]')];
  const status = document.querySelector<HTMLElement>('[data-filter-status]');

  const apply = (filter: string) => {
    let shown = 0;
    for (const card of cards) {
      const match = filter === 'all' || card.dataset.category === filter;
      card.hidden = !match;
      if (match) {
        shown++;
        card.classList.add('is-visible'); // never leave a filtered-in card in its pre-reveal state
      }
    }
    grid.classList.toggle('is-filtered', filter !== 'all');
    buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.filter === filter)));
    if (status) status.textContent = `Showing ${shown} ${shown === 1 ? 'project photo' : 'project photos'}`;
  };

  bar.addEventListener('click', (e) => {
    const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-filter]');
    if (btn?.dataset.filter) apply(btn.dataset.filter);
  });
}
