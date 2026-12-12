(function () {
  'use strict';
  const root = document.documentElement;
  const entry = document.querySelector('.posts .entry');
  const tools = document.querySelector('.reader-tools');
  if (!entry || !tools) return;
  const picker = tools.querySelector('.size-picker');
  const toc = tools.querySelector('.post-toc');
  const wide = window.matchMedia('(min-width: 993px)');
  const mast = document.querySelector('.site-mast');
  const offset = () => mast.offsetHeight + (wide.matches ? 0 : tools.offsetHeight) + 24;

  function setSize(size, remember) {
    // Keep the block intersecting the top of the reading area in the same position.
    const y = offset();
    let anchor;
    let fraction = 0;
    if (remember && entry.getBoundingClientRect().top < y) {
      anchor = Array.from(entry.children).find(child => {
        const rect = child.getBoundingClientRect();
        return rect.height && rect.bottom > y;
      });
      if (anchor) {
        const rect = anchor.getBoundingClientRect();
        fraction = Math.max(0, (y - rect.top) / rect.height);
      }
    }
    root.dataset.readingSize = size;
    picker.querySelectorAll('[data-size]').forEach(button => {
      button.setAttribute('aria-pressed', String(button.dataset.size === size));
    });
    if (!remember) return;
    if (anchor) {
      const rect = anchor.getBoundingClientRect();
      window.scrollBy(0, rect.top + rect.height * fraction - y);
    }
    try {
      localStorage.setItem('zempty-font-size', size);
      picker.querySelector('[role="status"]').textContent = '';
    } catch {
      picker.querySelector('[role="status"]').textContent = '当前字号仅在本页生效。';
    }
    document.dispatchEvent(new Event('reading-layout'));
  }
  picker.hidden = false;
  setSize(root.dataset.readingSize || 'standard', false);
  picker.addEventListener('click', event => {
    const option = event.target.closest('[data-size]');
    if (option) setSize(option.dataset.size, true);
  });
  function syncSize() {
    try {
      const size = localStorage.getItem('zempty-font-size');
      setSize(['small', 'large'].includes(size) ? size : 'standard', false);
    } catch { /* Use the current page preference. */ }
  }
  window.addEventListener('storage', event => {
    if (event.key === 'zempty-font-size' || event.key === null) syncSize();
  });
  window.addEventListener('pageshow', event => { if (event.persisted) syncSize(); });

  entry.querySelectorAll('h2[id], h3[id], h4[id]').forEach(heading => {
    heading.tabIndex = -1;
    const anchor = document.createElement('a');
    anchor.className = 'heading-anchor';
    anchor.href = '#' + encodeURIComponent(heading.id);
    anchor.textContent = '#';
    anchor.setAttribute('aria-label', '链接到本节 · ' + heading.textContent.trim());
    heading.appendChild(anchor);
  });
  if (!toc) return;

  const list = toc.querySelector('.toc-list');
  const current = toc.querySelector('.current-chapter');
  const items = [];
  let group;
  for (const link of list.querySelectorAll('a')) {
    const heading = document.getElementById(decodeURIComponent(link.hash.slice(1)));
    if (!heading) continue;
    if (heading.tagName === 'H2') {
      group = { title: link.textContent, row: link.parentElement, children: [] };
    } else if (group) {
      group.children.push(link.parentElement);
    }
    items.push({ link, heading, group });
    link.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      if (!wide.matches) toc.open = false;
      heading.focus({ preventScroll: true });
    });
  }
  if (!items.length) return;

  function expand(chapter, open) {
    if (!chapter || !chapter.toggle) return;
    chapter.toggle.setAttribute('aria-expanded', String(open));
    chapter.toggle.setAttribute('aria-label', (open ? '收起' : '展开') + chapter.title);
    chapter.children.forEach(row => { row.hidden = !open; });
  }
  items.forEach(({ group, heading }) => {
    if (heading.tagName !== 'H2' || !group.children.length) return;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'chapter-toggle';
    button.textContent = '⌄';
    group.toggle = button;
    group.row.appendChild(button);
    button.addEventListener('click', () => expand(group, button.getAttribute('aria-expanded') !== 'true'));
    expand(group, false);
  });

  let active;
  function reveal() {
    if (!toc.open || !active) return;
    const rect = active.link.getBoundingClientRect();
    const panel = list.getBoundingClientRect();
    if (rect.top < panel.top || rect.bottom > panel.bottom) {
      list.scrollTop += rect.top - panel.top - list.clientHeight / 3;
    }
  }
  function update() {
    let match = items[0];
    const threshold = offset() + 2;
    for (const item of items) {
      if (item.heading.getBoundingClientRect().top > threshold) break;
      match = item;
    }
    if (active === match) return;
    if (active) active.link.removeAttribute('aria-current');
    if (active && active.group !== match.group) expand(active.group, false);
    active = match;
    expand(active.group, true);
    active.link.setAttribute('aria-current', 'location');
    current.textContent = active.link.textContent;
    reveal();
  }
  const adapt = () => {
    toc.open = wide.matches;
    update();
  };
  toc.addEventListener('toggle', () => {
    if (!toc.open) return;
    expand(active && active.group, true);
    reveal();
  });
  if (wide.addEventListener) wide.addEventListener('change', adapt);
  else wide.addListener(adapt);
  document.addEventListener('reading-layout', update);
  adapt();
})();
