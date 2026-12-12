(function () {
  'use strict';

  function languageFor(pre, code) {
    const candidates = [pre, code, pre.parentElement, pre.closest('.highlighter-rouge')];
    for (const element of candidates) {
      if (!element) continue;
      const languageClass = Array.from(element.classList).find(function (name) {
        return name.startsWith('language-');
      });
      if (languageClass) return languageClass.slice('language-'.length);
    }
    return 'code';
  }

  function fallbackCopy(text) {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.cssText = 'position:fixed;inset:0;width:1px;height:1px;opacity:0;pointer-events:none';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    let succeeded = false;
    try { succeeded = document.execCommand('copy'); }
    catch (error) { succeeded = false; }
    finally { textarea.remove(); }
    return succeeded;
  }

  async function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch (error) { /* The fallback works in older or restricted browsers. */ }
    }
    return fallbackCopy(text);
  }

  function init() {
    document.querySelectorAll('.posts .entry table').forEach(table => {
      const region = document.createElement('div');
      region.className = 'table-scroll';
      region.tabIndex = 0;
      region.setAttribute('role', 'region');
      region.setAttribute('aria-label', '表格，可左右滚动');
      table.before(region);
      region.appendChild(table);
    });

    document.querySelectorAll('.posts .entry pre').forEach(pre => {
      const code = pre.querySelector('code') || pre;
      const language = languageFor(pre, code);
      const wrapper = document.createElement('div');
      wrapper.className = 'code-block-wrapper';
      const controls = document.createElement('div');
      controls.className = 'code-controls';
      pre.before(wrapper);
      wrapper.append(controls, pre);
      pre.tabIndex = 0;

      const label = document.createElement('span');
      label.className = 'code-language';
      label.textContent = language === 'plaintext' ? 'text' : language;

      const wrap = document.createElement('button');
      wrap.type = 'button';
      wrap.className = 'wrap-code-button';
      wrap.setAttribute('aria-pressed', 'false');
      wrap.textContent = '换行';
      wrap.addEventListener('click', () => {
        const active = wrapper.classList.toggle('wrapped');
        wrap.setAttribute('aria-pressed', String(active));
        wrap.textContent = active ? '不换行' : '换行';
        document.dispatchEvent(new Event('reading-layout'));
      });

      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'copy-code-button';
      button.textContent = '复制';
      button.setAttribute('aria-live', 'polite');
      controls.append(label, wrap, button);

      let resetTimer;
      button.addEventListener('click', async function () {
        const succeeded = await copyText(code.textContent);
        clearTimeout(resetTimer);
        button.textContent = succeeded ? '已复制' : '已选中，请复制';
        button.classList.toggle('copied', succeeded);
        button.focus({ preventScroll: true });
        if (!succeeded) {
          const range = document.createRange();
          range.selectNodeContents(code);
          const selection = window.getSelection();
          selection.removeAllRanges();
          selection.addRange(range);
        }
        resetTimer = setTimeout(function () {
          button.textContent = '复制';
          button.classList.remove('copied');
        }, 1500);
      });
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
