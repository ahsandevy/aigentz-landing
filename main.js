const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
document.documentElement.classList.add('js');
if (!still) document.documentElement.classList.add('anim');

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

/* ---------- This morning's list: the account only changes on your yes ---------- */
const changes = $$('.chg');
$('#list').addEventListener('click', e => {
  const button = e.target.closest('.chg button');
  if (!button) return;
  const row = button.closest('.chg'), yes = row.classList.toggle('yes');
  button.textContent = yes ? 'Undo' : 'Approve';
  $('#said').textContent = yes ? `Approved. ${row.dataset.said}` : 'Undone. The account is back as it was.';
  const done = changes.filter(c => c.classList.contains('yes'));
  const worth = done.reduce((sum, c) => sum + +c.dataset.worth, 0).toLocaleString('en-US');
  $('#tally').textContent = done.length ? `${done.length} of 3 approved, est. $${worth}/mo` : 'Sample store, nothing changed yet';
});

/* ---------- Three bars draw in: agents first, you last ---------- */
const bars = $('.bars');
new IntersectionObserver((en, ob) => en.forEach(e => {
  if (e.isIntersecting) { bars.classList.add('in'); ob.disconnect(); }
}), { threshold: .2 }).observe(bars);

/* ---------- Budget: three ways to count ---------- */
const modes = {
  reported: { title: 'Revenue per $1 spent, as each platform reports it', note: 'Each platform grades its own work. Meta, Google and TikTok can all claim the same order.', v: { google: 4.87, meta: 4.02, tiktok: 2.44 } },
  click: { title: 'Revenue per $1 spent, by last click in Google Analytics', note: 'Now each order is counted once. TikTok’s $2.44 turns into $1.03.', v: { google: 3.80, meta: 2.21, tiktok: 1.03 } },
  next: { title: 'Revenue from the next $1 you spend, with likely range', note: 'An extra dollar rarely earns what the average one did. This is the figure AIgentZ uses to suggest where budget should move.', v: { google: 2.96, meta: 1.59, tiktok: .56 } },
};
const range = { google: [2.58, 3.34], meta: [1.37, 1.81], tiktok: [.43, .70] };
function setMode(m) {
  const d = modes[m];
  $('#chart').dataset.mode = m;
  $('#chartTitle').textContent = d.title;
  $('#modeNote').textContent = d.note;
  $$('.seg button').forEach(b => b.setAttribute('aria-pressed', b.dataset.mode === m));
  $$('.row').forEach(r => {
    const k = r.dataset.k;
    r.style.setProperty('--v', d.v[k]);
    r.style.setProperty('--lo', range[k][0]);
    r.style.setProperty('--hi', range[k][1]);
    $('.row-val', r).textContent = `$${d.v[k].toFixed(2)}`;
  });
}
$('.seg').addEventListener('click', e => e.target.dataset.mode && setMode(e.target.dataset.mode));
setMode('reported');

/* ---------- Product tour: one panel, six steps, plays until you take over ---------- */
// Where to look on each 1440 x 900 screen: centre, zoom, and where the pointer lands.
const views = {
  connect: { x: 720, y: 300, zoom: 1.9, at: [650, 353] },
  overview: { x: 880, y: 440, zoom: 1.3, at: [1010, 382] },
  today: { x: 560, y: 400, zoom: 1.7, at: [470, 330] },
  evidence: { x: 1150, y: 640, zoom: 1.7, at: [940, 871] },
  plan: { x: 1060, y: 330, zoom: 1.7, at: [922, 452] },
  brief: { x: 900, y: 330, zoom: 1.4, at: [1005, 142] },
};
const tourWin = $('#tourWin'), pointer = $('.cursor', tourWin);
let zoomTimer;
function look(key) {
  const v = views[key], offset = (c, size) => clamp(.5 - c / size * v.zoom, 1 - v.zoom, 0) * 100;
  const tx = offset(v.x, 1440), ty = offset(v.y, 900);
  $$('.shot', tourWin).forEach(s => {
    const on = s.dataset.shot === key;
    s.classList.toggle('on', on);
    if (!on) s.style.transform = '';
  });
  $$('.steps li').forEach(li => {
    const on = li.dataset.step === key;
    li.classList.toggle('on', on);
    $('button', li).setAttribute('aria-expanded', on);
  });
  pointer.classList.remove('press');
  clearTimeout(zoomTimer);
  zoomTimer = setTimeout(() => {
    $(`[data-shot=${key}]`, tourWin).style.transform = `translate(${tx}%, ${ty}%) scale(${v.zoom})`;
    pointer.style.left = `${tx + v.at[0] / 14.4 * v.zoom}%`;
    pointer.style.top = `${ty + v.at[1] / 9 * v.zoom}%`;
    pointer.classList.add('press');
  }, still ? 0 : 420);
}
look('connect');

/* ---------- Scrolling ---------- */
const nav = $('.nav'), pageTop = el => el.getBoundingClientRect().top + scrollY;

/* The tour holds still while you scroll, and the scroll turns the steps. */
const order = Object.keys(views), run = $('.use-run'), pin = $('.use-pin'), tour = $('.tour');
let tourStart = 0, tourLength = 0, shown = 'connect';
function layTour() {
  const room = innerHeight - nav.offsetHeight, all = pin.offsetHeight, free = tour.offsetHeight > room - 12;
  // Too short a window to show the whole panel: leave it in the page, steps work by tapping.
  run.classList.toggle('free', free);
  tourLength = free ? 0 : innerHeight * .42 * order.length;
  const top = all <= room - 24 ? nav.offsetHeight + (room - all) / 2
    : nav.offsetHeight + (room - tour.offsetHeight) / 2 - (all - tour.offsetHeight);
  pin.style.setProperty('--pin', `${top}px`);
  run.style.height = free ? '' : `${all + tourLength}px`;
  tourStart = pageTop(run) - top;
}
function show(key) { if (key !== shown) look(shown = key); }
function scrollTour() {
  if (!tourLength) return;
  const at = clamp((scrollY - tourStart) / tourLength) * order.length, i = Math.min(order.length - 1, Math.floor(at));
  show(order[i]);
  tour.style.setProperty('--t', clamp(at - i));
}
$('.steps').addEventListener('click', e => {
  const li = e.target.closest('button') && e.target.closest('li');
  if (!li) return;
  show(li.dataset.step);
  if (tourLength) scrollTo({ top: tourStart + (order.indexOf(li.dataset.step) + .4) / order.length * tourLength, behavior: 'instant' });
  else setTimeout(() => li.scrollIntoView({ block: 'nearest' }), still ? 0 : 470);
});

/* The overview starts in pieces around the headline, and scrolling puts it together.
   Each piece: x, y, w, h on the 1440 x 900 screen, then where it starts. */
const pieces = [
  // [x, y, w, h], start on wide screens (x, y, turn), start on phones, how late it sets off
  [[0, 0, 240, 900], [-70, 90, -5], [-40, 210, -6], .1],
  [[264, 677, 764, 223], [170, 420, 3], [90, 640, 4], .2],
  [[1040, 677, 376, 223], [1090, 400, -6], [1010, 600, -6], .28],
  [[264, 249, 1152, 82], [330, 330, -2], [300, 560, -3], .14],
  [[264, 331, 575, 333], [215, 40, -4], [200, 270, 4], .05],
  [[839, 331, 577, 333], [870, 70, 5], [800, 330, -5], .1],
  // the six figures take the empty side of the headline: shares of that space
  [[264, 130, 185, 98], { at: [.04, .04], turn: -7 }, [10, -70, -7], 0],
  [[458, 130, 185, 98], { at: [.5, 0], turn: 4 }, [360, -100, 5], .04],
  [[651, 130, 185, 98], { at: [.93, .2], turn: 9 }, [740, -60, -4], .08],
  [[844, 130, 185, 98], { at: [.26, .4], turn: 5 }, [1100, -95, 7], .03],
  [[1038, 130, 185, 98], { at: [.72, .52], turn: -5 }, [520, 75, 6], .07],
  [[1230, 130, 186, 98], { at: [.06, .8], turn: -3 }, [960, 95, -5], .12],
];
const app = $('.app'), appRun = $('.app-run'), heroWin = $('#heroWin'), scene = $('.scene');
const ease = t => t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
let bits = [], heroEnd = 1, heroNow = -1, unit = 1;
if (!still) {
  const box = document.createElement('div');
  box.className = 'bits';
  box.setAttribute('aria-hidden', 'true');
  bits = pieces.map(([[x, y, w, h]]) => {
    const b = document.createElement('i');
    b.className = 'bit';
    b.style.cssText = `left:${x / 14.4}%;top:${y / 9}%;width:${w / 14.4}%;height:${h / 9}%;background-size:${144000 / w}% ${90000 / h}%;background-position:${w < 1440 ? x / (1440 - w) * 100 : 0}% ${h < 900 ? y / (900 - h) * 100 : 0}%`;
    return box.appendChild(b);
  });
  scene.prepend(box);
  app.classList.add('apart');
}
let starts = [];
function layHero() {
  if (!bits.length) return;
  const phone = innerWidth <= 640, hold = innerWidth > 960 ? innerHeight * .7 : 0, navH = nav.offsetHeight;
  unit = $('.bits').offsetWidth / 1440;
  scene.style.setProperty('--u', `${unit}px`);
  const top = navH + Math.max(12, (innerHeight - navH - app.offsetHeight) / 2);
  app.style.position = hold ? 'sticky' : '';
  app.style.top = hold ? `${top}px` : '';
  appRun.style.setProperty('--hold', `${hold}px`);
  const runTop = pageTop(appRun);
  heroEnd = hold ? runTop - top + hold * .55 : Math.max(160, runTop - innerHeight * .3);
  // the space beside the headline, in screen units measured from the window's corner
  const left = heroWin.getBoundingClientRect().left, text = Math.max(...$$('.hero h1, .hero .lede, .hero .cta-row .btn').map(textRight));
  const x0 = (text + 36 - left) / unit, x1 = (document.documentElement.clientWidth - 14 - left) / unit;
  const y0 = (navH + 26 - runTop) / unit, y1 = -70;
  starts = pieces.map(([[x, y, w, h], wide, small]) => {
    if (phone) return [small[0] - x, small[1] - y, small[2], .4];
    if (!Array.isArray(wide)) return [x0 + wide.at[0] * (x1 - x0 - w) - x, y0 + wide.at[1] * (y1 - y0 - h) - y, wide.turn];
    return [wide[0] - x, wide[1] - y, wide[2]];
  });
}
function textRight(el) {
  const r = document.createRange();
  r.selectNodeContents(el);
  return r.getBoundingClientRect().right;
}
function drawHero(p) {
  bits.forEach((b, i) => {
    const late = pieces[i][3], away = 1 - ease(clamp((p - late) / .68)), [x, y, turn, grow = 0] = starts[i];
    b.style.transform = `translate(${x * unit * away}px,${y * unit * away}px) rotate(${turn * away}deg) scale(${1 + grow * away})`;
  });
  const part = (a, b) => clamp((p - a) / (b - a));
  scene.style.setProperty('--ground', part(.7, .88));
  scene.style.setProperty('--open', 1 - part(.8, 1));
  scene.style.setProperty('--whole', part(.97, 1));
}
let ticking = false;
function frame() {
  const aim = clamp(scrollY / heroEnd);
  if (bits.length && aim !== heroNow) {
    // ease towards the scroll position, so a mouse wheel doesn't make it jump
    heroNow = heroNow < 0 || Math.abs(aim - heroNow) < .002 ? aim : heroNow + (aim - heroNow) * .2;
    drawHero(heroNow);
  }
  scrollTour();
  ticking = bits.length > 0 && heroNow !== aim;
  if (ticking) requestAnimationFrame(frame);
}
function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }
function lay() { layHero(); layTour(); heroNow = -1; onScroll(); }
addEventListener('scroll', onScroll, { passive: true });
addEventListener('resize', lay);
addEventListener('load', lay);
document.fonts.ready.then(lay);
lay();

/* ---------- The demo agenda follows the form ---------- */
$('#bookForm').addEventListener('input', () => {
  const picked = $$('#bookForm [name=platforms]:checked').map(i => i.value), ask = $('#f-see').value.trim(), line = $('#agendaAsk');
  $$('#agenda [data-for]').forEach(li => li.classList.toggle('skip-it', picked.length > 0 && !picked.includes(li.dataset.for)));
  line.textContent = ask || 'Whatever you want to see';
  line.classList.toggle('asked', !!ask);
});

/* ---------- Things that play when they arrive ---------- */
const money = (el, v) => { el.textContent = (el.dataset.pre || '') + Math.round(v).toLocaleString('en-US'); };
function countUp(el) {
  const to = +el.dataset.count, from = +(el.dataset.from || 0), t0 = performance.now();
  (function tick(now) {
    const p = clamp((now - t0) / 1300);
    money(el, from + (to - from) * (1 - (1 - p) ** 3));
    if (p < 1) requestAnimationFrame(tick);
  })(t0);
}
if (!still) {
  $$('[data-count]').forEach(el => money(el, +(el.dataset.from || 0)));
  const arrive = new IntersectionObserver(en => en.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add('seen');
    setTimeout(() => $$('[data-count]', e.target).forEach(countUp), 350);
    arrive.unobserve(e.target);
  }), { threshold: .25 });
  $$('[data-tile], .see, .printer').forEach(el => arrive.observe(el));
}

/* ---------- Example questions ---------- */
const answers = [
  ['Three terms are spending money but barely selling: $1,455 in this period. They read as low intent (“free”, “cheap”, “repair”), so blocking them is low risk.', 'Based on the Google Ads search terms report'],
  ['ROAS is 4.02x, down 2.4% on the previous 30 days, and each purchase costs 2.9% more. Most of it is creative fatigue on Meta, where two ads are being shown to the same people too often.', 'Based on all platforms, last 30 days against the 30 before'],
  ['Google. Its next dollar returns about $2.96, the best in your mix, and it’s missing 14% of eligible searches because the budget runs out.', 'Based on last-click revenue in Google Analytics'],
];
$('.chips').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  $$('.chips button').forEach(x => x.setAttribute('aria-pressed', x === b));
  $('#q').textContent = b.textContent;
  [$('#a').textContent, $('#src').textContent] = answers[b.dataset.q];
  if (!still) [$('#q'), $('.a')].forEach((el, i) => el.animate(
    [{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }],
    { duration: 380, delay: i * 380, easing: 'cubic-bezier(.2,.75,.2,1)', fill: 'backwards' }));
});

/* phone menu */
{
  const bar = $('.nav'), btn = $('.menu-btn');
  if (bar && btn) {
    const set = (open) => {
      bar.classList.toggle('open', open);
      btn.setAttribute('aria-expanded', open);
      btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    };
    btn.addEventListener('click', () => set(!bar.classList.contains('open')));
    $$('#navMenu a').forEach((a) => a.addEventListener('click', () => set(false)));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && bar.classList.contains('open')) { set(false); btn.focus(); } });
    document.addEventListener('click', (e) => { if (!bar.contains(e.target)) set(false); });
    matchMedia('(min-width: 961px)').addEventListener('change', (m) => { if (m.matches) set(false); });
  }
}
