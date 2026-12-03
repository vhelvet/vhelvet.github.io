{
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = matchMedia('(pointer: fine)').matches;
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ICON = id => `<svg aria-hidden="true"><use href="assets/icons.svg#${id}"/></svg>`;

/* ---------- Hero: constellation canvas ---------- */
const cv = $('#net'), ctx = cv.getContext('2d');
let W = 0, H = 0, dpr = 1, pts = [], mouse = {x: -999, y: -999}, heroOn = true, raf = 0;
function sizeNet() {
  const r = cv.getBoundingClientRect(); dpr = Math.min(devicePixelRatio || 1, 2);
  W = r.width; H = r.height; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const n = Math.round(Math.min(110, W * H / 14000));
  pts = Array.from({length: n}, () => ({x: Math.random() * W, y: Math.random() * H, vx: (Math.random() - .5) * .35, vy: (Math.random() - .5) * .35, r: Math.random() * 1.8 + .6, hub: Math.random() < .08}));
  if (reduce) frame();
}
function frame() {
  ctx.clearRect(0, 0, W, H);
  const L = 130;
  for (const p of pts) {
    if (!reduce) { p.x += p.vx; p.y += p.vy; if (p.x < 0 || p.x > W) p.vx *= -1; if (p.y < 0 || p.y > H) p.vy *= -1; }
    const dx = mouse.x - p.x, dy = mouse.y - p.y, d = Math.hypot(dx, dy);
    if (d < 180 && !reduce) { p.x += dx * .006; p.y += dy * .006; }
  }
  for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) {
    const a = pts[i], b = pts[j], d = Math.hypot(a.x - b.x, a.y - b.y);
    if (d < L) { ctx.strokeStyle = `rgba(255,120,190,${(1 - d / L) * .22})`; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
  }
  for (const p of pts) {
    const d = Math.hypot(mouse.x - p.x, mouse.y - p.y);
    if (d < 180) { ctx.strokeStyle = `rgba(255,46,147,${(1 - d / 180) * .7})`; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(mouse.x, mouse.y); ctx.stroke(); }
    ctx.fillStyle = p.hub ? '#ff2e93' : 'rgba(255,190,225,.75)';
    ctx.beginPath(); ctx.arc(p.x, p.y, p.hub ? p.r + 1.8 : p.r, 0, 7); ctx.fill();
    if (p.hub) { ctx.fillStyle = 'rgba(255,46,147,.15)'; ctx.beginPath(); ctx.arc(p.x, p.y, 10, 0, 7); ctx.fill(); }
  }
  if (!reduce && heroOn) raf = requestAnimationFrame(frame);
}
const hero = $('#home');
hero.addEventListener('pointermove', e => { const r = cv.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; });
hero.addEventListener('pointerleave', () => { mouse.x = mouse.y = -999; });
const netRO = new ResizeObserver(sizeNet); netRO.observe(cv);
const heroIO = new IntersectionObserver(([e]) => { heroOn = e.isIntersecting; cancelAnimationFrame(raf); if (heroOn && !reduce) raf = requestAnimationFrame(frame); });
heroIO.observe(hero);

/* ---------- Hero: parallax collage ---------- */
const stage = $('#stage');
if (fine && !reduce) {
  hero.addEventListener('pointermove', e => {
    const x = e.clientX / innerWidth - .5, y = e.clientY / innerHeight - .5;
    $$('[data-depth]', stage).forEach(el => { const d = +el.dataset.depth; el.style.transform = `translate(${-x * d}px,${-y * d}px) rotate(${x * d * .04}deg)`; });
  });
  hero.addEventListener('pointerleave', () => $$('[data-depth]', stage).forEach(el => el.style.transform = ''));
}

/* ---------- Hero: role rotator ---------- */
const roles = ['ML-powered web apps', 'automated test suites', 'full-stack systems', 'interactive visualizations'];
const rot = $('#rot');
if (!reduce) {
  let ri = 0, ci = roles[0].length, del = true;
  const tick = () => {
    const w = roles[ri];
    if (del) { ci--; if (ci <= 0) { del = false; ri = (ri + 1) % roles.length; } }
    else { ci++; if (ci >= roles[ri].length) { del = true; rot.textContent = roles[ri]; return setTimeout(tick, 2200); } }
    rot.textContent = roles[ri].slice(0, Math.max(ci, 0)) || '​';
    setTimeout(tick, del ? 35 : 70);
  };
  setTimeout(tick, 2600);
}

/* ---------- Marquee ---------- */
const TECH = [['python','Python'],['typescript','TypeScript'],['javascript','JavaScript'],['react','React'],['vuedotjs','Vue 3'],['fastapi','FastAPI'],['django','Django'],['flask','Flask'],['nodedotjs','Node.js'],['pytorch','PyTorch'],['scikitlearn','scikit-learn'],['pandas','pandas'],['tailwindcss','Tailwind'],['mysql','MySQL'],['sqlite','SQLite'],['pytest','pytest'],['docker','Docker'],['git','Git'],['vercel','Vercel'],['figma','Figma']];
const half = TECH.map(([i, n]) => `<span>${ICON(i)}${esc(n)}</span>`).join('');
$('#track').innerHTML = half + half;

/* ---------- Counters ---------- */
const cIO = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return; cIO.unobserve(e.target);
  const el = e.target, end = +el.dataset.count, dec = +(el.dataset.dec || 0), suf = el.dataset.suffix || '';
  if (reduce) return;
  const t0 = performance.now(), dur = 1400;
  const step = t => { const k = Math.min(1, (t - t0) / dur), v = end * (1 - Math.pow(1 - k, 3)); el.textContent = v.toFixed(dec) + suf; if (k < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}), {threshold: .6});
$$('[data-count]').forEach(el => cIO.observe(el));

/* ---------- Projects ---------- */
const P = [
  {id:'aipheed', name:'aiPHeed', kind:'ML forecasting · Thesis', url:'aipheed.vercel.app', live:'https://aipheed.vercel.app/', code:'https://github.com/vhelvet/aiPHeed', cs:'cs-aipheed',
   line:'Forecasts food-insecurity risk for 5 CALABARZON provinces, 1–2 quarters ahead.',
   tags:[['86.1% accuracy',1],['SHAP explanations'],['FastAPI'],['React + TypeScript'],['LightGBM']],
   icon:'<path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>',
   shots:[['aip-map','Risk map and regional forecast index'],['aip-shap','SHAP drivers behind a forecast'],['aip-news','Province detail with news context'],['aip-trend','Risk trends over time']]},
  {id:'verifeed', name:'VeriFeed', kind:'Computer vision · Browser extension', url:'verifeed.vercel.app', live:'https://verifeed.vercel.app/', code:'https://github.com/vhelvet/verifeed', cs:'cs-verifeed',
   line:'Flags deepfake videos right inside the Facebook feed.',
   tags:[['Chrome & Edge stores',1],['ResNeXt-50 + LSTM'],['PyTorch'],['Flask API']],
   icon:'<path d="M12 3l7 3v5c0 5-3.5 8.5-7 10-3.5-1.5-7-5-7-10V6z"/><path d="M9 12l2 2 4-4"/>',
   shots:[['vf-home','Project website'],['vf-verdict','Extension verdict: 98% manipulated',1],['vf-install','Install from Chrome or Edge'],['vf-about','How the extension works']]},
  {id:'bean', name:'Bean There', kind:'Full-stack · Local discovery', url:'bean-there-cd.vercel.app', live:'https://bean-there-cd.vercel.app/', code:'https://github.com/vhelvet/bean-there', cs:'cs-bean',
   line:'A café directory for Dasmariñas with search, reviews and favourites.',
   tags:[['Django REST API',1],['Vue 3 + Pinia'],['Tailwind'],['MySQL']],
   icon:'<path d="M4 9h13v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z"/><path d="M17 10h1.5a2.5 2.5 0 0 1 0 5H17M8 3v3M12 3v3"/>',
   shots:[['bt-home','Home'],['bt-directory','Café directory'],['bt-cafe','Café page with favourites'],['bt-about','Community feedback']]},
  {id:'nier', name:'NieR: Automata', kind:'Interactive simulator · Theory', url:'nier-automata-theory.vercel.app', live:'https://nier-automata-theory.vercel.app/', code:'https://github.com/vhelvet/NieR-Automata', cs:'cs-nier',
   line:'Watch regular expressions run as a DFA, CFG and PDA, step by step.',
   tags:[['Vue 3 + D3.js',1],['Animated DFA'],['PDA design']],
   icon:'<circle cx="5" cy="12" r="2.5"/><circle cx="19" cy="6" r="2.5"/><circle cx="19" cy="18" r="2.5"/><path d="M7.4 11l9.2-4M7.4 13l9.2 4"/>',
   shots:[['at-dfa','DFA mid-run with live state'],['at-regex','Pick an expression, test strings',1]]},
];
const plist = $('#plist'), pdetail = $('#pdetail'), screen = $('#screen'), dots = $('#dots'), capline = $('#capline'), purl = $('#purl');
plist.innerHTML = P.map((p, i) => `<button class="ptab" role="tab" id="pt${i}" aria-selected="${i === 0}" aria-controls="pdetail" tabindex="${i ? -1 : 0}"><span class="dot"><svg viewBox="0 0 24 24">${p.icon}</svg></span><strong>${esc(p.name)}</strong><small>${esc(p.kind)}</small><span class="prog"><b></b></span></button>`).join('');
let pi = 0, si = 0, cycle = null, inView = false;
const SHOT_MS = 3600;
function renderProject(i, focus) {
  pi = i; si = 0; const p = P[i];
  $$('.ptab', plist).forEach((b, k) => { b.setAttribute('aria-selected', k === i); b.tabIndex = k === i ? 0 : -1; });
  if (focus) $(`#pt${i}`).focus();
  pdetail.innerHTML = `<div class="swap"><p>${esc(p.line)}</p><ul class="tags">${p.tags.map(([t, h]) => `<li${h ? ' class="hl"' : ''}>${esc(t)}</li>`).join('')}</ul>
    <div class="plinks"><button class="btn small fill" type="button" data-cs="${p.cs}">Case study <span class="ar" aria-hidden="true">→</span></button>
    <a class="btn small ghost" href="${p.live}" target="_blank" rel="noopener">Live site ↗<span class="sr"> (opens in a new tab)</span></a>
    <a class="btn small ghost" href="${p.code}" target="_blank" rel="noopener">${ICON('github')}Code<span class="sr"> (opens in a new tab)</span></a></div></div>`;
  purl.textContent = p.url;
  screen.innerHTML = p.shots.map(([f, c, contain], k) => `<img class="${contain ? 'contain ' : ''}${k === 0 ? 'on' : ''}" src="assets/img/${f}-1600.webp" srcset="assets/img/${f}-800.webp 800w, assets/img/${f}-1600.webp 1600w" sizes="(max-width:1020px) 92vw, 700px" alt="${esc(p.name)}: ${esc(c)}" ${k ? 'loading="lazy"' : ''}>`).join('') + `<button class="zoom" type="button">Enlarge ⤢</button>`;
  dots.innerHTML = p.shots.map((s, k) => `<button type="button" aria-label="Screenshot ${k + 1}: ${esc(s[1])}" aria-current="${k === 0}"></button>`).join('');
  showShot(0); restart();
}
function showShot(k) {
  si = k; const p = P[pi];
  $$('img', screen).forEach((im, j) => im.classList.toggle('on', j === k));
  $$('button', dots).forEach((d, j) => d.setAttribute('aria-current', j === k));
  capline.textContent = p.shots[k][1];
  const bar = $(`#pt${pi} .prog b`);
  if (bar && !reduce) { bar.style.transition = 'none'; bar.style.width = (k / p.shots.length * 100) + '%'; void bar.offsetWidth; bar.style.transition = `width ${SHOT_MS}ms linear`; bar.style.width = ((k + 1) / p.shots.length * 100) + '%'; }
}
function restart() {
  clearInterval(cycle); if (reduce || !inView) return;
  cycle = setInterval(() => { const n = P[pi].shots.length; if (si + 1 < n) showShot(si + 1); else renderProject((pi + 1) % P.length); }, SHOT_MS);
}
plist.addEventListener('click', e => { const b = e.target.closest('.ptab'); if (b) renderProject(+b.id.slice(2)); });
plist.addEventListener('keydown', e => {
  const n = P.length; let k = null;
  if (e.key === 'ArrowRight' || e.key === 'ArrowDown') k = (pi + 1) % n;
  if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') k = (pi - 1 + n) % n;
  if (k !== null) { e.preventDefault(); renderProject(k, true); }
});
dots.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; showShot($$('button', dots).indexOf(b)); restart(); });
const frameEl = $('#frame');
frameEl.addEventListener('pointerenter', () => clearInterval(cycle));
frameEl.addEventListener('pointerleave', () => { frameEl.style.transform = ''; restart(); });
if (fine && !reduce) frameEl.addEventListener('pointermove', e => {
  const r = frameEl.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
  frameEl.style.transform = `rotateY(${x * 8}deg) rotateX(${-y * 6}deg)`;
});
screen.addEventListener('click', e => { if (e.target.closest('.zoom') || e.target.tagName === 'IMG') { const im = $$('img', screen)[si]; openLB(im.currentSrc || im.src, P[pi].shots[si][1], im.alt); } });
const showIO = new IntersectionObserver(([e]) => { inView = e.isIntersecting; inView ? restart() : clearInterval(cycle); }, {threshold: .35});
showIO.observe($('.show'));
renderProject(0);

/* ---------- Dialogs ---------- */
let lastFocus = null;
document.addEventListener('click', e => {
  const o = e.target.closest('[data-cs]');
  if (o) { const d = $('#' + o.dataset.cs); lastFocus = o; clearInterval(cycle); d.showModal(); return; }
  const c = e.target.closest('[data-close]'); if (c) c.closest('dialog').close();
  const f = e.target.closest('[data-full]'); if (f) { const im = $('img', f); openLB(f.dataset.full, im.alt, im.alt); }
});
$$('dialog.cs').forEach(d => {
  d.addEventListener('click', e => { if (e.target === d) d.close(); });
  d.addEventListener('close', () => { lastFocus?.focus(); restart(); });
});
const lb = $('#lb'), lbImg = $('#lb-img');
function openLB(src, cap, alt) { lbImg.src = src.replace('-800.webp', '-1600.webp'); lbImg.alt = alt || cap; $('#lb-cap').textContent = cap; lb.showModal(); }
$('#lb-close').addEventListener('click', () => lb.close());
lb.addEventListener('click', e => { if (e.target === lb) lb.close(); });

/* ---------- Certificates coverflow ---------- */
{
  const cf = $('#cf'), slides = $$('.cslide', cf), info = $('#cfInfo'), thumbs = $$('.cthumb'), prog = $('#cfProg');
  const N = slides.length, AUTO = 4800;
  let ci = 0, auto = null, visible = false, hover = false, dragX = null, dx = 0, moved = false;
  function place() {
    slides.forEach((s, i) => {
      let o = i - ci; if (o > N / 2) o -= N; if (o < -N / 2) o += N;
      s.style.setProperty('--o', o); s.style.setProperty('--a', Math.abs(o));
      s.style.zIndex = 10 - Math.abs(o);
      s.classList.toggle('on', o === 0); s.classList.toggle('far', Math.abs(o) > 2);
      s.setAttribute('aria-hidden', o !== 0); s.tabIndex = -1;
    });
    thumbs.forEach((t, i) => t.setAttribute('aria-current', i === ci));
    const s = slides[ci].dataset;
    info.innerHTML = `<div class="in"><span class="count">${ci + 1} of ${N}</span><p class="ck">${esc(s.kind)}</p><h3>${esc(s.title)}</h3><p class="cm">${esc(s.meta)}</p>
      <div class="acts"><button class="btn small fill" type="button" data-zoom>View full size ⤢</button>${s.verify ? `<a class="btn small ghost" href="${esc(s.verify)}" target="_blank" rel="noopener">Verify ↗<span class="sr"> (opens in a new tab)</span></a>` : ''}</div></div>`;
    if (!reduce) { prog.style.transition = 'none'; prog.style.width = '0%'; void prog.offsetWidth; if (auto) { prog.style.transition = `width ${AUTO}ms linear`; prog.style.width = '100%'; } }
  }
  const go = i => { ci = (i + N) % N; place(); };
  const zoom = () => { const s = slides[ci]; openLB(s.dataset.full, s.dataset.title, $('img', s).alt); };
  function play() { clearInterval(auto); auto = null; if (reduce || !visible || hover) { place(); return; } auto = setInterval(() => go(ci + 1), AUTO); place(); }
  $('#cfPrev').addEventListener('click', e => { e.stopPropagation(); go(ci - 1); play(); });
  $('#cfNext').addEventListener('click', e => { e.stopPropagation(); go(ci + 1); play(); });
  thumbs.forEach(t => t.addEventListener('click', () => { go(+t.dataset.go); play(); }));
  info.addEventListener('click', e => { if (e.target.closest('[data-zoom]')) zoom(); });
  cf.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight') { e.preventDefault(); go(ci + 1); play(); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); go(ci - 1); play(); }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); zoom(); }
  });
  cf.addEventListener('pointerdown', e => { if (e.target.closest('.cf-nav')) return; dragX = e.clientX; dx = 0; moved = false; cf.setPointerCapture(e.pointerId); });
  cf.addEventListener('pointermove', e => {
    if (dragX === null) return; dx = e.clientX - dragX;
    if (Math.abs(dx) > 6) { moved = true; cf.classList.add('dragging'); slides.forEach(s => s.style.setProperty('--drag', dx * .6 + 'px')); }
  });
  const end = e => {
    if (dragX === null) return;
    cf.classList.remove('dragging'); slides.forEach(s => s.style.removeProperty('--drag'));
    if (moved && Math.abs(dx) > 50) { go(ci + (dx < 0 ? 1 : -1)); play(); }
    else if (!moved) { const s = document.elementFromPoint(e.clientX, e.clientY)?.closest('.cslide'); if (s) { const i = +s.dataset.i; if (i === ci) zoom(); else { go(i); play(); } } }
    dragX = null;
  };
  cf.addEventListener('pointerup', end); cf.addEventListener('pointercancel', () => { dragX = null; cf.classList.remove('dragging'); slides.forEach(s => s.style.removeProperty('--drag')); });
  cf.addEventListener('pointerenter', () => { hover = true; play(); });
  cf.addEventListener('pointerleave', () => { hover = false; play(); });
  cf.addEventListener('focusin', () => { hover = true; play(); });
  cf.addEventListener('focusout', () => { hover = false; play(); });
  const cfIO = new IntersectionObserver(([e]) => { visible = e.isIntersecting; play(); }, {threshold: .4});
  cfIO.observe(cf);
  place();
}

/* ---------- Skills orbit ---------- */
const SK = [
  // [icon, name, category, where, mono]
  ['python','Python','Languages','aiPHeed, VeriFeed and Bean There backends'],
  ['typescript','TypeScript','Languages','aiPHeed React dashboard'],
  ['javascript','JavaScript','Languages','VeriFeed extension, NieR: Automata, Mobilizer'],
  ['openjdk','Java','Languages','Java Programming I, University of Helsinki'],
  [null,'SQL','Databases','Bean There schema and queries','SQL'],
  ['vuedotjs','Vue 3','Frontend','Bean There, VeriFeed site, NieR: Automata'],
  ['react','React','Frontend','aiPHeed dashboard, Mobilizer'],
  ['tailwindcss','Tailwind CSS','Frontend','aiPHeed, Bean There'],
  [null,'D3.js','Frontend','NieR: Automata DFA animation','D3'],
  ['leaflet','Leaflet','Frontend','aiPHeed province map'],
  ['googlechrome','Chrome Extension','Frontend','VeriFeed content script and popup (MV3)'],
  ['fastapi','FastAPI','Backend','aiPHeed forecast and report API'],
  ['django','Django REST','Backend','Bean There API; VeriFeed web platform'],
  ['flask','Flask','Backend','VeriFeed detection API'],
  ['nodedotjs','Node / Express','Backend','Mobilizer records system'],
  ['mysql','MySQL','Databases','Bean There configuration'],
  ['sqlite','SQLite','Databases','aiPHeed, Mobilizer'],
  [null,'Playwright','Testing','Accur8 internship scripts; Mobilizer E2E tests','PW'],
  ['pytest','pytest','Testing','aiPHeed: 329 backend integration tests'],
  [null,'API testing','Testing','API mocking and auth testing at Accur8','API'],
  [null,'LightGBM','ML','aiPHeed forecasting model','LGB'],
  [null,'SHAP','ML','Per-forecast explanations in aiPHeed','SHAP'],
  ['pytorch','PyTorch','ML','VeriFeed ResNeXt-50 + LSTM training'],
  ['opencv','OpenCV','ML','VeriFeed frame extraction and face crops'],
  ['pandas','pandas','ML','aiPHeed data pipelines'],
  ['scikitlearn','scikit-learn','ML','aiPHeed evaluation'],
  [null,'NLP','ML','XLM-RoBERTa zero-shot scoring of news in aiPHeed','NLP'],
  ['git','Git & GitHub','Tools','Version control on every project'],
  ['docker','Docker','Tools','aiPHeed backend container'],
  ['vercel','Vercel','Tools','All four live front ends'],
  ['render','Render','Tools','aiPHeed API hosting'],
  ['railway','Railway','Tools','VeriFeed API hosting'],
  ['figma','Figma','Tools','Lauviah hackathon prototype'],
];
const CATS = ['All','Languages','Frontend','Backend','Databases','Testing','ML','Tools'];
const RINGS = [{f:.42, dur:70, items:SK.slice(0, 9)}, {f:.66, dur:95, items:SK.slice(9, 21), r2:1}, {f:.9, dur:130, items:SK.slice(21)}];
const orbit = $('#orbit'), info = $('#info');
RINGS.forEach(R => {
  const ring = document.createElement('div');
  ring.className = 'ring' + (R.r2 ? ' r2' : ''); ring.style.setProperty('--dur', R.dur + 's');
  ring.style.width = ring.style.height = (R.f * 100) + '%';
  ring.innerHTML = R.items.map(([ic, n, c, w, mono], k) => {
    const a = k / R.items.length * Math.PI * 2 - Math.PI / 2;
    return `<button class="sk" type="button" data-cat="${c}" data-name="${esc(n)}" data-where="${esc(w)}" aria-label="${esc(n)}: ${esc(w)}" style="left:${50 + 50 * Math.cos(a)}%;top:${50 + 50 * Math.sin(a)}%;--dur:${R.dur}s"><span>${ic ? ICON(ic) : `<i>${esc(mono)}</i>`}</span></button>`;
  }).join('');
  orbit.appendChild(ring);
});
const cats = $('#cats');
cats.innerHTML = CATS.map((c, i) => `<button type="button" aria-pressed="${i === 0}">${c === 'ML' ? 'ML & Data' : c}</button>`).join('');
let curCat = 'All';
function setCat(c) {
  curCat = c;
  $$('button', cats).forEach((b, i) => b.setAttribute('aria-pressed', CATS[i] === c));
  orbit.classList.toggle('filtering', c !== 'All');
  $$('.sk', orbit).forEach(s => s.classList.toggle('hot', c !== 'All' && s.dataset.cat === c));
  if (c === 'All') info.innerHTML = `<strong>${SK.length} skills, all used in real projects</strong><p>Hover or tap any skill to see where I used it.</p>`;
  else { const list = SK.filter(s => s[2] === c); info.innerHTML = `<strong>${esc(c === 'ML' ? 'ML & Data' : c)}</strong><div class="list">${list.map(s => `<span>${esc(s[1])}</span>`).join('')}</div>`; }
}
cats.addEventListener('click', e => { const b = e.target.closest('button'); if (b) setCat(CATS[$$('button', cats).indexOf(b)]); });
const showSkill = s => { info.innerHTML = `<strong>${esc(s.dataset.name)}</strong><p>${esc(s.dataset.where)}</p>`; };
orbit.addEventListener('pointerover', e => { const s = e.target.closest('.sk'); if (s) showSkill(s); });
orbit.addEventListener('focusin', e => { const s = e.target.closest('.sk'); if (s) showSkill(s); });
orbit.addEventListener('click', e => { const s = e.target.closest('.sk'); if (s) showSkill(s); });
orbit.addEventListener('pointerleave', () => setCat(curCat));
setCat('All');

/* ---------- Nav ---------- */
const top = $('#top'), nav = $('#nav'), pill = $('.pill', nav), menuBtn = $('.menu-btn');
const links = $$('a[href^="#"]', nav);
function movePill(a) { if (!a) { pill.style.opacity = 0; return; } pill.style.opacity = 1; pill.style.left = a.offsetLeft + 'px'; pill.style.width = a.offsetWidth + 'px'; }
const spy = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return;
  const id = e.target.id === 'team' ? 'skills' : e.target.id;
  links.forEach(a => a.setAttribute('aria-current', a.getAttribute('href') === '#' + id));
  movePill(links.find(a => a.getAttribute('href') === '#' + id));
}), {rootMargin: '-45% 0px -50% 0px'});
['home','about','projects','skills','team','journey','certificates','contact'].forEach(id => spy.observe($('#' + id)));
function setMenu(open) { nav.classList.toggle('open', open); menuBtn.setAttribute('aria-expanded', open); menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu'); }
menuBtn.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
nav.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) { setMenu(false); menuBtn.focus(); } });
const prog = $('#progress'), toTop = $('#toTop');
addEventListener('scroll', () => {
  const y = scrollY, max = document.documentElement.scrollHeight - innerHeight;
  top.classList.toggle('scrolled', y > 10); toTop.classList.toggle('show', y > 900);
  prog.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
}, {passive: true});
toTop.addEventListener('click', () => { scrollTo({top: 0, behavior: reduce ? 'auto' : 'smooth'}); $('.mark').focus({preventScroll: true}); });
addEventListener('resize', () => movePill(links.find(a => a.getAttribute('aria-current') === 'true')));

/* ---------- Cursor + magnetic ---------- */
if (fine && !reduce) {
  const dot = $('.cur'), ring = $('.cur-ring'); let rx = 0, ry = 0, tx = 0, ty = 0;
  addEventListener('pointermove', e => { tx = e.clientX; ty = e.clientY; dot.style.transform = `translate(${tx}px,${ty}px)`; document.body.classList.add('has-cursor'); }, {passive: true});
  document.addEventListener('pointerleave', () => document.body.classList.remove('has-cursor'));
  (function loop() { rx += (tx - rx) * .18; ry += (ty - ry) * .18; ring.style.transform = `translate(${rx}px,${ry}px)`; requestAnimationFrame(loop); })();
  document.addEventListener('pointerover', e => ring.classList.toggle('big', !!e.target.closest('a,button,[role=tab]')));
  $$('.mag').forEach(b => {
    b.addEventListener('pointermove', e => { const r = b.getBoundingClientRect(); b.style.setProperty('--mx', (e.clientX - r.left - r.width / 2) * .25 + 'px'); b.style.setProperty('--my', (e.clientY - r.top - r.height / 2) * .35 + 'px'); });
    b.addEventListener('pointerleave', () => { b.style.setProperty('--mx', '0px'); b.style.setProperty('--my', '0px'); });
  });
}

/* ---------- Reveal ---------- */
const rv = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); rv.unobserve(e.target); } }), {rootMargin: '0px 0px -8% 0px'});
$$('.rv').forEach((el, i) => { el.style.transitionDelay = (el.closest('.why,.journey') ? (i % 4) * 90 : 0) + 'ms'; rv.observe(el); });

/* ---------- Contact ---------- */
const toast = $('#toast'); let tt;
const say = m => { toast.textContent = m; toast.classList.add('show'); clearTimeout(tt); tt = setTimeout(() => toast.classList.remove('show'), 2400); };
$('#copy').addEventListener('click', async () => {
  const email = $('#email').textContent.trim();
  try { await navigator.clipboard.writeText(email); say('Email copied to clipboard'); $('#copy').textContent = 'Copied ✓'; setTimeout(() => $('#copy').textContent = 'Copy', 2000); }
  catch { const r = document.createRange(); r.selectNodeContents($('#email')); const s = getSelection(); s.removeAllRanges(); s.addRange(r); say('Press Ctrl+C or ⌘C to copy'); }
});
$('#year').textContent = new Date().getFullYear();
}
