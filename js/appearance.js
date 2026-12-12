(function () {
  var theme = null;
  try {
    var stored = localStorage.getItem('theme');
    var legacy = localStorage.getItem('theme-preference');
    var normalize = function (value) {
      if (value === 'light' || value === 'light-theme') return 'light';
      if (value === 'dark' || value === 'dark-theme') return 'dark';
      return null;
    };
    theme = normalize(stored) || normalize(legacy);
    if (theme && (stored !== theme || legacy !== null)) {
      localStorage.setItem('theme', theme);
      localStorage.removeItem('theme-preference');
    }
    var size = localStorage.getItem('zempty-font-size');
    if (size === 'small' || size === 'large') document.documentElement.dataset.readingSize = size;
  } catch (e) { /* Storage can be unavailable in private browsing. */ }
  if (!theme) {
    theme = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  document.documentElement.classList.add(theme + '-theme');
  document.querySelector('meta[name="theme-color"]').content = theme === 'dark' ? '#0f1715' : '#fcfcf9';
})();
