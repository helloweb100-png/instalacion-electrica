/* ==========================================================
   Electromovilidad Sur Mty — script.js
   JS vanilla, sin dependencias. Cada módulo va aislado con try/catch
   para que un fallo no deje secciones vacías.
   ========================================================== */
(function () {
  'use strict';

  /* ---- ÚNICA constante de WhatsApp ---- */
  const WHATSAPP_NUMBER = "528134755163";
  const WA_DEFAULT_MSG = "Hola, vi su página y quiero cotizar la instalación de un cargador para mi coche eléctrico.";

  const html = document.documentElement;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const HOVER = window.matchMedia('(hover: hover)').matches;
  if (REDUCED) html.classList.add('rm');
  const safe = (name, fn) => { try { fn(); } catch (e) { if (window.console) console.warn('[' + name + ']', e); } };

  /* ---------- Planificador de scroll (un solo rAF) ---------- */
  const updaters = [];
  let ticking = false;
  function runUpdaters() { ticking = false; updaters.forEach(fn => { try { fn(); } catch (e) { } }); }
  function schedule() { if (!ticking) { ticking = true; requestAnimationFrame(runUpdaters); } }
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  const onScrollUpdate = fn => updaters.push(fn);

  function sceneProgress(el) {
    const r = el.getBoundingClientRect();
    const total = r.height - window.innerHeight;
    if (total <= 0) return 1;
    return clamp(-r.top / total, 0, 1);
  }

  /* ---------- WhatsApp ---------- */
  safe('whatsapp', () => {
    const num = String(WHATSAPP_NUMBER || '').replace(/\D/g, '');
    $$('[data-wa]').forEach(a => {
      if (!num) { a.hidden = true; return; }
      const msg = a.getAttribute('data-msg') || WA_DEFAULT_MSG;
      a.href = 'https://wa.me/' + num + '?text=' + encodeURIComponent(msg);
      a.target = '_blank';
      a.rel = 'noopener';
    });
    if (!num) {
      const f = $('#formBtn'); if (f) f.hidden = true;
    }
  });

  /* ---------- Cargador (spinner) ---------- */
  let readyDone = false;
  function setReady() {
    if (readyDone) return; readyDone = true;
    html.classList.add('is-ready');
  }
  safe('loader', () => {
    const loader = $('#loader'); const pct = $('#loaderPct');
    if (!loader) { setReady(); return; }
    if (REDUCED) { loader.style.display = 'none'; setReady(); return; }
    const t0 = performance.now(); const DUR = 1500;
    function step(now) {
      const p = clamp((now - t0) / DUR, 0, 1);
      const e = 1 - Math.pow(1 - p, 3);
      if (pct) pct.textContent = String(Math.round(e * 100));
      if (p < 1) requestAnimationFrame(step);
      else {
        loader.classList.add('is-flash');
        setTimeout(() => { setReady(); loader.classList.add('is-out'); }, 180);
        setTimeout(() => { loader.style.display = 'none'; }, 900);
      }
    }
    requestAnimationFrame(step);
    setTimeout(() => { setReady(); loader.style.display = 'none'; }, 2200);
  });

  /* ---------- Header, menú, progreso, rail, FAB ---------- */
  safe('chrome', () => {
    const burger = $('#burger'); const menu = $('#menu');
    function setMenu(open) {
      html.classList.toggle('menu-open', open);
      document.body.classList.toggle('menu-open', open);
      if (burger) { burger.setAttribute('aria-expanded', String(open)); burger.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú'); }
      if (menu) menu.setAttribute('aria-hidden', String(!open));
    }
    if (burger) burger.addEventListener('click', () => setMenu(!html.classList.contains('menu-open')));
    $$('#menu a').forEach(a => a.addEventListener('click', () => setMenu(false)));
    document.addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });
    window.addEventListener('resize', () => { if (window.innerWidth >= 1024) setMenu(false); });

    const bar = $('#progressBar'); const railFill = $('#railFill'); const railPct = $('#railPct');
    const cells = $$('#railBat i'); const fab = $('#fab');
    const navLinks = $$('.nav a'); const secs = navLinks.map(a => $(a.getAttribute('href')));
    onScrollUpdate(() => {
      const y = window.scrollY || window.pageYOffset;
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const p = clamp(y / max, 0, 1);
      html.classList.toggle('hh-s', y > 40);
      if (bar) bar.style.transform = 'scaleX(' + p.toFixed(4) + ')';
      if (railFill) railFill.style.transform = 'scaleY(' + p.toFixed(4) + ')';
      if (railPct) railPct.textContent = Math.round(p * 100) + ' %';
      cells.forEach((c, i) => c.classList.toggle('on', p >= (i + 1) / cells.length - 0.06));
      if (fab) fab.classList.toggle('is-wide', y > 600);
      const mid = window.innerHeight * 0.4; let cur = -1;
      secs.forEach((s, i) => { if (!s) return; const r = s.getBoundingClientRect(); if (r.top <= mid && r.bottom > mid) cur = i; });
      navLinks.forEach((a, i) => a.classList.toggle('is-cur', i === cur));
    });
  });

  /* ---------- Revelados con respaldo por geometría ---------- */
  const watchers = [];
  function onceInView(el, cb, margin) {
    const w = { el, cb, margin: margin || 0.92, done: false };
    watchers.push(w); return w;
  }
  function fire(w) { if (w.done) return; w.done = true; try { w.cb(); } catch (e) { } }
  function checkWatchers() {
    const vh = window.innerHeight;
    watchers.forEach(w => {
      if (w.done) return;
      const r = w.el.getBoundingClientRect();
      if (r.top < vh * w.margin && r.bottom > 0) fire(w);
    });
  }
  onScrollUpdate(checkWatchers);

  safe('reveal', () => {
    $$('[data-reveal]').forEach(el => {
      onceInView(el, () => {
        el.classList.add('in');
        setTimeout(() => { el.removeAttribute('data-reveal'); el.classList.remove('in'); }, 1600);
      });
    });
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(entries => {
        entries.forEach(en => {
          if (!en.isIntersecting) return;
          const w = watchers.find(x => x.el === en.target); if (w) fire(w);
          io.unobserve(en.target);
        });
      }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });
      watchers.forEach(w => io.observe(w.el));
    }
    window.addEventListener('load', () => { checkWatchers(); setTimeout(checkWatchers, 2000); });
    setTimeout(checkWatchers, 2000);
    checkWatchers();
  });

  /* ---------- Contadores ---------- */
  safe('counters', () => {
    $$('[data-count]').forEach(el => {
      const target = parseFloat(el.getAttribute('data-count'));
      const pre = el.getAttribute('data-pre') || ''; const suf = el.getAttribute('data-suf') || '';
      const fmt = n => pre + Math.round(n).toLocaleString('en-US') + suf;
      onceInView(el, () => {
        if (REDUCED) { el.textContent = fmt(target); return; }
        const t0 = performance.now(); const D = 1600;
        (function tick(now) {
          const p = clamp((now - t0) / D, 0, 1);
          const e = p === 1 ? 1 : 1 - Math.pow(2, -10 * p);
          el.textContent = fmt(target * e);
          if (p < 1) requestAnimationFrame(tick); else el.textContent = fmt(target);
        })(t0);
      }, 0.88);
    });
  });

  /* ---------- Marquesinas ---------- */
  safe('marquee', () => {
    $$('.mq__row').forEach(row => {
      const items = Array.from(row.children);
      items.forEach(li => { const c = li.cloneNode(true); c.setAttribute('aria-hidden', 'true'); row.appendChild(c); });
    });
  });

  /* ---------- Escena: promesa (palabras + batería) ---------- */
  safe('promise', () => {
    const sec = $('#promesa'); const scrub = $('#scrub'); const cellsG = $('#batCells');
    if (!sec || !scrub || !cellsG) return;
    const words = [];
    function wrapNode(node, cls) {
      Array.from(node.childNodes).forEach(ch => {
        if (ch.nodeType === 3) {
          const frag = document.createDocumentFragment();
          ch.textContent.split(/(\s+)/).forEach(tok => {
            if (!tok) return;
            if (/^\s+$/.test(tok)) { frag.appendChild(document.createTextNode(' ')); return; }
            const s = document.createElement('span'); s.className = 'sw' + (cls ? ' ' + cls : ''); s.textContent = tok;
            frag.appendChild(s); words.push(s);
          });
          node.replaceChild(frag, ch);
        } else if (ch.nodeType === 1 && ch.tagName === 'EM') { wrapNode(ch, 'k'); }
      });
    }
    wrapNode(scrub, '');
    const NS = 'http://www.w3.org/2000/svg'; const cells = [];
    for (let i = 0; i < 10; i++) {
      const r = document.createElementNS(NS, 'rect');
      r.setAttribute('x', '22'); r.setAttribute('width', '116'); r.setAttribute('height', '22'); r.setAttribute('rx', '6');
      r.setAttribute('y', String(258 - i * 25.5)); r.setAttribute('class', 'cell');
      cellsG.appendChild(r); cells.push(r);
    }
    const pctEl = $('#batPct');
    sec.classList.add('is-scene');
    function apply(p) {
      const n = words.length;
      words.forEach((w, i) => w.classList.toggle('lit', i / n < p * 1.08 + 0.001));
      cells.forEach((c, i) => c.classList.toggle('on', (i + 1) / 10 <= p + 0.001));
      if (pctEl) pctEl.textContent = String(Math.round(p * 100));
      sec.classList.toggle('full', p >= 0.97);
    }
    if (REDUCED) { apply(1); return; }
    onScrollUpdate(() => apply(clamp(sceneProgress(sec) / 0.9, 0, 1)));
    apply(clamp(sceneProgress(sec) / 0.9, 0, 1));
  });

  /* ---------- Servicios: cartas apiladas ---------- */
  safe('services', () => {
    const cards = $$('[data-svc]'); if (!cards.length) return;
    const parts = cards.map(c => ({ c, inn: $('.svc__in', c), dim: $('.svc__dim', c), img: $('.svc__ph img', c), ph: $('.svc__ph', c) }));
    onScrollUpdate(() => {
      const vh = window.innerHeight; const hh = parseFloat(getComputedStyle(html).getPropertyValue('--hh')) || 72;
      parts.forEach((p, i) => {
        const next = parts[i + 1];
        let t = 0;
        if (next && !REDUCED) {
          const top = next.c.getBoundingClientRect().top;
          const stick = hh + 12 + (i + 1) * 18;
          t = clamp(1 - (top - stick) / (vh * 0.7), 0, 1);
        }
        p.inn.style.transform = t ? 'scale(' + (1 - 0.06 * t).toFixed(4) + ')' : '';
        p.inn.style.setProperty('--dim', (0.45 * t).toFixed(3));
        if (p.img && p.ph && !REDUCED) {
          const r = p.ph.getBoundingClientRect();
          const k = clamp(((r.top + r.height / 2) - vh / 2) / vh, -1, 1);
          p.img.style.setProperty('--py', (k * 5).toFixed(2));
        }
      });
    });
  });

  /* ---------- Anatomía: hotspots ---------- */
  safe('anatomy', () => {
    const steps = $$('.astep'); const hs = $$('.hs'); const zoom = $('#anatZoom'); const wrap = $('.anat__figwrap');
    if (!steps.length || !zoom) return;
    let cur = -1;
    function setActive(i) {
      if (i === cur) return; cur = i;
      steps.forEach((s, k) => s.classList.toggle('is-on', k === i));
      hs.forEach((h, k) => h.classList.toggle('is-on', k === i));
      const h = hs[i];
      if (h) { zoom.style.setProperty('--ox', h.style.left); zoom.style.setProperty('--oy', h.style.top); zoom.classList.add('zm'); }
    }
    onScrollUpdate(() => {
      const vh = window.innerHeight; let line = vh / 2;
      if (window.innerWidth < 900 && wrap) { const b = wrap.getBoundingClientRect().bottom; line = b + (vh - b) / 2; }
      let best = 0, bd = 1e9; let any = false;
      steps.forEach((s, i) => {
        const r = s.getBoundingClientRect();
        if (r.bottom < 0 || r.top > vh) return; any = true;
        const d = Math.abs((r.top + r.height / 2) - line);
        if (d < bd) { bd = d; best = i; }
      });
      if (any) setActive(best);
    });
    setActive(0);
  });

  /* ---------- Zoom de foto + galería horizontal ---------- */
  safe('reveal-gallery', () => {
    const rev = $('#reveal'); const media = $('#revealMedia'); const txt = $('#revealTxt');
    if (rev && media && !REDUCED) {
      rev.classList.add('is-scene');
      const img = $('img', media);
      onScrollUpdate(() => {
        const p = sceneProgress(rev); const k = clamp(p / 0.6, 0, 1); const e = 1 - Math.pow(1 - k, 3);
        const t = 24 * (1 - e), s = 30 * (1 - e), rd = 28 * (1 - e);
        media.style.clipPath = 'inset(' + t.toFixed(2) + '% ' + s.toFixed(2) + '% round ' + rd.toFixed(1) + 'px)';
        if (img) img.style.transform = 'scale(' + (1 + 0.3 * (1 - e)).toFixed(4) + ')';
        if (txt) txt.classList.toggle('show', p > 0.65);
      });
      // El IntersectionObserver ve el contenedor (sin recorte), nunca el hijo recortado.
      onceInView(rev, () => { }, 1);
    }

    const gal = $('#gal'); const track = $('#galTrack'); const pin = $('#galPin');
    if (!gal || !track || !pin) return;
    const cards = $$('.gcard', track); const bar = $('#galBar'); const cnt = $('#galCount');
    let on = false, dist = 0;
    function measure() {
      if (REDUCED) return;
      gal.classList.add('gal-on'); on = true;
      pin.scrollLeft = 0;
      track.style.transform = 'none';
      dist = Math.max(0, track.scrollWidth - window.innerWidth);
      gal.style.height = (dist + window.innerHeight) + 'px';
    }
    measure();
    window.addEventListener('resize', () => { measure(); schedule(); });
    window.addEventListener('load', () => { measure(); schedule(); });
    onScrollUpdate(() => {
      if (!on) return;
      const p = sceneProgress(gal);
      track.style.transform = 'translate3d(' + (-p * dist).toFixed(1) + 'px,0,0)';
      if (bar) bar.style.transform = 'scaleX(' + p.toFixed(4) + ')';
      const vw = window.innerWidth; let near = 0, nd = 1e9;
      cards.forEach((c, i) => {
        const r = c.getBoundingClientRect(); const mid = r.left + r.width / 2;
        const d = (mid - vw / 2) / vw;
        c.style.setProperty('--px', (-d * 8).toFixed(2));
        if (Math.abs(d) < nd) { nd = Math.abs(d); near = i; }
      });
      if (cnt) cnt.textContent = String(near + 1).padStart(2, '0');
    });
  });

  /* ---------- Pestañas "Tu espacio" ---------- */
  safe('tabs', () => {
    const tabs = $$('.tab'); const pans = $$('.pan'); const phs = $$('.space__ph');
    if (!tabs.length) return;
    let cur = 0;
    function select(i, focus) {
      if (i === cur) { if (focus) tabs[i].focus(); return; }
      const btn = tabs[i]; const photo = $('#spacePhoto');
      if (photo && btn) {
        const pr = photo.getBoundingClientRect(); const br = btn.getBoundingClientRect();
        const cx = clamp((br.left + br.width / 2 - pr.left) / pr.width * 100, 0, 100);
        const cy = clamp((br.top + br.height / 2 - pr.top) / pr.height * 100, 0, 100);
        phs[i].style.setProperty('--cx', (window.innerWidth >= 900 ? 100 : 50) + '%');
        phs[i].style.setProperty('--cy', (window.innerWidth >= 900 ? cy : 100) + '%');
        void cx;
      }
      phs.forEach((p, k) => { if (k === cur) { p.classList.remove('is-on'); p.classList.add('is-prev'); } else if (k !== i) p.classList.remove('is-prev', 'is-on'); });
      void phs[i].offsetWidth;
      phs[i].classList.remove('is-prev'); phs[i].classList.add('is-on');
      const old = cur; cur = i;
      setTimeout(() => { if (cur !== old) phs[old].classList.remove('is-prev'); }, 1000);
      tabs.forEach((t, k) => { t.classList.toggle('is-on', k === i); t.setAttribute('aria-selected', String(k === i)); t.tabIndex = k === i ? 0 : -1; });
      pans.forEach((p, k) => { p.hidden = k !== i; p.classList.toggle('is-on', k === i); });
      if (focus) tabs[i].focus();
    }
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => select(i, false));
      t.addEventListener('keydown', e => {
        const horiz = window.innerWidth < 900;
        let n = null;
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') n = (i + 1) % tabs.length;
        else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') n = (i - 1 + tabs.length) % tabs.length;
        else if (e.key === 'Home') n = 0; else if (e.key === 'End') n = tabs.length - 1;
        void horiz;
        if (n !== null) { e.preventDefault(); select(n, true); }
      });
    });
  });

  /* ---------- Cifras: franja en scroll ---------- */
  safe('stats-strip', () => {
    const sec = $('#cifras'); const strip = $('#statsStrip'); if (!sec || !strip || REDUCED) return;
    onScrollUpdate(() => {
      const r = sec.getBoundingClientRect(); const vh = window.innerHeight;
      if (r.bottom < 0 || r.top > vh) return;
      const p = clamp((vh - r.top) / (vh + r.height), 0, 1);
      strip.style.transform = 'translate3d(' + (-p * 45).toFixed(1) + '%,-50%,0)';
    });
  });

  /* ---------- Proceso: línea de tiempo ---------- */
  safe('timeline', () => {
    const tl = $('#tl'); const fill = $('#tlFill'); if (!tl) return;
    const nodes = $$('.tl__node', tl);
    onScrollUpdate(() => {
      const r = tl.getBoundingClientRect(); const vh = window.innerHeight;
      const f = REDUCED ? 1 : clamp((vh * 0.6 - r.top) / r.height, 0, 1);
      tl.style.setProperty('--f', f.toFixed(4));
      nodes.forEach(n => {
        const nr = n.getBoundingClientRect();
        const frac = (nr.top + nr.height / 2 - r.top) / r.height;
        n.classList.toggle('on', frac <= f + 0.005);
      });
      void fill;
    });
  });

  /* ---------- Moneda 3D ---------- */
  safe('coin', () => {
    const coin = $('#coin'); const lean = $('#coinLean'); if (!coin || !lean) return;
    for (let i = 0; i < 14; i++) {
      const e = document.createElement('div'); e.className = 'coin__edge';
      e.style.setProperty('--z', ((i - 6.5) * 2) + 'px');
      coin.insertBefore(e, coin.firstChild);
    }
    const box = lean.closest('.coinbox');
    onScrollUpdate(() => {
      if (REDUCED || !box) return;
      const r = box.getBoundingClientRect(); const vh = window.innerHeight;
      const k = clamp(((r.top + r.height / 2) - vh / 2) / vh, -1, 1);
      lean.style.setProperty('--cx', (k * 24).toFixed(1) + 'deg');
      lean.style.setProperty('--cz', (k * -10).toFixed(1) + 'deg');
    });
  });

  /* ---------- Radar ---------- */
  safe('radar', () => {
    const radar = $('#radar'); if (!radar || REDUCED) return;
    onScrollUpdate(() => {
      const r = radar.getBoundingClientRect(); const vh = window.innerHeight;
      const p = clamp((vh - r.top) / (vh + r.height), 0, 1);
      radar.style.setProperty('--rs', (0.85 + 0.2 * p).toFixed(3));
    });
  });

  /* ---------- Enchufe ---------- */
  safe('plug', () => {
    const plug = $('#plug'); if (!plug) return;
    function apply(p) {
      const k = 1 - clamp(p / 0.85, 0, 1);
      plug.style.setProperty('--k', k.toFixed(4));
      plug.classList.toggle('is-connected', p >= 0.9);
    }
    if (REDUCED) { apply(1); return; }
    apply(sceneProgress(plug));
    onScrollUpdate(() => apply(sceneProgress(plug)));
  });

  /* ---------- FAQ ---------- */
  safe('faq', () => {
    const items = $$('.faqi');
    items.forEach(it => {
      const b = $('button', it);
      b.addEventListener('click', () => {
        const open = it.classList.contains('is-open');
        items.forEach(o => { o.classList.remove('is-open'); $('button', o).setAttribute('aria-expanded', 'false'); });
        if (!open) { it.classList.add('is-open'); b.setAttribute('aria-expanded', 'true'); }
      });
    });
  });

  /* ---------- Formulario → WhatsApp ---------- */
  safe('form', () => {
    const form = $('#form'); if (!form) return;
    const nombre = $('#f-nombre'); const err = $('#e-nombre');
    nombre.addEventListener('input', () => { if (nombre.value.trim()) { err.hidden = true; nombre.removeAttribute('aria-invalid'); } });
    form.addEventListener('submit', e => {
      e.preventDefault();
      const num = String(WHATSAPP_NUMBER || '').replace(/\D/g, '');
      if (!nombre.value.trim()) { err.hidden = false; nombre.setAttribute('aria-invalid', 'true'); nombre.focus(); return; }
      if (!num) return;
      const car = $('#f-coche').value.trim(); const esp = $('#f-espacio').value; const need = $('#f-need').value; const extra = $('#f-msg').value.trim();
      const msg = 'Hola, soy ' + nombre.value.trim() + '. Quiero cotizar la instalación de un cargador para mi coche eléctrico' +
        (car ? ' (' + car + ')' : '') + '. Mi espacio es: ' + esp + '. Necesito: ' + need + '.' + (extra ? ' ' + extra : '');
      const url = 'https://wa.me/' + num + '?text=' + encodeURIComponent(msg);
      const w = window.open(url, '_blank', 'noopener');
      if (!w) window.location.href = url;
    });
  });

  /* ---------- Hero: tarjeta 3D, HUD, parallax ---------- */
  const heroSec = $('#inicio'); let heroVisible = true;
  const pointer = { x: 0, y: 0 };
  safe('hero', () => {
    if (!heroSec) return;
    const card = $('#heroCard'); const wrap = $('#heroCardWrap'); const txt = $('#heroTxt');
    const hudFill = $('#hudFill'); const hudPct = $('#hudPct'); const hudSt = $('#hudSt');
    if ('IntersectionObserver' in window) new IntersectionObserver(en => { heroVisible = en[0].isIntersecting; }, { threshold: 0 }).observe(heroSec);
    if (HOVER) heroSec.addEventListener('pointermove', e => {
      const r = heroSec.getBoundingClientRect();
      pointer.x = ((e.clientX - r.left) / r.width) * 2 - 1; pointer.y = ((e.clientY - r.top) / r.height) * 2 - 1;
    });
    let rx = 0, ry = 0;
    function frame(now) {
      requestAnimationFrame(frame);
      if (!heroVisible || document.hidden) return;
      const tx = HOVER ? -pointer.y * 8 : Math.sin(now / 2200) * 5;
      const ty = HOVER ? pointer.x * 8 : Math.cos(now / 2600) * 7;
      rx = lerp(rx, tx, 0.08); ry = lerp(ry, ty, 0.08);
      if (card) { card.style.setProperty('--rx', rx.toFixed(2) + 'deg'); card.style.setProperty('--ry', ry.toFixed(2) + 'deg'); }
      const t = (now % 8000) / 8000; const pct = Math.round(t * 100);
      if (hudFill) hudFill.style.strokeDashoffset = (113.1 * (1 - t)).toFixed(2);
      if (hudPct) hudPct.textContent = pct + ' %';
      if (hudSt) hudSt.textContent = pct < 18 ? 'CONECTANDO' : pct < 96 ? 'CARGANDO' : 'LISTO AL 100 %';
    }
    if (!REDUCED) requestAnimationFrame(frame);
    else { if (hudFill) hudFill.style.strokeDashoffset = '0'; if (hudPct) hudPct.textContent = '100 %'; if (hudSt) hudSt.textContent = 'LISTO AL 100 %'; }
    onScrollUpdate(() => {
      if (REDUCED) return;
      const y = window.scrollY || 0; if (y > window.innerHeight * 1.3) return;
      if (txt) txt.style.transform = 'translate3d(0,' + (y * 0.15).toFixed(1) + 'px,0)';
      if (wrap) wrap.style.transform = 'translate3d(0,' + (-y * 0.15).toFixed(1) + 'px,0)';
    });
  });

  /* ---------- Canvas de energía (cables + partículas) ---------- */
  function Energy(canvas, opts) {
    const ctx = canvas.getContext('2d'); if (!ctx) return null;
    let w = 0, h = 0, dpr = 1, cables = [], parts = [], vis = true, raf = 0, last = 0, pulses = [], lastPulse = 0;
    const mk = rgb => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(' + rgb + ',1)'); gr.addColorStop(.25, 'rgba(' + rgb + ',.55)'); gr.addColorStop(1, 'rgba(' + rgb + ',0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return c; };
    const sprites = [mk('25,230,140'), mk('45,168,255')];
    function build() {
      const mobile = window.innerWidth < 700;
      const n = opts.cables; const per = mobile ? Math.ceil(opts.per * 0.45) : opts.per;
      cables = []; parts = [];
      for (let i = 0; i < n; i++) {
        const side = Math.floor(Math.random() * 4); let sx, sy;
        if (side === 0) { sx = Math.random() * w; sy = -20; }
        else if (side === 1) { sx = w + 20; sy = Math.random() * h; }
        else if (side === 2) { sx = Math.random() * w; sy = h + 20; }
        else { sx = -20; sy = Math.random() * h; }
        cables.push({ sx, sy, o1: [(Math.random() - .5) * w * .6, (Math.random() - .5) * h * .6], o2: [(Math.random() - .5) * w * .4, (Math.random() - .5) * h * .4], col: i % 3 === 2 ? 1 : 0 });
        for (let k = 0; k < per; k++) parts.push({ c: i, t: Math.random(), v: 0.0015 + Math.random() * 0.0025, s: 14 + Math.random() * 18, col: Math.random() < .3 ? 1 : cables[i].col });
      }
    }
    function resize() {
      const r = canvas.getBoundingClientRect(); dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      w = r.width; h = r.height; canvas.width = Math.max(1, Math.round(w * dpr)); canvas.height = Math.max(1, Math.round(h * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); build();
    }
    function bez(p0, p1, p2, p3, t) { const u = 1 - t; return u * u * u * p0 + 3 * u * u * t * p1 + 3 * u * t * t * p2 + t * t * t * p3; }
    function draw(now, dt) {
      const tg = opts.target(canvas) || { x: w / 2, y: h / 2 };
      ctx.globalCompositeOperation = 'destination-out'; ctx.fillStyle = 'rgba(0,0,0,.14)'; ctx.fillRect(0, 0, w, h);
      ctx.globalCompositeOperation = 'lighter';
      const px = (opts.pointer ? pointer.x : 0) * 24, py = (opts.pointer ? pointer.y : 0) * 24;
      const pts = cables.map(c => {
        const ex = tg.x, ey = tg.y;
        return { x0: c.sx, y0: c.sy, x1: c.sx + (ex - c.sx) * .33 + c.o1[0] + px, y1: c.sy + (ey - c.sy) * .33 + c.o1[1] + py, x2: c.sx + (ex - c.sx) * .66 + c.o2[0] - px, y2: c.sy + (ey - c.sy) * .66 + c.o2[1] - py, x3: ex, y3: ey };
      });
      ctx.lineWidth = 1;
      pts.forEach((p, i) => { ctx.strokeStyle = cables[i].col ? 'rgba(45,168,255,.035)' : 'rgba(25,230,140,.035)'; ctx.beginPath(); ctx.moveTo(p.x0, p.y0); ctx.bezierCurveTo(p.x1, p.y1, p.x2, p.y2, p.x3, p.y3); ctx.stroke(); });
      const f = dt / 16.7;
      parts.forEach(q => {
        q.t += q.v * f; if (q.t > 1) q.t -= 1;
        const p = pts[q.c]; const x = bez(p.x0, p.x1, p.x2, p.x3, q.t), y = bez(p.y0, p.y1, p.y2, p.y3, q.t);
        const a = Math.sin(Math.PI * q.t); ctx.globalAlpha = .25 + .75 * a; const s = q.s * (.5 + .7 * q.t);
        ctx.drawImage(sprites[q.col], x - s / 2, y - s / 2, s, s);
      });
      ctx.globalAlpha = 1;
      if (now - lastPulse > 2400) { lastPulse = now; pulses.push(now); }
      pulses = pulses.filter(t0 => now - t0 < 1800);
      pulses.forEach(t0 => { const k = (now - t0) / 1800; ctx.strokeStyle = 'rgba(25,230,140,' + (0.5 * (1 - k)).toFixed(3) + ')'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(tg.x, tg.y, 20 + k * Math.min(w, h) * .6, 0, 6.2832); ctx.stroke(); });
    }
    function loop(now) {
      raf = requestAnimationFrame(loop);
      if (!vis || document.hidden) { last = now; return; }
      const dt = Math.min(50, now - (last || now)); last = now; draw(now, dt || 16.7);
    }
    resize(); window.addEventListener('resize', resize);
    if ('IntersectionObserver' in window) new IntersectionObserver(en => { vis = en[0].isIntersecting; }, { threshold: 0 }).observe(canvas);
    if (REDUCED) { for (let i = 0; i < 70; i++) draw(i * 40, 16.7); }
    else raf = requestAnimationFrame(loop);
    return { resize };
  }

  safe('energy-hero', () => {
    const c = $('#energy'); const card = $('#heroCard'); if (!c || !card) return;
    Energy(c, { cables: 6, per: 18, pointer: true, target: cv => { const a = card.getBoundingClientRect(), b = cv.getBoundingClientRect(); return { x: a.left + a.width / 2 - b.left, y: a.top + a.height / 2 - b.top }; } });
  });
  safe('energy-close', () => {
    const c = $('#energy2'); const stage = $('.plug__stage'); if (!c) return;
    Energy(c, { cables: 4, per: 10, pointer: false, target: cv => { const b = cv.getBoundingClientRect(); const a = stage ? stage.getBoundingClientRect() : null; if (!a || b.height < 10) return { x: b.width / 2, y: b.height / 2 }; const cy = a.top + a.height / 2 - b.top; return { x: a.left + a.width * .56 - b.left, y: clamp(cy, 0, b.height) }; } });
  });

  /* ---------- Arranque ---------- */
  window.__ok = true;
  setReady && window.addEventListener('load', () => { setTimeout(setReady, 2300); });
  schedule();
  window.addEventListener('load', schedule);
})();
