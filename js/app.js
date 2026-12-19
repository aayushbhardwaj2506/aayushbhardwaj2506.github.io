// Page logic that does not need three.js: project list, HUD card, reveals,
// nav state, and choosing between the 3D runway (.fly) and the light mode (.lite).
import { projects } from './projects.js?v=50';

const root = document.documentElement;
const pad = (n) => String(n).padStart(2, '0');
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

function hasWebGL() {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

const narrow = matchMedia('(max-width: 760px)');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const webgl = hasWebGL();
const wantsLite = narrow.matches || reduced.matches || !webgl;

// Loaded in a narrow window, then made wider: reload into the runway.
narrow.addEventListener('change', (e) => {
  if (!e.matches && root.classList.contains('lite') && !reduced.matches && webgl) location.reload();
});

// ---- project markup (shared by the list and the HUD) ----
function projectBody(p) {
  const links = p.links
    .map((l) => `<a href="${esc(l.href)}" target="_blank" rel="noopener">${esc(l.label)} ↗</a>`)
    .join('');
  return `
    <span class="p-year">${esc(p.year)}</span>
    <p class="p-kind">${esc(p.kind)}</p>
    <h3 class="p-title">${esc(p.title)}</h3>
    ${p.award ? `<p class="p-award"><span aria-hidden="true">✦</span> ${esc(p.award)}</p>` : ''}
    <p class="p-sum">${esc(p.summary)}</p>
    ${p.note ? `<p class="p-note">${esc(p.note)}</p>` : ''}
    <ul class="p-tags">${p.tags.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
    ${links ? `<div class="p-links">${links}</div>` : ''}`;
}

const list = document.getElementById('work-list');
list.innerHTML = projects
  .map((p, i) => {
    const shot = p.shot
      ? `<div class="card-shot" style="background-image:url('${esc(p.shot)}')"><span class="card-num">${pad(i + 1)}</span></div>`
      : `<div class="card-shot blank"><span>${esc(p.title.split(' ')[0])}</span><span class="card-num">${pad(i + 1)}</span></div>`;
    return `<li class="card reveal">${shot}<div class="card-body">${projectBody(p)}</div></li>`;
  })
  .join('');
document.getElementById('work').style.setProperty('--n', projects.length);

// ---- HUD (runway info card) ----
const hud = document.getElementById('hud');
const hudBody = document.getElementById('hud-body');
const hudIdx = document.getElementById('hud-idx');
const hudBar = document.getElementById('hud-bar');
document.getElementById('hud-total').textContent = `/ ${pad(projects.length)}`;
let hudCurrent = -1;
let swapTimer = 0;

function setActive(i) {
  if (i === hudCurrent) return;
  const first = hudCurrent === -1;
  hudCurrent = i;
  clearTimeout(swapTimer);
  // screens alternate left/right (even = left), so the card sits on the other side
  const left = i % 2 === 1;
  const apply = () => {
    hudIdx.textContent = pad(i + 1);
    hudBody.innerHTML = projectBody(projects[i]);
    hud.classList.toggle('left', left);
    hud.classList.remove('moving');
  };
  if (first) apply();
  else {
    hud.classList.add('moving');
    swapTimer = setTimeout(apply, 220);
  }
}
function setProgress(p, visible) {
  hudBar.style.width = `${(p * 100).toFixed(1)}%`;
  hud.classList.toggle('on', visible);
}

// ---- big headings: wrap each word so it can rise on its own ----
// section headings: plain words break into letters that swing up out of a blur one by one;
// the italic word lands last, larger and glowing. Screen readers get the plain heading text.
function splitLetters(el) {
  el.setAttribute('aria-label', el.textContent.replace(/\s+/g, ' ').trim());
  let i = 0;
  const letters = (text) => {
    const word = document.createElement('span');
    word.className = 'wd';
    word.setAttribute('aria-hidden', 'true');
    for (const ch of text) {
      const c = document.createElement('span');
      c.className = 'ch';
      c.style.setProperty('--i', i++);
      c.textContent = ch;
      word.append(c);
    }
    return word;
  };
  for (const node of [...el.childNodes]) {
    if (node.nodeType === Node.TEXT_NODE) {
      const frag = document.createDocumentFragment();
      for (const part of node.textContent.split(/(\s+)/)) {
        if (!part) continue;
        frag.append(/^\s+$/.test(part) ? ' ' : letters(part));
      }
      node.replaceWith(frag);
    } else if (node.nodeType === Node.ELEMENT_NODE && node.tagName !== 'BR') {
      const wrap = document.createElement('span');
      wrap.className = 'wd ch-em';
      wrap.setAttribute('aria-hidden', 'true');
      wrap.style.setProperty('--i', i + 2);
      i += 4;
      node.replaceWith(wrap);
      wrap.append(node);
    }
  }
  el.style.setProperty('--n', i);
}
document.querySelectorAll('.big, .huge').forEach(splitLetters);
// once a heading has landed, drop the stagger so hovering letters reacts at once
new MutationObserver((list) => {
  for (const m of list) {
    const el = m.target;
    if (el.classList.contains('in') && !el.dataset.landed) {
      el.dataset.landed = '1';
      setTimeout(() => el.classList.add('landed'), 1600 + (+getComputedStyle(el).getPropertyValue('--n') || 0) * 32);
    }
  }
}).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['class'] });

// ---- cursor (mouse only) ----
if (matchMedia('(hover: hover) and (pointer: fine)').matches && !reduced.matches) {
  const dot = document.createElement('div');
  dot.className = 'cursor';
  dot.setAttribute('aria-hidden', 'true');
  document.body.append(dot);
  let x = -100, y = -100, cx = -100, cy = -100;
  addEventListener('pointermove', (e) => {
    x = e.clientX;
    y = e.clientY;
    dot.classList.add('on');
    dot.classList.toggle('big', !!e.target.closest?.('a, button'));
  }, { passive: true });
  document.addEventListener('pointerleave', () => dot.classList.remove('on'));
  const follow = () => {
    cx += (x - cx) * 0.22;
    cy += (y - cy) * 0.22;
    dot.style.transform = `translate(${cx}px, ${cy}px)`;
    requestAnimationFrame(follow);
  };
  follow();
}

// ---- statement: each word lights up as you scroll through it ----
const statement = document.getElementById('statement');
const statementText = statement.querySelector('.statement-text');
for (const node of [...statementText.childNodes]) {
  if (node.nodeType === Node.TEXT_NODE) {
    const frag = document.createDocumentFragment();
    for (const part of node.textContent.split(/(\s+)/)) {
      if (!part) continue;
      if (/^\s+$/.test(part)) { frag.append(' '); continue; }
      const w = document.createElement('span');
      w.className = 'sw';
      w.textContent = part;
      frag.append(w);
    }
    node.replaceWith(frag);
  } else if (node.nodeType === Node.ELEMENT_NODE) {
    node.classList.add('sw'); // gradient words light up as one piece
  }
}
const statementWords = [...statementText.querySelectorAll('.sw')];
const giantWord = document.querySelector('.giant span');
function onStory() {
  const run = Math.max(1, statement.offsetHeight - innerHeight);
  const p = Math.min(1, Math.max(0, (scrollY - statement.offsetTop + innerHeight * 0.35) / run));
  const lit = Math.round(p * 1.1 * statementWords.length);
  statementWords.forEach((w, i) => w.classList.toggle('lit', i < lit));
  const r = giantWord.parentElement.getBoundingClientRect();
  const q = (innerHeight - r.top) / (innerHeight + r.height); // 0 entering, 1 leaving
  if (q > -0.1 && q < 1.1) {
    giantWord.style.setProperty('--x', `${(22 - q * 58).toFixed(2)}%`);
    const fill = Math.min(1, Math.max(0, (q - 0.12) / 0.5));
    giantWord.style.setProperty('--fill', `${(fill * 100).toFixed(1)}%`);
    giantWord.parentElement.style.setProperty('--glow', `${(80 - q * 60).toFixed(1)}%`);
    // a slight lean while you scroll, settling back when you stop
    const v = scrollY - (onStory.lastY ?? scrollY);
    onStory.lastY = scrollY;
    onStory.skew = (onStory.skew ?? 0) * 0.8 + Math.max(-8, Math.min(8, -v * 0.08)) * 0.2;
    giantWord.style.setProperty('--skew', `${onStory.skew.toFixed(2)}deg`);
  }
  if (Math.abs(onStory.skew ?? 0) > 0.05 && !onStory.raf) {
    onStory.raf = requestAnimationFrame(() => { onStory.raf = 0; onStory(); });
  }
}
if (!reduced.matches) {
  addEventListener('scroll', onStory, { passive: true });
  addEventListener('resize', onStory);
  onStory();
}

// ---- reveal on scroll ----
const io = new IntersectionObserver(
  (entries) => {
    for (const e of entries) {
      if (e.isIntersecting) {
        e.target.classList.add('in');
        io.unobserve(e.target);
      }
    }
  },
  { rootMargin: '0px 0px -8% 0px', threshold: 0.08 },
);
document.querySelectorAll('.reveal').forEach((el) => io.observe(el));

// ---- nav ----
const nav = document.getElementById('nav');
const onScroll = () => nav.classList.toggle('scrolled', scrollY > 40);
addEventListener('scroll', onScroll, { passive: true });
onScroll();

document.getElementById('year').textContent = new Date().getFullYear();
requestAnimationFrame(() => document.body.classList.add('loaded'));

// ---- mode ----
function goLite() {
  root.classList.remove('fly');
  root.classList.add('lite');
}

if (wantsLite) {
  goLite();
} else {
  root.classList.add('fly');
  import('./runway.js?v=50') // bump ?v= on every change so browsers fetch the new file
    .then((m) => m.start({ projects, setActive, setProgress }))
    .catch((err) => {
      console.warn('3D runway unavailable, using the light layout.', err);
      goLite();
    });
}
