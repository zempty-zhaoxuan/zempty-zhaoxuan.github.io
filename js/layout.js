(function () {
  'use strict';

  const shortcut = document.querySelector('.topbar-search kbd');
  if (shortcut && /Mac|iPhone|iPad/.test(navigator.platform)) shortcut.textContent = '⌘ K';
  document.querySelectorAll('[data-saved-link]').forEach(link => { link.hidden = false; });

  // Native details keep navigation available without scripts. The wide outline stays open.
  const wide = window.matchMedia('(min-width: 993px)');
  function closePopups(except, restoreFocus = false) {
    document.querySelectorAll('details[data-disclosure][open]').forEach(panel => {
      if (wide.matches && panel.matches('.post-toc')) return;
      if (except && panel.contains(except)) return;
      panel.open = false;
      if (restoreFocus && panel.contains(document.activeElement)) panel.querySelector('summary').focus();
    });
  }
  document.addEventListener('click', e => closePopups(e.target.closest('a') ? null : e.target));
  document.addEventListener('focusin', e => closePopups(e.target));
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !e.defaultPrevented) closePopups(null, true);
  });

  const top = document.getElementById('back-to-top');
  if (top) {
    const refresh = () => { top.hidden = window.scrollY < window.innerHeight; };
    top.addEventListener('click', () => {
      document.getElementById('main').focus({ preventScroll: true });
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({ top: 0, behavior: reduce ? 'instant' : 'smooth' });
    });
    window.addEventListener('scroll', refresh, { passive: true });
    window.addEventListener('pageshow', refresh);
    refresh();
  }
})();
