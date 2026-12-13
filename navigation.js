export function initNavigation(root, base = '') {
  root.innerHTML = `
    <nav class="desktop-menu" aria-label="Main navigation">
      <a class="desktop-menu__link" href="${base}#processor">Why AZZE</a>
      <a class="desktop-menu__link" href="${base}#contact">Contact</a>
      <a class="explore" href="${base}#processor">Explore <span aria-hidden="true">→</span></a>
    </nav>
    <button class="mobile-menu-toggle" type="button" popovertarget="mobile-menu" aria-controls="mobile-menu" aria-label="Menu">
      <svg width="30" height="24" viewBox="0 0 30 24" fill="none" aria-hidden="true">
        <path d="M2 2h26M2 12h26M2 22h26" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/>
      </svg>
    </button>
    <nav id="mobile-menu" class="mobile-menu" popover aria-label="Mobile navigation">
      <a href="${base}#processor">Why AZZE</a>
      <a href="${base}#contact">Contact</a>
      <a href="${base}#processor">Explore</a>
    </nav>`;
  const mobileMenu = root.querySelector('#mobile-menu');
  const menuToggle = root.querySelector('.mobile-menu-toggle');
  const hasPopover = typeof mobileMenu.hidePopover === 'function';

  function closeMobileMenu() {
    if (hasPopover) {
      if (mobileMenu.matches(':popover-open')) mobileMenu.hidePopover();
    } else {
      mobileMenu.removeAttribute('data-open');
      menuToggle.setAttribute('aria-expanded', 'false');
    }
  }

  if (!hasPopover) {
    menuToggle.setAttribute('aria-expanded', 'false');
    menuToggle.addEventListener('click', () => {
      menuToggle.setAttribute('aria-expanded', String(mobileMenu.toggleAttribute('data-open')));
    });
    document.addEventListener('pointerdown', event => {
      if (!mobileMenu.contains(event.target) && !menuToggle.contains(event.target)) closeMobileMenu();
    });
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && mobileMenu.hasAttribute('data-open')) {
        closeMobileMenu();
        menuToggle.focus();
      }
    });
  }
  matchMedia('(max-width: 720px)').addEventListener('change', event => {
    if (!event.matches) closeMobileMenu();
  });
  mobileMenu.addEventListener('click', event => {
    if (event.target.closest('a')) closeMobileMenu();
  });
}
