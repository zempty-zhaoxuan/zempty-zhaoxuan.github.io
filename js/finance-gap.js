(function () {
  'use strict';
  const widget = document.querySelector('[data-gap]');
  if (!widget) return;
  const field = id => widget.querySelector('#' + id);
  const inputs = ['basic', 'annual', 'extra', 'income'].map(field);
  const presets = { a: [2050, 1800, 850, 400], b: [2050, 1800, 850, 0], clear: [] };
  const formatter = new Intl.NumberFormat('en-SG', { maximumFractionDigits: 2 });
  const money = cents => formatter.format(cents / 100);

  // Work in integer cents on the annual time scale. Never re-use rounded monthly values.
  function cents(input) {
    const raw = input.value.trim();
    const valid = /^\d{1,10}(?:\.\d{1,2})?$/.test(raw);
    input.setAttribute('aria-invalid', String(!valid && raw !== ''));
    if (!valid) return null;
    const [whole, fraction = ''] = raw.split('.');
    return Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
  }

  function update() {
    const values = inputs.map(cents);
    const years = field('horizon').value.trim();
    const badYear = years !== '' && !/^\d{1,3}$/.test(years);
    field('horizon').setAttribute('aria-invalid', String(badYear));
    const alert = field('gap-alert');
    const results = field('gap-results');
    const invalid = values.includes(null) || badYear;
    results.hidden = invalid;
    alert.hidden = !invalid;
    alert.textContent = !invalid ? '' : badYear ? '请填 0–999 的整数年，或留空。' :
      inputs.some(i => i.getAttribute('aria-invalid') === 'true') ?
        '金额须为非负数字，整数部分最多 10 位，小数最多 2 位。请勿输入逗号。' :
        '请填完四项金额。没有这项收支时，请填 0。';
    if (invalid) {
      results.querySelectorAll('strong, span[id], p').forEach(el => { el.textContent = ''; });
      return;
    }
    const [basic, annual, extra, income] = values;
    const base = (basic - income) * 12 + annual;
    const plus = base + extra * 12;
    const show = (key, delta) => {
      const gap = Math.max(0, delta);
      field('annual-' + key).textContent = money(gap);
      field('monthly-' + key).textContent = (delta < 0 ? '月均结余 ' : '月均缺口 ') + money(Math.round(Math.abs(delta) / 12));
      field('bar-' + key).style.width = (plus > 0 ? gap / plus * 100 : 0) + '%';
    };
    show('base', base);
    show('plus', plus);
    field('gap-compare').textContent = plus <= 0 ? '目前的稳定收入可以覆盖两档预算。' :
      '理想档每年需比基本档多筹 ' + money(plus - Math.max(0, base)) + ' 新元。';
  }

  widget.querySelectorAll('[data-load]').forEach(button => {
    button.addEventListener('click', () => {
      const preset = presets[button.dataset.load];
      inputs.forEach((input, i) => { input.value = preset[i] === undefined ? '' : preset[i]; });
      field('horizon').value = '';
      update();
    });
  });
  widget.addEventListener('input', update);
  update();
  widget.querySelector('.gap-controls').hidden = false;
})();
