{
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

/* ---------- Hero state machine ---------- */
const STATES = [
  {id:'q0', name:'Question', t:'Every project starts with a question', d:'For aiPHeed: which CALABARZON provinces are likely to reach high food-insecurity risk next quarter, and why?'},
  {id:'q1', name:'Data', t:'Only what was known at the time', d:'FNRI survey levels, prices, weather and Filipino and English news, using only data published before each forecast\'s issue date.'},
  {id:'q2', name:'Model', t:'Pick the model the problem needs', d:'LightGBM with SHAP explanations for aiPHeed; a ResNeXt-50 + LSTM network for VeriFeed\'s deepfake detection.'},
  {id:'q3', name:'Build', t:'Wrap it in real software', d:'FastAPI, Django REST and Flask APIs behind Vue 3 and React interfaces, plus a Chrome extension.'},
  {id:'q4', name:'Test', t:'Then try to break it', d:'Playwright scripts, API mocking and auth tests at Accur8; 329 backend integration tests in aiPHeed. A failure goes back to Build.'},
  {id:'q5', name:'Ship', t:'Accepted: it ships', d:'Live on Vercel, Render and Railway; VeriFeed is published on the Chrome Web Store and Microsoft Edge Add-ons.', accept:true},
];
const EDGES = [[0,1,'frame'],[1,2,'features'],[2,3,'serve'],[3,4,'verify'],[4,5,'pass'],[4,3,'fail']];
const TAPE = ['frame','features','serve','verify','fail','serve','verify','pass'];
const svg = $('#svg'), fig = $('#fig'), tapeEl = $('#tape'), cap = $('#caption'), mState = $('#m-state');
let pos = [], cur = 0, head = 0, timer = null, seen = new Set([0]), hotEdge = null, mx = 0, my = 0;

tapeEl.innerHTML = TAPE.map(s => `<span>${s}</span>`).join('');
const tapeCells = $$('span', tapeEl);

function layout(W, H) {
  const narrow = W < 520;
  if (!narrow) {
    const pad = 46, y1 = H * 0.36, y2 = H * 0.78, step = (W - pad * 2) / 3;
    return [[pad, y1],[pad + step, y1],[pad + step * 2, y1],[W - pad, y1],[W - pad - step * 0.9, y2],[pad + step * 0.6, y2]];
  }
  const xs = [W * 0.16, W * 0.5, W * 0.84], ys = [H * 0.22, H * 0.68];
  return [[xs[0], ys[0]],[xs[1], ys[0]],[xs[2], ys[0]],[xs[2], ys[1]],[xs[1], ys[1]],[xs[0], ys[1]]];
}
function edgePath(a, b, fail) {
  const [x1, y1] = pos[a], [x2, y2] = pos[b], r = 24;
  const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L;
  const sx = x1 + ux * r, sy = y1 + uy * r, ex = x2 - ux * (r + 5), ey = y2 - uy * (r + 5);
  const bend = fail ? 48 : 0, nx = uy, ny = -ux;
  const cx = (sx + ex) / 2 + nx * bend, cy = (sy + ey) / 2 + ny * bend;
  const mxp = (sx + 2 * cx + ex) / 4, myp = (sy + 2 * cy + ey) / 4, off = fail ? 14 : (Math.abs(uy) > .8 ? 24 : 11);
  return {d:`M${sx},${sy} Q${cx},${cy} ${ex},${ey}`, lx: mxp + nx * off, ly: myp + ny * off + 4};
}
function draw() {
  const W = fig.clientWidth, H = fig.clientHeight;
  if (!W || !H) return;
  pos = layout(W, H).map(([x, y]) => [x + mx * 6, y + my * 4]);
  let h = `<defs><marker id="ah" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="currentColor"/></marker></defs>`;
  h += `<path class="edge" d="M${pos[0][0] - 46},${pos[0][1]} L${pos[0][0] - 29},${pos[0][1]}" marker-end="url(#ah)" style="color:var(--muted)"/>`;
  EDGES.forEach(([a, b, s], i) => {
    const p = edgePath(a, b, s === 'fail');
    const hot = hotEdge === i ? ' hot' : '';
    h += `<path class="edge${hot}" d="${p.d}" marker-end="url(#ah)" style="color:${hot ? 'var(--red)' : 'var(--muted)'}"/><text class="elbl${hot}" x="${p.lx}" y="${p.ly}">${esc(s)}</text>`;
  });
  STATES.forEach((s, i) => {
    const [x, y] = pos[i];
    const cls = ['st', i === cur ? 'on' : '', seen.has(i) && i !== cur ? 'seen' : ''].join(' ');
    const below = (W < 520 ? i >= 3 : i >= 4) ? 44 : -36;
    h += `<g class="${cls}" data-i="${i}" tabindex="0" role="button" aria-label="${esc(s.name)} state${s.accept ? ', accepting' : ''}" aria-pressed="${i === cur}">
      <circle class="ring" cx="${x}" cy="${y}" r="24"/>${s.accept ? `<circle class="inner" cx="${x}" cy="${y}" r="19" style="stroke:${i === cur ? '#fff' : 'var(--ink)'}"/>` : ''}
      <text class="id" x="${x}" y="${y + 4}">${s.id}</text><text class="lbl" x="${x}" y="${y + below}">${esc(s.name)}</text></g>`;
  });
  svg.innerHTML = h;
}
function show(i, via) {
  cur = i; seen.add(i);
  const s = STATES[i];
  cap.innerHTML = `<b>${esc(s.t)}</b>${esc(s.d)}${s.accept && via === 'run' ? ' <span class="verdict">String accepted.</span>' : ''}`;
  mState.textContent = `State ${s.id} · ${s.name}${s.accept ? ' (accepting)' : ''}`;
  draw();
}
function step() {
  if (head >= TAPE.length) { reset(); return false; }
  const sym = TAPE[head];
  const ei = EDGES.findIndex(([a, , s]) => a === cur && s === sym);
  tapeCells.forEach((c, k) => { c.classList.toggle('read', k < head); c.classList.toggle('cur', k === head); });
  tapeCells[head].scrollIntoView({block:'nearest', inline:'nearest', behavior: reduce ? 'auto' : 'smooth'});
  head++;
  if (ei < 0) return false;
  hotEdge = ei; show(EDGES[ei][1], 'run');
  if (head >= TAPE.length) { tapeCells.forEach(c => { c.classList.add('read'); c.classList.remove('cur'); }); return false; }
  return true;
}
function stop() { clearInterval(timer); timer = null; $('#run').textContent = 'Run'; }
function run() {
  if (timer) { stop(); return; }
  if (head >= TAPE.length) reset();
  $('#run').textContent = 'Pause';
  if (!step()) { stop(); return; }
  timer = setInterval(() => { if (!step()) stop(); }, reduce ? 400 : 1100);
}
function reset() {
  stop(); head = 0; hotEdge = null; seen = new Set([0]);
  tapeCells.forEach(c => c.classList.remove('read', 'cur'));
  show(0); cap.innerHTML = '<b>Every project starts with a question</b>Press Run to read the input tape, or pick any state to see where it shows up in my work.';
}
$('#run').addEventListener('click', run);
$('#step').addEventListener('click', () => { stop(); step(); });
$('#reset').addEventListener('click', reset);
svg.addEventListener('click', e => { const g = e.target.closest('.st'); if (g) { stop(); hotEdge = null; show(+g.dataset.i); } });
svg.addEventListener('keydown', e => {
  const g = e.target.closest('.st'); if (!g) return;
  if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); stop(); hotEdge = null; show(+g.dataset.i); $(`.st[data-i="${g.dataset.i}"]`, svg)?.focus(); }
});
if (!reduce && matchMedia('(pointer: fine)').matches) {
  let raf = 0;
  fig.addEventListener('pointermove', e => {
    const r = fig.getBoundingClientRect();
    mx = (e.clientX - r.left) / r.width - .5; my = (e.clientY - r.top) / r.height - .5;
    if (!raf) raf = requestAnimationFrame(() => { raf = 0; if (!svg.contains(document.activeElement)) draw(); });
  });
  fig.addEventListener('pointerleave', () => { mx = my = 0; draw(); });
}
const figRO = new ResizeObserver(draw); figRO.observe(fig);
show(0); cap.innerHTML = '<b>Every project starts with a question</b>Press Run to read the input tape, or pick any state to see where it shows up in my work.';
if (!reduce) setTimeout(() => { if (!timer && head === 0) run(); }, 1400);

/* ---------- Skills ---------- */
const SK = [
  ['Languages', [
    ['python','Python','aiPHeed model and API, VeriFeed detection API, Bean There backend'],
    ['typescript','TypeScript','aiPHeed React dashboard'],
    ['javascript','JavaScript','VeriFeed extension, NieR: Automata, Mobilizer'],
    ['openjdk','Java','Java Programming I, University of Helsinki'],
    [null,'SQL','Bean There schema and queries (MySQL, SQLite)','SQL'],
    ['html5','HTML and CSS','Every front end here, including this site'],
  ]],
  ['Frontend', [
    ['vuedotjs','Vue 3','Bean There, VeriFeed website, NieR: Automata'],
    ['react','React','aiPHeed dashboard, Mobilizer'],
    ['vite','Vite','Build tool across the Vue and React projects'],
    ['tailwindcss','Tailwind CSS','aiPHeed, Bean There'],
    [null,'D3.js','NieR: Automata DFA animation','D3'],
    ['leaflet','Leaflet','aiPHeed province map'],
    ['googlechrome','Chrome Extension (MV3)','VeriFeed in-feed content script and popup'],
    [null,'Bootstrap','SpedHub accessible dashboards','B'],
  ]],
  ['Backend', [
    ['fastapi','FastAPI','aiPHeed forecast, explanation and report API'],
    ['django','Django REST Framework','Bean There API; VeriFeed web platform'],
    ['flask','Flask','VeriFeed detection API'],
    ['nodedotjs','Node.js and Express','Mobilizer records system'],
    [null,'REST API design and auth','JWT, OTP email verification, role-based permissions','API'],
  ]],
  ['Databases', [
    ['mysql','MySQL','Bean There production configuration'],
    ['sqlite','SQLite','aiPHeed, Mobilizer, Bean There development'],
    [null,'Schema design','Bean There cafés, reviews and favourites with rating recalculation','ER'],
  ]],
  ['Testing & QA', [
    [null,'Playwright','Accur8 internship test scripts; Mobilizer end-to-end tests','PW'],
    ['pytest','pytest','aiPHeed backend: 329 integration tests'],
    [null,'API and integration testing','API mocking and authentication testing at Accur8','API'],
    [null,'Test case design and bug reporting','Documented test cases in sprint cycles at Accur8','QA'],
  ]],
  ['ML & Data', [
    [null,'LightGBM','aiPHeed forecasting model (FINAL, RATE + MIND)','LG'],
    [null,'SHAP','Exact per-forecast contributions in aiPHeed','SH'],
    ['pandas','pandas','aiPHeed data pipelines'],
    ['scikitlearn','scikit-learn','aiPHeed evaluation'],
    ['pytorch','PyTorch','VeriFeed ResNeXt-50 + LSTM training'],
    ['opencv','OpenCV','VeriFeed frame extraction and face crops'],
    [null,'XLM-RoBERTa (NLP)','aiPHeed zero-shot scoring of Filipino and English news','NLP'],
  ]],
  ['Tools & Platforms', [
    ['git','Git and GitHub','Version control for every project'],
    ['docker','Docker','aiPHeed backend container'],
    ['vercel','Vercel','aiPHeed, VeriFeed, Bean There and NieR front ends'],
    ['render','Render','aiPHeed API'],
    ['railway','Railway','VeriFeed detection API'],
    ['figma','Figma','Lauviah hackathon prototype'],
    ['bitbucket','Bitbucket','Listed on my résumé'],
    [null,'Agile / Scrum','Sprint cycles during my internship','AG'],
  ]],
];
const tabs = $('#tabs'), panels = $('#panels');
tabs.innerHTML = SK.map(([n, items], i) => `<button role="tab" id="t${i}" aria-controls="p${i}" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}">${esc(n)}<small>${items.length}</small></button>`).join('');
panels.innerHTML = SK.map(([n, items], i) => `<div class="panel" role="tabpanel" id="p${i}" aria-labelledby="t${i}" ${i ? 'hidden' : ''}>${items.map(([ic, name, where, mono], k) =>
  `<div class="tile" style="animation-delay:${k * 40}ms"><span class="ic" aria-hidden="true">${ic ? `<svg><use href="assets/icons.svg#${ic}"/></svg>` : `<i>${esc(mono)}</i>`}</span><h4>${esc(name)}</h4><p>${esc(where)}</p></div>`).join('')}</div>`).join('');
function selectTab(i, focus) {
  $$('[role=tab]', tabs).forEach((b, k) => { b.setAttribute('aria-selected', k === i); b.tabIndex = k === i ? 0 : -1; });
  $$('[role=tabpanel]', panels).forEach((p, k) => { p.hidden = k !== i; if (k === i) { p.classList.remove('anim'); void p.offsetWidth; p.classList.add('anim'); } });
  if (focus) $(`#t${i}`).focus();
}
tabs.addEventListener('click', e => { const b = e.target.closest('[role=tab]'); if (b) selectTab(+b.id.slice(1)); });
tabs.addEventListener('keydown', e => {
  const i = +document.activeElement.id.slice(1), n = SK.length;
  if (e.key === 'ArrowRight') selectTab((i + 1) % n, true);
  else if (e.key === 'ArrowLeft') selectTab((i - 1 + n) % n, true);
  else if (e.key === 'Home') selectTab(0, true);
  else if (e.key === 'End') selectTab(n - 1, true);
  else return;
  e.preventDefault();
});

/* ---------- Navigation ---------- */
const top = $('#top'), nav = $('#nav'), ind = $('.ind', nav), menuBtn = $('.menu-btn');
const links = $$('a[href^="#"]', nav);
const secs = links.map(a => $(a.getAttribute('href')));
function moveInd(a) {
  if (!a) { ind.style.opacity = 0; return; }
  ind.style.opacity = 1; ind.style.left = a.offsetLeft + 12 + 'px'; ind.style.width = a.offsetWidth - 24 + 'px';
}
let active = null;
const spy = new IntersectionObserver(es => {
  es.forEach(e => { if (e.isIntersecting) active = e.target.id; });
  links.forEach(a => a.setAttribute('aria-current', a.getAttribute('href') === '#' + active));
  moveInd(links.find(a => a.getAttribute('href') === '#' + active));
}, {rootMargin:'-45% 0px -50% 0px'});
secs.forEach(s => s && spy.observe(s));
const heroSpy = new IntersectionObserver(([e]) => { if (e.isIntersecting) { active = null; links.forEach(a => a.setAttribute('aria-current', false)); moveInd(null); } }, {rootMargin:'-45% 0px -50% 0px'});
heroSpy.observe($('#home'));
function setMenu(open) {
  nav.classList.toggle('open', open); menuBtn.setAttribute('aria-expanded', open);
  menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
}
menuBtn.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
nav.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) { setMenu(false); menuBtn.focus(); } });
const toTop = $('#toTop');
addEventListener('scroll', () => { const y = scrollY; top.classList.toggle('scrolled', y > 8); toTop.classList.toggle('show', y > 900); }, {passive:true});
toTop.addEventListener('click', () => { scrollTo({top:0, behavior: reduce ? 'auto' : 'smooth'}); $('.mark').focus({preventScroll:true}); });
addEventListener('resize', () => moveInd(links.find(a => a.getAttribute('aria-current') === 'true')));

/* ---------- Reveal + bars ---------- */
const rv = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return;
  e.target.classList.add('in'); rv.unobserve(e.target);
  $$('[data-w]', e.target).forEach(b => b.style.width = b.dataset.w + '%');
}), {rootMargin:'0px 0px -8% 0px'});
$$('.rv').forEach(el => rv.observe(el));

/* ---------- Galleries ---------- */
$$('[data-gallery]').forEach(g => {
  const track = $('.shots', g), prev = $('[data-prev]', g), next = $('[data-next]', g);
  if (!track || !prev) return;
  const items = $$('.shot', track);
  const idx = () => Math.round(track.scrollLeft / (items[0].offsetWidth + 14));
  const go = d => { const i = Math.max(0, Math.min(items.length - 1, idx() + d)); track.scrollTo({left: items[i].offsetLeft - track.offsetLeft, behavior: reduce ? 'auto' : 'smooth'}); };
  const upd = () => { prev.disabled = track.scrollLeft < 8; next.disabled = track.scrollLeft + track.clientWidth > track.scrollWidth - 8; };
  prev.addEventListener('click', () => go(-1)); next.addEventListener('click', () => go(1));
  track.addEventListener('scroll', upd, {passive:true});
  track.addEventListener('keydown', e => { if (e.key === 'ArrowRight') { e.preventDefault(); go(1); } if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); } });
  const galRO = new ResizeObserver(upd); galRO.observe(track);
});

/* ---------- Lightbox ---------- */
const lb = $('#lb'), lbImg = $('#lb-img'), lbCap = $('#lb-cap');
let opener = null;
document.addEventListener('click', e => {
  const b = e.target.closest('[data-full]'); if (!b) return;
  opener = b; const img = $('img', b);
  lbImg.src = b.dataset.full; lbImg.alt = img.alt; lbCap.textContent = b.closest('figure')?.querySelector('figcaption')?.textContent || img.alt;
  if (lb.showModal) lb.showModal(); else window.open(b.dataset.full, '_blank');
});
$('#lb-close').addEventListener('click', () => lb.close());
lb.addEventListener('click', e => { if (e.target === lb) lb.close(); });
lb.addEventListener('close', () => opener?.focus());

/* ---------- Contact ---------- */
const toast = $('#toast');
let tt;
function say(msg) { toast.textContent = msg; toast.classList.add('show'); clearTimeout(tt); tt = setTimeout(() => toast.classList.remove('show'), 2400); }
$('#copy').addEventListener('click', async () => {
  const email = $('#email').textContent.trim();
  try { await navigator.clipboard.writeText(email); say('Email address copied'); $('#copy').textContent = 'Copied'; setTimeout(() => $('#copy').textContent = 'Copy', 2000); }
  catch { const r = document.createRange(); r.selectNodeContents($('#email')); const s = getSelection(); s.removeAllRanges(); s.addRange(r); say('Press Ctrl+C or ⌘C to copy'); }
});
$('#year').textContent = new Date().getFullYear();
}
