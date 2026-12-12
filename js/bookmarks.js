(function () {
  'use strict';
  const key = 'zempty-saved-posts-v1';
  const list = document.getElementById('saved-items');
  const info = document.getElementById('saved-info');
  const clear = document.querySelector('[data-clear-saved]');
  const notice = document.getElementById('reading-notice');
  let timer;
  let saved = new Set();
  let storage = null;
  let temporary = false;

  // Only render posts and lessons from Jekyll. Storage contains their URLs, never form values.
  const library = new Map();
  if (list) {
    const template = document.getElementById('post-library');
    template.content.querySelectorAll('.post-card').forEach(row => {
      library.set(row.querySelector('[data-save-post]').dataset.savePost, row);
    });
  }

  function read(store) {
    const urls = JSON.parse(store.getItem(key) || '[]');
    return new Set(Array.isArray(urls) ? urls.filter(url => typeof url === 'string') : []);
  }

  for (const name of ['localStorage', 'sessionStorage']) {
    try {
      const store = window[name];
      saved = read(store);
      storage = store;
      temporary = name === 'sessionStorage';
      break;
    } catch { /* Private browsing may disable persistent storage. */ }
  }

  function announce(message) {
    clearTimeout(timer);
    notice.textContent = message;
    timer = setTimeout(() => { notice.textContent = ''; }, 2800);
  }

  function update() {
    if (list) {
      const rows = [...saved].reverse().map(url => library.get(url)).filter(Boolean);
      const empty = rows.length === 0;
      const lessons = rows.filter(row => row.hasAttribute('data-lesson')).length;
      const posts = rows.length - lessons;
      document.querySelector('.saved-empty').hidden = !empty;
      document.getElementById('saved-posts').hidden = empty;
      clear.hidden = !saved.size;
      info.textContent = [posts && posts + ' 篇文章', lessons && lessons + ' 节课', storageNote()].filter(Boolean).join(' · ');
      list.replaceChildren(...rows);
    }
    document.querySelectorAll('[data-save-post]').forEach(button => {
      const selected = saved.has(button.dataset.savePost);
      button.hidden = false;
      button.setAttribute('aria-pressed', String(selected));
      button.title = selected ? '从稍后读移除' : '加入稍后读';
    });
  }

  function storageNote() {
    if (!storage) return '无法保存书签，关闭或离开此页面后更改会丢失。';
    return temporary ? '仅保留在当前标签页。' : '保存在当前浏览器中。';
  }

  function change(mutator, message) {
    if (storage) {
      try { saved = read(storage); } catch { storage = null; }
    }
    mutator(saved);
    if (storage) {
      try {
        if (saved.size) storage.setItem(key, JSON.stringify([...saved]));
        else storage.removeItem(key);
      } catch { storage = null; }
    }
    update();
    announce(storage && !temporary ? message : message + '。' + storageNote());
  }

  document.addEventListener('click', event => {
    const button = event.target.closest('[data-save-post]');
    if (!button) return;
    const url = button.dataset.savePost;
    const index = list ? [...list.querySelectorAll('[data-save-post]')].indexOf(button) : -1;
    const remove = button.getAttribute('aria-pressed') === 'true';
    change(set => remove ? set.delete(url) : set.add(url), remove ? '已移出稍后读' : '已加入稍后读');
    if (list) {
      const remaining = list.querySelectorAll('[data-save-post]');
      (remaining[Math.min(index, remaining.length - 1)] || document.querySelector('.saved-empty a')).focus();
    }
  });

  if (clear) {
    const dialog = document.getElementById('clear-dialog');
    const clearAll = () => {
      change(set => set.clear(), '已清空稍后读');
      document.querySelector('.saved-empty a').focus();
    };
    clear.addEventListener('click', () => {
      if (!dialog.showModal) {
        if (window.confirm('清空稍后读中的全部书签？')) clearAll();
        return;
      }
      dialog.returnValue = '';
      dialog.showModal();
      document.body.classList.add('confirm-open');
    });
    dialog.addEventListener('close', () => {
      document.body.classList.remove('confirm-open');
      if (dialog.returnValue === 'clear') clearAll();
    });
  }

  function refresh() {
    if (storage) {
      try { saved = read(storage); } catch { storage = null; }
    }
    update();
  }
  window.addEventListener('storage', event => {
    if (event.storageArea === storage && (event.key === key || event.key === null)) refresh();
  });
  window.addEventListener('pageshow', event => { if (event.persisted) refresh(); });
  update();
})();
