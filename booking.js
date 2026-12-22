/* Booking: our form first, then the Cal.com calendar with the answers filled in. */
(() => {
  const $ = s => document.querySelector(s);
  const link = (window.AIGENTZ_CAL_LINK || '').trim().replace(/^https?:\/\/(www\.)?cal\.com\//, '').replace(/^\/|\/$/g, '');
  const form = $('#bookForm'), calBox = $('#bookCal'), msg = $('#bookMsg');
  let booked = false, timer, run = 0;

  /* ---------- Checking the form ---------- */
  const rules = {
    name: v => v ? '' : 'Enter your name.',
    email: v => !v ? 'Enter your work email.' : /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? '' : 'Enter a full email address, like name@company.com.',
    site: v => !v ? 'Enter your website.' : /^(https?:\/\/)?([a-z0-9-]+\.)+[a-z]{2,}([/?#]\S*)?$/i.test(v) ? '' : 'Enter a website address, like yourstore.com.',
  };
  function check(name) {
    const input = form.elements[name], text = rules[name](input.value.trim());
    $('#e-' + name).textContent = text;
    text ? input.setAttribute('aria-invalid', 'true') : input.removeAttribute('aria-invalid');
    return !text;
  }
  Object.keys(rules).forEach(n => form.elements[n].addEventListener('input', e => {
    if (e.target.hasAttribute('aria-invalid')) check(n);
  }));

  /* ---------- Moving between steps ---------- */
  function step(n) {
    form.hidden = n !== 1;
    calBox.hidden = n !== 2;
    $('#bookIn').classList.toggle('picking', n === 2);
    $('#bookStep').textContent = n === 1 ? 'Your details' : 'Pick a time';
    $('#bookCount').textContent = `Step ${n} of 2`;
    $('#bookStep').focus({ preventScroll: true });
  }
  const toCard = () => requestAnimationFrame(() => $('#bookCard').scrollIntoView({ block: 'start' }));

  form.addEventListener('submit', e => {
    e.preventDefault();
    const bad = Object.keys(rules).filter(n => !check(n));
    if (bad.length) { form.elements[bad[0]].focus(); return; }
    const d = new FormData(form), get = k => (d.get(k) || '').trim();
    const ads = d.getAll('platforms').join(', '), see = get('see');
    // Everything goes in the booking notes, so Cal.com needs no custom questions.
    const notes = [`Website: ${get('site')}`, ads && `Runs ads on: ${ads}`, see && `Wants to see: ${see}`].filter(Boolean).join('\n');
    $('#bookWho').textContent = `Booking for ${get('name')}, ${get('email')}`;
    step(2);
    openCalendar({ name: get('name'), email: get('email'), notes });
    toCard();
  });
  $('#bookBack').addEventListener('click', () => { run++; clearTimeout(timer); step(1); toCard(); });

  /* ---------- The calendar ---------- */
  function loadCal() {
    if (window.Cal) return;
    // Cal.com's loader: queues calls until its script arrives.
    const push = (a, ar) => a.q.push(ar);
    const cal = window.Cal = function (...ar) {
      if (!cal.loaded) {
        cal.ns = {}; cal.q = cal.q || [];
        const s = document.createElement('script');
        s.src = 'https://app.cal.com/embed/embed.js';
        s.onerror = () => { s.remove(); delete window.Cal; failed(); };
        document.head.appendChild(s);
        cal.loaded = true;
      }
      if (ar[0] === 'init') {
        const api = function (...x) { push(api, x); }, ns = ar[1];
        api.q = api.q || [];
        if (typeof ns === 'string') { cal.ns[ns] = cal.ns[ns] || api; push(cal.ns[ns], ar); push(cal, ['initNamespace', ns]); } else push(cal, ar);
        return;
      }
      push(cal, ar);
    };
  }
  let lastQuery = '';
  function failed() {
    clearTimeout(timer);
    $('#calInline').replaceChildren();
    msg.innerHTML = 'The calendar didn’t load. <a target="_blank" rel="noopener">Open it in a new tab</a> to pick your time.';
    msg.querySelector('a').href = `https://cal.com/${link}?${lastQuery}`;
  }
  function openCalendar(config) {
    const box = $('#calInline'), ns = `demo${++run}`;
    booked = false;
    box.replaceChildren();
    $('#bookBack').hidden = false;
    if (!link) {
      msg.textContent = 'Online booking isn’t switched on yet, so nothing has been sent. Please check back soon.';
      return;
    }
    lastQuery = new URLSearchParams(config).toString();
    msg.textContent = 'Loading open times…';
    clearTimeout(timer);
    timer = setTimeout(failed, 15000);
    // A fresh target each time, so edited details always reach the calendar.
    const target = box.appendChild(document.createElement('div'));
    loadCal();
    window.Cal('init', ns, { origin: 'https://app.cal.com' });
    const cal = window.Cal.ns[ns];
    const on = (action, callback) => cal('on', { action, callback });
    on('linkReady', () => { clearTimeout(timer); if (!booked) msg.textContent = ''; });
    on('linkFailed', failed);
    on('bookingSuccessfulV2', () => {
      booked = true;
      $('#bookStep').textContent = 'You’re booked';
      $('#bookCount').textContent = 'Done';
      $('#bookBack').hidden = true;
      msg.textContent = 'Your demo is booked. Check your email for the details.';
    });
    cal('inline', { elementOrSelector: target, calLink: link, config: { layout: 'month_view', theme: 'light', ...config } });
    cal('ui', { theme: 'light', layout: 'month_view', cssVarsPerTheme: { light: { 'cal-brand': '#0f6e7a' }, dark: { 'cal-brand': '#2fa0ae' } } });
  }
})();
