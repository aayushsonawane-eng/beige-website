document.documentElement.classList.add('js');
const $ = s => document.querySelector(s);
const $$ = s => document.querySelectorAll(s);

// Mobile navigation
$('.menu-btn').addEventListener('click', e => e.currentTarget.setAttribute('aria-expanded', $('#nav').classList.toggle('open')));

// Time in Bengaluru, whatever the visitor's time zone
const d = new Date(Date.now() + 330 * 60000);
const day = d.getUTCDay(), mins = d.getUTCHours() * 60 + d.getUTCMinutes(), today = d.toISOString().slice(0, 10);

// Listed hours: Mon-Sat noon to 12:30 am, Sunday noon to 3 am
const yesterday = (day + 6) % 7;
let status = 'Closed now. Opens at 12 noon';
if (mins < (yesterday === 0 ? 180 : 30)) status = `Open now until ${yesterday === 0 ? '3 am' : '12:30 am'}`;
else if (mins >= 720) status = `Open now until ${day === 0 ? '3 am' : '12:30 am'}`;
$$('[data-status]').forEach(el => el.textContent = `${status} (listed hours)`);

// Opens WhatsApp with a ready message. The visitor still has to press send.
const whatsapp = (number, lines) =>
  window.open(`https://wa.me/${number}?text=${encodeURIComponent(lines.filter(Boolean).join('\n'))}`, '_blank', 'noopener');
const TAG = '(Written on a student concept website)';

// Order list, kept for this browser tab only
let cart = {};
try { cart = JSON.parse(sessionStorage.getItem('beige-order')) || {}; } catch {}

function draw() {
  const entries = Object.entries(cart);
  $('#lines').replaceChildren(...entries.map(([name, qty]) => {
    const li = document.createElement('li');
    const label = document.createElement('span'); label.textContent = name;
    const controls = document.createElement('span');
    const step = (text, by, aria) => {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = text;
      b.setAttribute('aria-label', `${aria} ${name}`);
      b.onclick = () => change(name, by); return b;
    };
    const n = document.createElement('b'); n.textContent = qty;
    controls.append(step('−', -1, 'Remove one'), n, step('+', 1, 'Add one'));
    li.append(label, controls); return li;
  }));
  const total = entries.reduce((sum, [, q]) => sum + q, 0);
  $('#count').textContent = total;
  $('#cartOpen').hidden = total === 0;
  $('#empty').hidden = total > 0;
}
function change(name, by) {
  cart[name] = (cart[name] || 0) + by;
  if (cart[name] <= 0) delete cart[name];
  try { sessionStorage.setItem('beige-order', JSON.stringify(cart)); } catch {}
  draw();
}
$$('.add').forEach(b => b.addEventListener('click', () => {
  change(b.dataset.item, 1);
  b.textContent = 'Added'; b.classList.add('done');
  setTimeout(() => { b.textContent = 'Add to order'; b.classList.remove('done'); }, 1200);
}));
$('#cartOpen').addEventListener('click', () => $('#cart').showModal());
$('#cartClose').addEventListener('click', () => $('#cart').close());
$('#order').addEventListener('submit', e => {
  e.preventDefault();
  const f = e.target.elements, items = Object.entries(cart).map(([n, q]) => `${q} x ${n}`);
  if (!items.length) return;
  whatsapp(f.to.value, [`Hello Beige, I am ${f.who.value.trim()}. I would like to order:`, ...items,
    f.note.value.trim() && `Note: ${f.note.value.trim()}`, 'Please confirm price and availability.', TAG]);
});
draw();

// Table request
const reserve = $('#reserve');
if (reserve) {
  reserve.elements.date.min = today;
  reserve.addEventListener('submit', e => {
    e.preventDefault();
    const f = reserve.elements;
    const date = new Date(f.date.value + 'T00:00').toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' });
    whatsapp(f.to.value, [`Hello Beige, I am ${f.who.value.trim()}.`,
      `I would like a table for ${f.guests.value} on ${date} at ${f.time.value}.`,
      f.note.value.trim() && `Occasion: ${f.note.value.trim()}`, 'Is it available?', TAG]);
  });
}

// Menu filter
$$('[data-filter]').forEach(b => b.addEventListener('click', () => {
  $$('[data-filter]').forEach(x => x.setAttribute('aria-pressed', x === b));
  $$('[data-kind]').forEach(i => i.hidden = b.dataset.filter !== 'all' && i.dataset.kind !== b.dataset.filter);
}));

// Gallery viewer
const light = $('#light');
if (light) {
  $$('.shot').forEach(s => s.addEventListener('click', () => {
    const img = light.querySelector('img');
    img.src = s.dataset.full; img.alt = s.querySelector('img').alt; light.showModal();
  }));
  light.addEventListener('click', e => { if (e.target.tagName !== 'IMG') light.close(); });
}

// ---- 3D motion ----
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Cards lean toward the pointer (mouse only)
function lean(area, target, ax, ay, max, rest = 0) {
  area.addEventListener('pointermove', e => {
    if (calm || e.pointerType !== 'mouse') return;
    const r = area.getBoundingClientRect();
    target.style.setProperty(ay, `${((e.clientX - r.left) / r.width - .5) * max * 2}deg`);
    target.style.setProperty(ax, `${(.5 - (e.clientY - r.top) / r.height) * max}deg`);
  });
  area.addEventListener('pointerleave', () => { target.style.setProperty(ax, '0deg'); target.style.setProperty(ay, `${rest}deg`); });
}
$$('.dish, .chapter .arch').forEach(el => lean(el, el, '--tx', '--ty', 6));

// Photo ring: turns slowly, can be dragged, stepped or paused
const view = $('[data-ring]');
if (view) {
  const ring = view.querySelector('.ring'), pause = $('[data-pause]');
  let angle = 0, goal = null, dragX = null, paused = calm, visible = false, last = 0;
  const label = () => { pause.textContent = paused ? 'Play' : 'Pause'; pause.setAttribute('aria-pressed', paused); };
  label();
  new IntersectionObserver(([e]) => visible = e.isIntersecting).observe(view);
  view.addEventListener('pointerdown', e => { dragX = e.clientX; goal = null; view.setPointerCapture(e.pointerId); });
  view.addEventListener('pointermove', e => { if (dragX !== null) { angle += (e.clientX - dragX) * .25; dragX = e.clientX; } });
  ['pointerup', 'pointercancel'].forEach(t => view.addEventListener(t, () => dragX = null));
  $$('[data-turn]').forEach(b => b.addEventListener('click', () => {
    paused = true; label();
    goal = (Math.round((goal ?? angle) / 45) - Number(b.dataset.turn)) * 45;
  }));
  pause.addEventListener('click', () => { paused = !paused; goal = null; label(); });
  requestAnimationFrame(function tick(t) {
    const dt = Math.min(t - last, 50); last = t;
    if (goal !== null) { angle += calm ? goal - angle : (goal - angle) * .12; if (Math.abs(goal - angle) < .1) { angle = goal; goal = null; } }
    else if (!paused && visible && dragX === null) angle += dt * .006;
    ring.style.setProperty('--spin', `${angle}deg`);
    requestAnimationFrame(tick);
  });
}

// ---- opening animation: once per visit ----
const splash = $('#splash');
if (splash && document.documentElement.classList.contains('show-intro')) {
  try { sessionStorage.setItem('beige-intro', '1'); } catch {}
  const done = () => splash.remove();
  const timer = setTimeout(done, 3600);
  $('#skip').addEventListener('click', () => { clearTimeout(timer); done(); document.documentElement.classList.remove('show-intro'); });
}

// ---- order chooser ----
const chooser = $('#chooser');
$$('[data-order]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); chooser.showModal(); }));
chooser.addEventListener('click', e => { if (e.target === chooser || e.target.closest('[data-close]')) chooser.close(); });

// ---- appear on scroll ----
if (!calm && 'IntersectionObserver' in window) {
  const seen = new IntersectionObserver(entries => entries.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); }
  }), { threshold: .12 });
  $$('.intro p, .chapter > div, .head, .dish, .ways > div, .visit-row > *, .three > div, .shot, .lead > *, .book > *').forEach(el => {
    el.classList.add('reveal');
    el.style.setProperty('--wait', `${([...el.parentElement.children].indexOf(el) % 4) * .1}s`);
    seen.observe(el);
  });
}

// ---- cursor lamp light, hero depth and scroll progress ----
const bar = Object.assign(document.createElement('div'), { className: 'progress' });
document.body.append(bar);
addEventListener('scroll', () => {
  const max = document.documentElement.scrollHeight - innerHeight;
  bar.style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`;
}, { passive: true });
if (!calm && matchMedia('(pointer: fine)').matches) {
  const lamp = Object.assign(document.createElement('div'), { className: 'lamp' });
  document.body.append(lamp);
  const bg = $('.hero-bg img');
  addEventListener('pointermove', e => {
    lamp.classList.add('on');
    lamp.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`;
    if (bg) {
      bg.style.setProperty('--px', `${(.5 - e.clientX / innerWidth) * 18}px`);
      bg.style.setProperty('--py', `${(.5 - e.clientY / innerHeight) * 12}px`);
    }
  }, { passive: true });
  document.addEventListener('pointerleave', () => lamp.classList.remove('on'));
}
