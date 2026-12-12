(function () {
  'use strict';
  const bar = document.getElementById('reading-progress');
  const entry = document.querySelector('.posts .entry');
  if (!bar || !entry) return;
  const header = document.querySelector('.site-mast');
  const tools = document.querySelector('.reader-tools');
  let scheduled = false;
  function update() {
    scheduled = false;
    const rect = entry.getBoundingClientRect();
    const inset = header.offsetHeight + (window.innerWidth <= 992 ? tools.offsetHeight : 0);
    const distance = Math.max(1, rect.height - window.innerHeight + inset);
    const fraction = Math.min(1, Math.max(0, (inset - rect.top) / distance));
    bar.style.transform = 'scaleX(' + fraction + ')';
    document.dispatchEvent(new Event('reading-layout'));
  }
  function requestUpdate() {
    if (!scheduled) {
      scheduled = true;
      window.requestAnimationFrame(update);
    }
  }
  window.addEventListener('scroll', requestUpdate, { passive: true });
  window.addEventListener('resize', requestUpdate);
  window.addEventListener('pageshow', requestUpdate);
  if ('ResizeObserver' in window) new ResizeObserver(requestUpdate).observe(entry);
  requestUpdate();
})();
