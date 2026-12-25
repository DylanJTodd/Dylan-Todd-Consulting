import { engine } from './scene.js?v=1';
import { way } from './way.js?v=1';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement, still = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, k) => a + (b - a) * k, ease = k => { k = clamp(k); return k * k * (3 - 2 * k); }, span = (v, a, b) => clamp((v - a) / (b - a));
const hx = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255), mix3 = (a, b, k) => a.map((v, i) => mix(v, b[i], k));

/* ---------- one long ride: night to morning, tangle to cloth ---------- */
const stage = $('#stage'), pin = $('.pin'), canvas = $('#gl'), bar = $('.bar'), panels = $$('.panel');
const NAMES = ['Find what works', 'Make a lot', 'Write the guide', 'Check everything', 'Run it on new work'];
panels.slice(1).forEach((p, k) => { const r = document.createElement('ol'); r.className = 'rail'; r.setAttribute('aria-hidden', 'true'); r.innerHTML = NAMES.map((n, i) => `<li data-n="${n}" class="${i === k ? 'on' : i < k ? 'past' : ''}"><button type="button" tabindex="-1" data-go="${i}">${n}</button></li>`).join(''); p.append(r); });

const G = [0, 62, 124, 186, 248], AT = [0, 1.2, 2.5, 3.8, 5.1, 6.4], END = 6.95, UNIT = .8;
const sky = (a, b, c, glow, at, size, k, stars) => ({ a: hx(a), b: hx(b), c: hx(c), glow: hx(glow), at, size, k, stars });
/* when, where the camera is, what it looks at, how far the picture sits to the side, how much it slows down there */
const RIDE = [
  { t: 0, eye: [2, 3, 60], to: [2, 0, 0], sh: .32, slow: .2 },
  { t: 1.2, eye: [-31, 3, 14], to: [0, 0, -1], sh: .16, slow: .35 },
  { t: 1.82, eye: [-1, 1, 5], to: [42, 1, 1], sh: .12, slow: 1 },
  { t: 2.5, eye: [98, 6, 50], to: [100, -2, 0], sh: .30, slow: .3 },
  { t: 3.8, eye: [142, 6, 21], to: [150, -2, 0], sh: .22, slow: .35 },
  { t: 5.1, eye: [188, 4, 48], to: [188, -1, 0], sh: .30, slow: .3 },
  { t: 5.72, eye: [243, 3, 9], to: [286, 0, 0], sh: .14, slow: 1 },
  { t: 6.4, eye: [308, 5, 60], to: [308, 0, 0], sh: .28, slow: .3 },
  { t: 6.95, eye: [326, 5, 60], to: [326, 0, 0], sh: .28, slow: .3 }
];
const SKIES = [
  sky('#021a20', '#07393d', '#0d5a58', '#2f9384', [.45, 0], .55, .55, 1), sky('#021a20', '#07393d', '#0d5a58', '#2f9384', [.5, 0], .6, .5, 1), sky('#10183a', '#33285a', '#6e3a68', '#e58a80', [.35, -.75], .7, .55, .8),
  sky('#2a2250', '#70396a', '#a8505f', '#ffb08c', [.55, -.2], .55, .6, .3), sky('#a6d2d6', '#fbe2cd', '#fff1df', '#ffffff', [.3, .1], .6, .7, 0), sky('#a9ddd6', '#dcf4ec', '#f6fbf8', '#ffffff', [.3, .2], .7, .7, 0)
], GROUND = ['#053331', '#053331', '#241b45', '#4a2a52', '#6b3a55', '#17615f'].map(hx);
const LOOK = { ink: hx('#c4efe0'), bad: hx('#ff6a45'), mess: hx('#7fa9a4'), day: 0, amount: [1, 1, 1, 1], pic: [262, 34] };

let vw = 1, vh = 1, phone = false, E = null, T = 0, hb = .68, touched = false, mx = 0, my = 0, px = 0, py = 0, dprMax = 2, qual = 1, live = false, edge = panels.map(() => ({ r: 0, b: 0 })), t0 = performance.now() / 1000;
const TAN = Math.tan(19 * Math.PI / 180);

function camera(T) {
  let i = 0; while (i < RIDE.length - 2 && T > RIDE[i + 1].t) i++; const a = RIDE[i], b = RIDE[i + 1], h = b.t - a.t, f = clamp((T - a.t) / h), f2 = f * f, f3 = f2 * f;
  const tan = (k, key, j) => { const p = RIDE[Math.max(0, k - 1)], q = RIDE[Math.min(RIDE.length - 1, k + 1)], v = x => j == null ? x[key] : x[key][j]; return (v(q) - v(p)) / (q.t - p.t || 1) * RIDE[k].slow; };
  const at = (key, j) => { const v = x => j == null ? x[key] : x[key][j]; return (2 * f3 - 3 * f2 + 1) * v(a) + (f3 - 2 * f2 + f) * h * tan(i, key, j) + (-2 * f3 + 3 * f2) * v(b) + (f3 - f2) * h * tan(i + 1, key, j); };
  return { eye: [0, 1, 2].map(j => at('eye', j)), to: [0, 1, 2].map(j => at('to', j)), sh: at('sh') };
}
const near = T => { let k = 0; while (k < 4 && T > AT[k + 1]) k++; return [k, ease(span(T, AT[k] + .35, AT[k + 1] - .25))]; };
/* on phones the words are on top, so the picture gets the space under them */
const under = () => { const [k, f] = near(T), b = mix(edge[k].b, edge[k + 1].b, f), h = Math.min(vh, innerHeight) - b; return { b, mid: 1 - 2 * (b + h * .5) / vh }; };
const lens = () => { const c = camera(T), w = [mx * 2.2, my * -1.6]; if (phone) { const u = under(), far = 1 + .62 * span(Math.abs(c.eye[2]), 20, 55); c.eye = c.eye.map((v, j) => c.to[j] + (v - c.to[j]) * far); c.shift = [0, u.mid]; c.quiet = [1 - 0, 0, 0, 0]; const y = -(1 - 2 * u.b / vh); c.quiet = [y - .02, y + .22, T < 1 ? .10 : .04, 1]; } else { const k0 = T, r = mix(edge[near(T)[0]].r, edge[Math.min(5, near(T)[0] + 1)].r, near(T)[1]), x = r / vw * 2 - 1; c.shift = [c.sh, -.03]; c.quiet = [x - .02, x + .36, k0 < 1 ? .13 : .04, 0]; } c.eye[0] += w[0]; c.eye[1] += w[1]; return c; };
/* the hero gate follows the bar */
const heroGate = c => { const as = vw / vh, d = c.eye[2] - c.to[2]; return c.to[0] + ((hb * 2 - 1) - c.shift[0]) * d * TAN * as; };
function frame(t) {
  const c = lens(), [k, f] = near(T), s = SKIES[k], n = SKIES[k + 1], open = ease(T / 1.05), g0 = T < 1.05 ? heroGate({ ...c, eye: c.eye }) : 0, base = T < 1.05 ? mix(clamp(g0, -34, 34), 0, open) : 0, gates = G.map(g => base + g * open);
  /* only draw as much thread as the camera can see */ const dz = c.eye[2] - c.to[2], len = Math.hypot(...c.eye.map((v, j) => v - c.to[j])), wide = mix(92, Math.min(92, Math.abs(dz) * TAN * vw / vh * 1.55 + 16), Math.pow(Math.abs(dz) / len, 3));
  E.camera(c.eye, c.to, 38, c.shift);
  E.draw({ ...LOOK, t, gates, tight: phone ? 1.9 : 1, frame: [18.5, 11], ground: mix3(GROUND[k], GROUND[k + 1], f), sky: { a: mix3(s.a, n.a, f), b: mix3(s.b, n.b, f), c: mix3(s.c, n.c, f), glow: mix3(s.glow, n.glow, f), at: phone ? [0, -.3] : mix3(s.at, n.at, f), size: mix(s.size, n.size, f), k: mix(s.k, n.k, f), stars: mix(s.stars, n.stars, f), turn: T * .25 }, span: [c.to[0] - wide, c.to[0] + wide], quiet: c.quiet, n: Math.round((phone ? 170 : 240) * qual), fine: (T > .5 && T < 2 ? 3.4 : 2.6) * qual, thick: phone ? .10 : .085, gap: phone ? .5 : .42 });
  /* words */
  panels.forEach((p, i) => { const d = T - AT[i], o = i === 0 ? 1 - span(T, .16, .42) : i === 5 ? span(d, -.62, -.40) : span(d, -.60, -.38) * (1 - span(d, .40, .60)); if (still.matches) return; p.style.visibility = o > .01 ? 'visible' : 'hidden'; p.inert = o < .5; p.style.opacity = o; const b = i ? says[i] : $('.herotext'); if (b) b.style.transform = `translate3d(0,${((i === 0 ? -T : -d) * 46).toFixed(1)}px,0)`; });
  const here = near(T)[0] + (near(T)[1] > .5 ? 1 : 0); for (const [i, el, at] of TAGS) { const q = i === here ? E.toPx(at(t)) : null, on = q && q[2] > 4 ? 1 - span(Math.abs(T - AT[i]), .22, .42) : 0; el.style.opacity = on; if (on) el.style.transform = `translate3d(${clamp(q[0] - el.offsetWidth / 2, phone ? 8 : edge[i].r + 14, vw - el.offsetWidth - 8).toFixed(1)}px,${clamp(q[1] - 20, (phone ? edge[i].b : 70) + 4, vh - 60).toFixed(1)}px,0)`; }
  /* the grip on the bar */
  const p = E.toPx([base, 0, 0]), on = T < .14; bar.classList.toggle('hero', on); bar.style.opacity = on ? 1 : 0; bar.style.transform = `translate3d(${p[0].toFixed(1)}px,${p[1].toFixed(1)}px,0)`;
}
const says = panels.map(p => $('.say', p));
const TAGS = [[2, $('.p2 .tag'), t => { const x = 98; return [x, -2.9 + Math.sin(x * .11 + 5.1 + t * .3) * 1.1 + 3.4, 13]; }], [4, $('.p4 .tag'), () => [186, 8, 11.6]], [5, $('.p5 .tag'), () => [314, -11.5, 4]]].filter(a => a[1]);

function measure() {
  const r = (live ? pin : panels[0]).getBoundingClientRect(); vw = r.width; vh = r.height; phone = vw < 900 || vw / vh < 1.05; root.classList.toggle('phone', phone); if (live) stage.style.height = (END * UNIT * innerHeight + vh) + 'px';
  edge = panels.map((p, i) => { const o = p.getBoundingClientRect(), b = i ? says[i] : $('.herotext'), old = b.style.transform; b.style.transform = 'none'; const right = Math.max(...$$('h1,h2,p', b).map(x => { const g = document.createRange(); g.selectNodeContents(x); return g.getBoundingClientRect().right; })), out = { r: right - o.left, b: b.getBoundingClientRect().bottom - o.top + 14 }; b.style.transform = old; return out; });
}

/* ---------- contact: the tangle straightens out as the form gets filled in ---------- */
const art = $('.reach'), artIn = $('.reach-in'), fields = $$('#form input[required], #form textarea'); let fill = 0;
const CORAL = { ink: hx('#06201e'), bad: hx('#fff3ee'), mess: hx('#06201e'), ground: hx('#e4502c'), day: 1, amount: [0, 0, 0, 0], pic: [900, 34], sky: { ...sky('#ff6a45', '#ff6a45', '#ff6a45', '#ff6a45', [0, 0], .5, 0, 0), flat: 1 } };
function contact(t) { const r = artIn.getBoundingClientRect(), w = r.width, h = r.height; if (w < 2) return; const want = hold != null ? hold : fields.filter(f => f.value.trim() && f.checkValidity()).length / fields.length; fill += ((still.matches ? want : want) - fill) * (still.matches ? 1 : .04);
  E.size(w, h, Math.min(devicePixelRatio || 1, dprMax)); const as = w / h, d = 62 * Math.max(1, .95 / as), half = d * TAN * as, g = mix(half * .55, -half * .82, fill); E.camera([mx * 2, 2 - my * 1.5, d], [0, 0, 0], 38, [0, 0]);
  E.draw({ ...CORAL, t, gates: [g, g, g, g, g], tight: 1.5, span: [-half - 24, half + 24], quiet: w > 860 || as < 1.3 && innerWidth > 860 ? [-1, -.45, 0, 0] : null, n: Math.round(200 * qual), thick: .10, fine: 3 * qual, noGlow: true }); }

/* ---------- start ---------- */
let seenStage = true, seenArt = false, raf = 0, last = 0, slow = 0, frames = 0, home = 'pin';
function place(where) { if (home === where) return; home = where; (where === 'pin' ? pin : artIn).prepend(canvas); }
function tick(now) {
  raf = 0; if (held) return; if (document.hidden || !(seenStage || seenArt)) { last = 0; return; }
  const dt = last ? Math.min(100, now - last) : 16; last = now; const t = now / 1000; mx += (px - mx) * .05; my += (py - my) * .05;
  if (seenStage && live) {
    place('pin'); const want = clamp((-stage.getBoundingClientRect().top) / (innerHeight * UNIT), 0, END); T += (want - T) * (1 - Math.exp(-dt / 120)); if (Math.abs(want - T) < .0005) T = want;
    if (!touched) hb = (phone ? .52 : .69) + Math.sin((t - t0) * .5) * (phone ? .09 : .05);
    E.size(vw, vh, Math.min(devicePixelRatio || 1, dprMax)); frame(t);
  } else if (seenArt) { place('art'); contact(t); }
  /* if this device is struggling, draw fewer pixels */ frames++; slow = slow * .95 + dt * .05; if (frames > 50 && slow > 26 && dprMax > .8) { dprMax = Math.max(.75, Math.min(dprMax, devicePixelRatio || 1) * .78); qual = Math.max(.6, qual * .86); frames = 0; slow = 16; }
  raf = requestAnimationFrame(tick);
}
const wake = () => { if (!raf && live) raf = requestAnimationFrame(tick); };

/* one still picture of each step, for people who asked for less motion */
function snapshots() {
  measure(); if (!touched) hb = phone ? .52 : .68;
  const one = i => { const p = panels[i], c = $('canvas.snap', p) || p.insertBefore(Object.assign(document.createElement('canvas'), { className: 'snap' }), p.firstChild), r = p.getBoundingClientRect(); vw = r.width; vh = r.height; const d = Math.min(devicePixelRatio || 1, 2); E.size(vw, vh, d); c.width = E.w; c.height = E.h; T = AT[i]; frame(6); c.getContext('2d').drawImage(canvas, 0, 0); };
  panels.forEach((_, i) => one(i)); one(0); redraw = () => one(0); place('art'); canvas.style.display = 'block'; contact(1); fields.forEach(f => f.addEventListener('input', () => contact(1)));
}
let redraw = wake;

function start() {
  try { E = engine(canvas); } catch (e) { console.warn(e); E = null; } if (!E) { root.classList.add('flat'); return; }
  const im = new Image(); im.src = './img/woven.webp'; const got = im.decode().then(() => E.picture(im), () => 0);
  if (still.matches) { root.classList.add('still'); got.then(snapshots); let to; addEventListener('resize', () => { clearTimeout(to); to = setTimeout(snapshots, 200); }); return; }
  root.classList.add('live'); live = true; measure(); document.fonts && document.fonts.ready.then(measure);
  let lw = innerWidth; addEventListener('resize', () => { if (innerWidth !== lw || !phone) { lw = innerWidth; measure(); } wake(); });
  new IntersectionObserver(e => { seenStage = e[0].isIntersecting; wake(); }).observe(stage); new IntersectionObserver(e => { seenArt = e[0].isIntersecting; wake(); }, { rootMargin: '80px' }).observe(art);
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); live = false; root.classList.remove('live'); root.classList.add('flat'); stage.style.height = ''; panels.forEach(p => { p.removeAttribute('style'); p.inert = false; }); });
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { px = e.clientX / innerWidth * 2 - 1; py = e.clientY / innerHeight * 2 - 1; } }, { passive: true }); document.addEventListener('visibilitychange', wake); addEventListener('scroll', wake, { passive: true });
  wake(); if (location.hash === '#how') go(0, true);
}
window.dtc = { set: v => { T = v; }, get T() { return T; }, hold: (v, h) => { held = true; if (h != null) { hb = h; touched = true; } T = v; place('pin'); E.size(vw, vh, Math.min(devicePixelRatio || 1, 2)); frame(6); }, shoot: o => { held = true; T = o.T ?? 5; live = false; const as = vw / vh; E.camera(o.eye, o.to, o.fov || 38, o.sh || [0, 0], o.up); const [k, f] = near(T), s = SKIES[k], n = SKIES[k + 1], g = o.gates || G; E.size(vw, vh, 2); E.camera(o.eye, o.to, o.fov || 38, o.sh || [0, 0], o.up); E.draw({ ...LOOK, t: o.t || 6, gates: g, tight: o.tight || 1, frame: [18.5, 11], ground: mix3(GROUND[k], GROUND[k + 1], f), sky: { a: mix3(s.a, n.a, f), b: mix3(s.b, n.b, f), c: mix3(s.c, n.c, f), glow: mix3(s.glow, n.glow, f), at: [0, 0], size: .7, k: mix(s.k, n.k, f), stars: mix(s.stars, n.stars, f), turn: 0 }, span: [o.to[0] - 90, o.to[0] + 90], n: 260, fine: 3.4, thick: .085, gap: .42, ...(o.look || {}) }); }, form: v => { held = true; place('art'); fill = v; hold = v; contact(6); } };
let held = false, hold = null;

/* ---------- the bar ---------- */
const setBar = v => { hb = clamp(v, phone ? .08 : .50, .94); touched = true; bar.setAttribute('aria-valuenow', Math.round(hb * 100)); redraw(); };
{ let on = false; const at = e => { const r = panels[0].getBoundingClientRect(); setBar((e.clientX - r.left) / r.width); };
  bar.addEventListener('pointerdown', e => { if (e.button) return; on = true; bar.setPointerCapture(e.pointerId); bar.classList.add('grab'); at(e); e.preventDefault(); });
  bar.addEventListener('pointermove', e => on && at(e)); ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(n => bar.addEventListener(n, () => { on = false; bar.classList.remove('grab'); }));
  bar.addEventListener('keydown', e => { const k = { ArrowLeft: -.03, ArrowDown: -.03, ArrowRight: .03, ArrowUp: .03, PageDown: -.15, PageUp: .15 }[e.key]; if (k || e.key === 'Home' || e.key === 'End') { e.preventDefault(); setBar(e.key === 'Home' ? 0 : e.key === 'End' ? 1 : hb + k); } }); }

function go(k, now) { if (!live) { panels[k + 1].scrollIntoView({ behavior: still.matches ? 'auto' : 'smooth' }); return; } scrollTo({ top: stage.offsetTop + AT[k + 1] * UNIT * innerHeight, behavior: now ? 'instant' : 'smooth' }); }
document.addEventListener('click', e => { const g = e.target.closest('[data-go]'); if (g) { e.preventDefault(); go(+g.dataset.go); } });

/* ---------- things that run while they are on screen ---------- */
const whenSeen = (el, f, m = '0px') => el && new IntersectionObserver(es => es.forEach(e => f(e.isIntersecting)), { rootMargin: m }).observe(el);
$$('.in').forEach(el => { if (still.matches || !('IntersectionObserver' in window)) { el.classList.add('seen'); return; } new IntersectionObserver((es, o) => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('seen'); o.disconnect(); } }), { rootMargin: '0px 0px -12% 0px' }).observe(el); });

/* two apps, the same steps */
{ const d = $('.duel'), N = 6; let k = N - 1, id = 0, ran = false; const go = () => { ran = true; clearInterval(id); k = 0; put(); id = setInterval(() => { if (++k < N) put(); else clearInterval(id); }, 1250); }; const put = () => { d.dataset.s = k; $$('.steps li', d).forEach((l, i) => { l.classList.toggle('now', i === k); l.classList.toggle('done', i < k); }); }; put();
  if (!still.matches) whenSeen(d, on => { if (on && !ran) { go(); } }, '-22% 0px'); $('.rerun', d).onclick = go; }
{ const m = $('.dots'); m.innerHTML = Array.from({ length: 91 }, (_, i) => `<i style="--i:${i}" class="${[7, 23, 31, 40, 52, 66, 78, 12, 19, 35, 46, 59, 61, 73, 84, 88, 3].includes(i) ? 'no' : [27, 69].includes(i) ? 'back' : ''}"></i>`).join(''); }
{ const s = $('.ticks'); s.innerHTML = Array.from({ length: 65 }, (_, i) => `<i style="--i:${i}"></i>`).join(''); }

/* the two sheets on the efact story come apart as you scroll */
{ const x = $('.layers'); if (x && !still.matches) { let on = false; const f = () => { if (!on) return; const r = x.getBoundingClientRect(); x.style.setProperty('--k', ease(span(innerHeight - r.top, innerHeight * .25, innerHeight * .85)).toFixed(3)); }; whenSeen(x, v => { on = v; f(); }); addEventListener('scroll', f, { passive: true }); } }

/* the games */
{ const track = $('.reel'), slides = $$('.shot', track), dots = $('.reel-nav'), now = $('.reel-now'); let cur = 0;
  const upd = () => { const c = track.scrollLeft + track.clientWidth / 2; let best = 0, bd = 1e9; slides.forEach((s, i) => { const m = s.offsetLeft + s.offsetWidth / 2, d = (m - c) / s.offsetWidth; if (Math.abs(d) < bd) { bd = Math.abs(d); best = i; } if (!still.matches) { const q = clamp(d, -1.6, 1.6); s.style.setProperty('--r', (-q * 26).toFixed(2) + 'deg'); s.style.setProperty('--z', (-Math.abs(q) * 170).toFixed(1) + 'px'); s.style.setProperty('--o', (1 - Math.min(1, Math.abs(q)) * .45).toFixed(3)); } });
    if (best !== cur || !now.textContent) { cur = best; now.textContent = `${cur + 1} of ${slides.length}`; slides.forEach((s, i) => s.classList.toggle('on', i === cur)); const v = $('video', track); if (v) slides[cur].contains(v) && !still.matches ? v.play().catch(() => 0) : v.pause(); } };
  const to = i => { i = (i + slides.length) % slides.length; const s = slides[i]; track.scrollTo({ left: s.offsetLeft + s.offsetWidth / 2 - track.clientWidth / 2, behavior: still.matches ? 'auto' : 'smooth' }); };
  track.addEventListener('scroll', () => requestAnimationFrame(upd), { passive: true }); addEventListener('resize', upd); $('.prev', dots).onclick = () => to(cur - 1); $('.next', dots).onclick = () => to(cur + 1); track.addEventListener('keydown', e => { if (e.key === 'ArrowRight') { e.preventDefault(); to(cur + 1); } if (e.key === 'ArrowLeft') { e.preventDefault(); to(cur - 1); } });
  /* drag with a mouse */ let sx = 0, sl = 0, down = false; track.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse' || e.button) return; down = true; sx = e.clientX; sl = track.scrollLeft; }); addEventListener('pointermove', e => { if (!down) return; if (Math.abs(e.clientX - sx) > 4) track.classList.add('drag'); track.scrollLeft = sl - (e.clientX - sx); }); addEventListener('pointerup', e => { if (!down) return; down = false; const dx = e.clientX - sx; track.classList.remove('drag'); if (Math.abs(dx) > 40) to(cur === [...slides].findIndex(s => s.classList.contains('on')) && Math.abs(dx) < slides[0].offsetWidth * .5 ? cur + (dx < 0 ? 1 : -1) : cur); else if (Math.abs(dx) > 4) to(cur); else { const s = e.target.closest && e.target.closest('.shot'); if (s && s !== slides[cur]) to(slides.indexOf(s)); } });
  upd(); whenSeen(track, on => { const v = $('video', track); if (v && !on) v.pause(); else if (on) { now.textContent = ''; upd(); } }); }

/* the form */
{ const f = $('#form'), msg = $('.form-msg'), realSite = /(^|\.)dylantoddconsulting\.com$/.test(location.hostname);
  f.addEventListener('submit', async e => { e.preventDefault(); if (!f.reportValidity()) return; const b = $('button[type=submit]', f); msg.className = 'form-msg on';
    if (!realSite) { msg.textContent = 'This is a preview, so nothing was sent. On the real site this message goes straight to me.'; return; }
    b.disabled = true; msg.textContent = 'Sending your message.'; try { const r = await fetch(f.action, { method: 'POST', body: new FormData(f), headers: { Accept: 'application/json' } }); if (!r.ok) throw 0; f.reset(); msg.textContent = 'Thank you, I have it. Replies usually go out within a few business days.'; } catch (x) { msg.classList.add('err'); msg.textContent = 'That did not go through. Your message is still here, so please try once more, or book a call instead.'; } b.disabled = false; }); }
$('#menu')?.addEventListener('click', e => { const o = root.classList.toggle('menu'); e.currentTarget.setAttribute('aria-expanded', o); }); $$('.nav a').forEach(a => a.addEventListener('click', () => { root.classList.remove('menu'); $('#menu').setAttribute('aria-expanded', false); }));

start();

/* ---------- working with me: the thread draws itself across the four pictures ---------- */
{ const box = $('.way'), cs = $$('.way canvas'); let W = null, on = false, raf = 0, last = 0, d = 0, x = 0, y = 0, dpr = 1, slow = 16;
  const step = now => { raf = 0; if (!on || document.hidden) { last = 0; return; } const dt = last ? Math.min(60, now - last) : 16; last = now; slow = slow * .95 + dt * .05; if (slow > 28 && dpr > .8) { dpr *= .8; slow = 16; }
    let far = -1; cs.forEach((c, i) => { const r = c.getBoundingClientRect(); if (r.top < innerHeight * .82 && r.bottom > 0) far = i; }); if (far >= 0) d = Math.min(d + dt * .030, Math.max(d, W.marks[far]));
    x += (px - x) * .05; y += (py - y) * .05; W.draw(now / 1000, d, x, y, dpr); raf = requestAnimationFrame(step); }, wakeUp = () => { if (on && W && !raf) raf = requestAnimationFrame(step); };
  const begin = () => { if (W !== null) return; try { W = way(cs); } catch (e) { console.warn(e); } if (!W) { W = false; return; } dpr = Math.min(devicePixelRatio || 1, 2); box.classList.add('on'); };
  if (!still.matches) { new IntersectionObserver(e => { on = e[0].isIntersecting; if (on) begin(); wakeUp(); }, { rootMargin: '120px' }).observe(box); document.addEventListener('visibilitychange', wakeUp); }
  window.dtc.way = (t, v) => { begin(); on = false; W.draw(t, v ?? W.end, 0, 0, Math.min(devicePixelRatio || 1, 2)); }; }
