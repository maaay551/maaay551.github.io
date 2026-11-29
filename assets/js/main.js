/* May He — site interactions. No dependencies. */
(() => {
  'use strict';

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const root = document.documentElement;
  const reduceMq = matchMedia('(prefers-reduced-motion: reduce)');
  const reduce = () => reduceMq.matches;
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const PALETTE = ['#3B4ED0', '#F5C6D4', '#E48AA6', '#EDBE4F', '#6AAE8E', '#C7B5E6', '#8E2338', '#FBF8F3'];
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const rand = (a, b) => a + Math.random() * (b - a);
  const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  /* visibility helper: only animate what's on screen */
  const seen = new WeakMap();
  const visObs = new IntersectionObserver((es) => es.forEach((e) => seen.set(e.target, e.isIntersecting)), { threshold: 0.05 });
  const watch = (el) => { if (el) visObs.observe(el); return el; };
  const onScreen = (el) => !!el && seen.get(el) === true && !document.hidden;

  /* ---------------- theme ---------------- */
  const darkMq = matchMedia('(prefers-color-scheme: dark)');
  const effectiveTheme = () => root.getAttribute('data-theme') || (darkMq.matches ? 'dark' : 'light');
  const metaTheme = $('meta[name="theme-color"]');
  const syncMeta = () => metaTheme && metaTheme.setAttribute('content', effectiveTheme() === 'dark' ? '#15100D' : '#F5EFE6');
  syncMeta();
  if (darkMq.addEventListener) darkMq.addEventListener('change', syncMeta);
  const themeBtn = $('.theme-toggle');
  if (themeBtn) {
    themeBtn.addEventListener('click', () => {
      const next = effectiveTheme() === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      try { localStorage.setItem('theme', next); } catch (e) { /* storage unavailable */ }
      syncMeta();
    });
  }

  /* ---------------- nav ---------------- */
  const nav = $('#nav');
  const onScroll = () => nav && nav.classList.toggle('scrolled', window.scrollY > 8);
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  const navLinks = $$('.nav-links a');
  const navTargets = navLinks.map((a) => $(a.getAttribute('href'))).filter(Boolean);
  const navObs = new IntersectionObserver((es) => {
    es.forEach((e) => {
      if (!e.isIntersecting) return;
      navLinks.forEach((a) => a.classList.toggle('active', a.getAttribute('href') === '#' + e.target.id));
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  navTargets.forEach((t) => navObs.observe(t));

  /* ---------------- marquee tapes: make each track wide enough ---------------- */
  $$('.tape-track').forEach((t) => { t.innerHTML += t.innerHTML; });

  /* ---------------- reveal on scroll ---------------- */
  const revealEls = $$('[data-reveal]');
  revealEls.forEach((el) => {
    const sibs = Array.from(el.parentElement.children).filter((c) => c.hasAttribute('data-reveal'));
    el.style.setProperty('--rd', String(Math.max(0, sibs.indexOf(el))));
  });
  const revObs = new IntersectionObserver((es) => {
    es.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add('in');
      revObs.unobserve(e.target);
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
  revealEls.forEach((el) => revObs.observe(el));

  /* ---------------- count-up numbers ---------------- */
  const fmt = (v, d) => (d ? v.toFixed(d) : Math.round(v).toLocaleString('en-US'));
  const countObs = new IntersectionObserver((es) => {
    es.forEach((e) => {
      if (!e.isIntersecting) return;
      countObs.unobserve(e.target);
      const el = e.target;
      const end = parseFloat(el.dataset.count);
      const d = parseInt(el.dataset.decimals || '0', 10);
      if (reduce()) { el.textContent = fmt(end, d); return; }
      const dur = 1500;
      const t0 = performance.now();
      const step = (now) => {
        const p = Math.min(1, (now - t0) / dur);
        el.textContent = fmt(end * (1 - Math.pow(1 - p, 3)), d);
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  }, { threshold: 0.6 });
  $$('[data-count]').forEach((el) => countObs.observe(el));

  /* ---------------- hero: parallax tiles + tile trail ---------------- */
  const hero = $('.hero');
  const art = $('.hero-art');
  const trail = $('.hero-trail');
  if (hero && art && trail && finePointer && !reduce()) {
    let raf = 0, last = 0, lx = -999, ly = -999;
    const spawn = (x, y) => {
      const t = document.createElement('i');
      const s = rand(8, 17);
      t.className = 'trail';
      t.style.cssText = `left:${x}px;top:${y}px;width:${s}px;height:${s}px;--k:${pick(PALETTE)};--r:${Math.round(rand(-140, 140))}deg`;
      trail.appendChild(t);
      t.addEventListener('animationend', () => t.remove(), { once: true });
    };
    hero.addEventListener('pointermove', (ev) => {
      const r = hero.getBoundingClientRect();
      const mx = (ev.clientX - r.left) / r.width - 0.5;
      const my = (ev.clientY - r.top) / r.height - 0.5;
      if (!raf) {
        raf = requestAnimationFrame(() => {
          art.style.setProperty('--mx', mx.toFixed(3));
          art.style.setProperty('--my', my.toFixed(3));
          raf = 0;
        });
      }
      const x = ev.clientX - r.left, y = ev.clientY - r.top;
      const now = performance.now();
      if (now - last > 40 && Math.hypot(x - lx, y - ly) > 30) { last = now; lx = x; ly = y; spawn(x, y); }
    });
    hero.addEventListener('pointerleave', () => { art.style.setProperty('--mx', '0'); art.style.setProperty('--my', '0'); });
  }

  /* ---------------- work viz: app sorter (FLIP) ---------------- */
  const sortGrid = $('#sort-grid');
  if (sortGrid) {
    const order = { ok: 0, old: 1, lic: 2, cve: 3 };
    const cells = [];
    [['ok', 22], ['old', 10], ['lic', 9], ['cve', 7]].forEach(([k, n]) => {
      for (let i = 0; i < n; i++) { const c = document.createElement('i'); c.className = 'k-' + k; c.dataset.k = k; cells.push(c); }
    });
    shuffle(cells.slice()).forEach((c) => sortGrid.appendChild(c));
    let sorted = false;
    const flip = () => {
      const first = new Map(cells.map((c) => [c, c.getBoundingClientRect()]));
      const next = sorted ? shuffle(cells.slice()) : cells.slice().sort((a, b) => order[a.dataset.k] - order[b.dataset.k]);
      sorted = !sorted;
      next.forEach((c) => sortGrid.appendChild(c));
      next.forEach((c) => {
        const f = first.get(c), l = c.getBoundingClientRect();
        const dx = f.left - l.left, dy = f.top - l.top;
        if ((dx || dy) && c.animate) {
          c.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }],
            { duration: 900, easing: 'cubic-bezier(.2,.7,.2,1)', delay: Math.random() * 160, fill: 'backwards' });
        }
      });
    };
    const box = watch(sortGrid.closest('.job-visual'));
    setInterval(() => { if (!reduce() && onScreen(box)) flip(); }, 2800);
  }

  /* ---------------- work viz: bus countdown ---------------- */
  const busCount = $('#bus-count');
  const busMap = $('.bus-map');
  if (busMap && reduce() && busMap.pauseAnimations) busMap.pauseAnimations();
  if (busCount) {
    const busBox = watch(busCount.closest('.job-visual'));
    const vizBus = busCount.closest('.viz-bus');
    let n = 15;
    setInterval(() => {
      if (!onScreen(busBox)) return;
      n = n <= 1 ? 15 : n - 1;
      busCount.textContent = String(n);
      if (n === 15 && vizBus) { vizBus.classList.remove('tick'); void vizBus.offsetWidth; vizBus.classList.add('tick'); }
    }, 1000);
  }

  /* ---------------- contact: copy email + toast ---------------- */
  const toastEl = $('#toast');
  let toastTimer = 0;
  const toast = (msg) => {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2200);
  };
  $$('[data-copy]').forEach((b) => b.addEventListener('click', async () => {
    const text = b.dataset.copy;
    let ok = false;
    try { await navigator.clipboard.writeText(text); ok = true; } catch (e) { ok = false; }
    if (!ok) {
      const ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;opacity:0';
      document.body.appendChild(ta); ta.select();
      try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      ta.remove();
    }
    toast(ok ? 'Email copied. Talk soon ✦' : text);
  }));

  /* ---------------- contact: living mosaic strip ---------------- */
  const strip = $('#mosaic-strip');
  if (strip) {
    const tile = () => {
      const t = document.createElement('i');
      t.style.setProperty('--k', pick(PALETTE));
      const r = Math.random();
      if (r < 0.14) t.className = 'p1'; else if (r < 0.26) t.className = 'p2';
      return t;
    };
    let lastW = 0;
    const build = () => {
      const w = strip.clientWidth;
      if (w === lastW) return;
      lastW = w;
      const need = Math.max(1, Math.floor(w / 36)) * 2;
      const frag = document.createDocumentFragment();
      for (let i = 0; i < need; i++) frag.appendChild(tile());
      strip.replaceChildren(frag);
    };
    build();
    let rt = 0;
    window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(build, 150); });
    strip.addEventListener('pointerover', (e) => { if (e.target.tagName === 'I') e.target.style.setProperty('--k', pick(PALETTE)); });
    watch(strip);
    setInterval(() => {
      if (reduce() || !onScreen(strip)) return;
      const kids = strip.children;
      for (let j = 0; j < 3; j++) { const t = kids[Math.floor(Math.random() * kids.length)]; if (t) t.style.setProperty('--k', pick(PALETTE)); }
    }, 900);
  }

  /* ---------------- contact: hand-painted tile panel ---------------- */
  const cArt = $('#contact-art');
  if (cArt) {
    const PATTERNS = ['p-sun', 'p-stripe', 'p-quarter', 'p-dot', 'p-flower', 'p-half', '', ''];
    const TILE_COLORS = ['#3B4ED0', '#F5C6D4', '#E48AA6', '#EDBE4F', '#6AAE8E', '#C7B5E6', '#8E2338'];
    const paint = (t) => {
      const k = pick(TILE_COLORS);
      let k2 = pick(TILE_COLORS);
      while (k2 === k) k2 = pick(TILE_COLORS);
      const flipping = t.classList.contains('flip');
      t.className = pick(PATTERNS);
      if (flipping) t.classList.add('flip');
      t.style.setProperty('--k', k);
      t.style.setProperty('--k2', k2);
    };
    for (let i = 0; i < 16; i++) { const t = document.createElement('i'); paint(t); cArt.appendChild(t); }
    cArt.addEventListener('animationend', (e) => e.target.classList.remove('flip'));
    watch(cArt);
    setInterval(() => {
      if (reduce() || !onScreen(cArt)) return;
      const t = cArt.children[Math.floor(Math.random() * 16)];
      t.classList.add('flip');
      setTimeout(() => paint(t), 350);
    }, 1200);
    cArt.addEventListener('pointerover', (e) => { if (e.target.tagName === 'I') paint(e.target); });
  }

  /* ---------------- footer ---------------- */
  const yearEl = $('#year');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());
  const timeEl = $('#local-time span');
  if (timeEl && window.Intl) {
    const f = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'America/Chicago' });
    const tick = () => { timeEl.textContent = f.format(new Date()) + ' CT'; };
    tick();
    setInterval(tick, 30000);
  }

  /* =====================================================================
     PLAYGROUND — a toy re-creation of the livestream agent's decision loop
     ===================================================================== */
  const lab = $('#lab');
  if (lab) initLab(lab);

  function initLab(lab) {
    const chatEl = $('#chat'), hostEl = $('#host'), traceEl = $('#trace'), stagesEl = $('#stages');
    const toggleBtn = $('#lab-toggle'), form = $('#ask'), input = $('#ask-input'), pinnedEl = $('#pinned');
    const statEls = { in: $('#st-in'), drop: $('#st-drop'), llm: $('#st-llm'), ratio: $('#st-ratio') };
    const stageLi = {};
    $$('li', stagesEl).forEach((li) => { stageLi[li.dataset.stage] = li; });

    const STEP = 430;
    const STAGE_COLOR = {
      ingest: '#C7B5E6', filter: '#E8728A', aggregate: '#EDBE4F', ground: '#8CC6A8',
      generate: '#8796FF', validate: '#F5C6D4', respond: '#F5EDE3',
    };

    const CATALOG = {
      cardigan: {
        sku: '1042', name: 'Cloud Knit Cardigan', plural: false, price: 39, stock: 126,
        promo: 'your 2nd one is 50% off', promoLong: 'the 2nd-item-50%-off deal',
        sizeNote: 'runs true to size, XS to XL', colors: 'oat, blush and cobalt',
        keys: ['cardigan', 'sweater', 'knit'],
      },
      earbuds: {
        sku: '2077', name: 'Aurora Earbuds', plural: true, price: 59, stock: 48,
        promo: 'there’s a $10 coupon on top', promoLong: 'the $10 coupon',
        sizeNote: 'are one-size and ship with S/M/L ear tips', colors: 'pearl and graphite',
        keys: ['earbud', 'headphone', 'aurora', 'airpod'],
      },
      mug: {
        sku: '3310', name: 'Mosaic Mug', plural: false, price: 18, stock: 300,
        promo: 'it’s buy 2, get 1 free', promoLong: 'buy 2, get 1 free',
        sizeNote: 'holds 12 oz, one size', colors: 'cobalt, sage and mustard',
        keys: ['mug', 'cup'],
      },
    };
    const PIN_ORDER = ['cardigan', 'earbuds', 'mug'];
    let pinned = 'cardigan';

    const INTENTS = [
      ['ship', /(ship|deliver|arrive)/i],
      ['promo', /(coupon|discount|deal|promo|sale|\bcode\b|\boff\b)/i],
      ['price', /(how much|price|cost|\$|多少钱|expensive|cheap)/i],
      ['size', /(size|\bfit\b|\bxl\b|\bsmall\b|\blarge\b|\bmedium\b|\boz\b)/i],
      ['stock', /(stock|\bleft\b|sold out|available|how many)/i],
      ['color', /(colou?r|blue|pink|black|white|green|grey|gray|come in)/i],
    ];
    const LOW_VALUE = /^\s*(?:(?:6{2,}|lol+|lmao|ha(?:ha)+|ha|hi+|hey+|hello+|wow+|omg|nice|cute|first|yay+|ok+|\?+|!+)[\s!?.,]*)+$/i;
    const EMOJI_ONLY = /^[\p{Extended_Pictographic}\p{Emoji_Component}\s!?.,]+$/u;
    const GREETING = /^(hi|hey|hello|yo|good (morning|evening|night))\b/i;
    const TOXIC = /(scam|fake|trash|stupid|idiot)/i;

    const SCRIPT = [
      ['lin_93', 'hi from Chengdu 👋'],
      ['bea', 'how much is the cardigan?'],
      ['kk_77', '666666'],
      ['tomás', 'price of the cardigan pls'],
      ['yuki', 'does the mug come in blue?'],
      ['dev.o', 'lol'],
      ['ana_b', 'is the earbuds coupon still on?'],
      ['mo', 'cardigan price?? 🙏'],
      ['jules', 'what sizes does the cardigan come in'],
      ['ray', 'do you ship to Austin?'],
      ['coco', '😍😍😍'],
      ['sam', 'how much?'],
      ['ivy', 'how many earbuds left?'],
      ['ned', 'is this a scam lol'],
      ['pia', 'mug deal still on?'],
      ['wen', 'what’s the weather in Beijing'],
      ['zoe', 'earbuds price?'],
      ['kai', 'haha nice'],
      ['lu', 'how much are the earbuds'],
      ['ola', 'is the mug dishwasher safe?'],
    ];
    let scriptIdx = 0;

    const stats = { in: 0, drop: 0, llm: 0 };
    const buffer = [];
    const answered = new Map();
    let decisions = 0;
    const t0 = performance.now();

    /* ---- pausable time ---- */
    let inView = false, userPaused = false, started = false;
    const running = () => inView && !userPaused && !document.hidden;
    const sleep = (ms) => new Promise((resolve) => {
      let left = ms, last = performance.now();
      const tick = (now) => {
        if (running()) left -= Math.min(100, now - last);
        last = now;
        if (left <= 0) resolve(); else requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });

    /* ---- dom helpers ---- */
    const trim = (el, max) => { while (el.children.length > max) el.firstElementChild.remove(); };
    const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
    const updateStats = () => {
      statEls.in.textContent = String(stats.in);
      statEls.drop.textContent = String(stats.drop);
      statEls.llm.textContent = String(stats.llm);
      statEls.ratio.textContent = stats.in ? (stats.llm / stats.in).toFixed(2) : '—';
    };
    const stamp = () => {
      const s = (performance.now() - t0) / 1000;
      return String(Math.floor(s / 60)).padStart(2, '0') + ':' + (s % 60).toFixed(1).padStart(4, '0');
    };
    const trace = (stage, msg, warn) => {
      const li = document.createElement('li');
      if (warn) li.className = 'warn';
      li.style.setProperty('--c', STAGE_COLOR[stage]);
      const ts = document.createElement('span'); ts.className = 'ts'; ts.textContent = stamp();
      const st = document.createElement('span'); st.className = 'st'; st.textContent = stage;
      const ev = document.createElement('span'); ev.className = 'ev'; ev.textContent = msg;
      li.append(ts, st, ev);
      traceEl.appendChild(li);
      trim(traceEl, 18);
    };
    const addChat = (user, text, you) => {
      const li = document.createElement('li');
      li.className = 'msg' + (you ? ' you' : '');
      const who = document.createElement('span'); who.className = 'who'; who.textContent = '@' + user;
      const txt = document.createElement('span'); txt.className = 'txt'; txt.textContent = text;
      const tg = document.createElement('span'); tg.className = 'tag';
      li.append(who, txt, tg);
      chatEl.appendChild(li);
      trim(chatEl, 11);
      return { li, tg };
    };
    const tag = (ev, kind, label) => {
      ev.tg.className = 'tag t-' + kind;
      ev.tg.textContent = label;
      ev.li.classList.toggle('dropped', kind === 'drop');
    };
    const light = (stage) => {
      Object.values(stageLi).forEach((li) => li.classList.remove('on'));
      if (stage) stageLi[stage].classList.add('on');
    };
    const resetStages = () => {
      Object.values(stageLi).forEach((li) => { li.classList.remove('on', 'skip'); li.removeAttribute('data-n'); });
    };
    const badge = (stage, txt) => { if (txt) stageLi[stage].setAttribute('data-n', txt); else stageLi[stage].removeAttribute('data-n'); };

    const hostMsg = (text, meta, quiet) => {
      const wrap = document.createElement('div');
      wrap.className = 'hmsg' + (quiet ? ' quiet' : ' typing');
      const av = document.createElement('div'); av.className = 'hav'; av.textContent = 'AI';
      const bub = document.createElement('div'); bub.className = 'hbub';
      const body = document.createElement('span');
      const m = document.createElement('span'); m.className = 'hmeta'; m.textContent = meta;
      bub.append(body);
      wrap.append(av, bub);
      hostEl.appendChild(wrap);
      trim(hostEl, 5);
      if (quiet || reduce()) { body.textContent = text; bub.append(m); wrap.classList.remove('typing'); return; }
      const dur = Math.min(1100, 260 + text.length * 12);
      const start = performance.now();
      const step = (now) => {
        const p = Math.min(1, (now - start) / dur);
        body.textContent = text.slice(0, Math.ceil(text.length * p));
        if (p < 1) requestAnimationFrame(step);
        else { wrap.classList.remove('typing'); bub.append(m); }
      };
      requestAnimationFrame(step);
    };

    /* ---- deterministic classification ---- */
    const classify = (text) => {
      const t = text.trim();
      const lower = t.toLowerCase();
      if (!t) return { drop: 'empty' };
      if (TOXIC.test(t)) return { drop: 'moderation' };
      let product = null;
      for (const id of Object.keys(CATALOG)) {
        if (CATALOG[id].keys.some((k) => lower.includes(k))) { product = id; break; }
      }
      let intent = null;
      for (const [name, re] of INTENTS) { if (re.test(t)) { intent = name; break; } }
      if (!intent && !product && (LOW_VALUE.test(t) || EMOJI_ONLY.test(t) || (GREETING.test(t) && t.length < 30))) {
        return { drop: 'low_value' };
      }
      if (!intent && product) intent = 'info';
      if (!intent) return { intent: 'offtopic', product: null };
      if (intent === 'ship') return { intent, product: '*' };
      return { intent, product, fromPin: !product };
    };
    const DROP_LABEL = {
      empty: 'filtered', low_value: 'filtered · low value', moderation: 'filtered · moderation',
      already_answered: 'stale · just answered',
    };

    /* ---- grounded composition (stands in for the single LLM call) ---- */
    const compose = (intent, id, n) => {
      const lead = n > 1 ? `${n} of you asked! ` : '';
      if (intent === 'ship') return lead + 'We ship nationwide, and most orders arrive in 2–4 days.';
      const p = CATALOG[id];
      const is = p.plural ? 'are' : 'is';
      const comes = p.plural ? 'come' : 'comes';
      let s;
      switch (intent) {
        case 'price': s = `the ${p.name} ${is} $${p.price} right now, and ${p.promo}.`; break;
        case 'promo': s = `yes, ${p.promoLong} is still live on the ${p.name} until the end of the stream.`; break;
        case 'size': s = `the ${p.name} ${p.sizeNote}.`; break;
        case 'color': s = `the ${p.name} ${comes} in ${p.colors}.`; break;
        case 'stock': s = `${p.stock} left of the ${p.name}. I’ll keep the link pinned for you.`; break;
        default: s = `the ${p.name} ${is} $${p.price}, ${comes} in ${p.colors}, and ${p.promo}.`;
      }
      return lead + cap(s);
    };
    const OFFTOPIC_TEMPLATE = 'Ha, I’ll stick to what I know: today’s picks! Ask me about the cardigan, the earbuds or the mug.';

    /* ---- one decision ---- */
    const decide = async () => {
      const batch = buffer.splice(0);
      if (!batch.length) return;
      decisions++;
      const id = 'd' + String(decisions).padStart(3, '0');
      resetStages();

      // 01 ingest
      light('ingest');
      badge('ingest', String(batch.length));
      trace('ingest', `${id} batch n=${batch.length}`);
      await sleep(STEP);

      // 02 filter
      light('filter');
      const kept = [];
      const reasons = {};
      batch.forEach((ev) => {
        if (!ev.c) ev.c = classify(ev.text);
        let reason = ev.c.drop;
        if (!reason) {
          ev.product = ev.c.product || pinned;
          ev.key = ev.c.intent === 'offtopic' ? 'offtopic' : `${ev.product}|${ev.c.intent}`;
          const last = answered.get(ev.key);
          if (last && performance.now() - last < 12000) reason = 'already_answered';
        }
        if (reason) {
          reasons[reason] = (reasons[reason] || 0) + 1;
          tag(ev, 'drop', DROP_LABEL[reason]);
        } else kept.push(ev);
      });
      const dropped = batch.length - kept.length;
      stats.drop += dropped;
      badge('filter', dropped ? `−${dropped}` : '');
      trace('filter', dropped
        ? `drop n=${dropped} (${Object.keys(reasons).join(', ')}) keep n=${kept.length}`
        : `keep n=${kept.length}`);
      updateStats();
      await sleep(STEP);

      if (!kept.length) {
        ['aggregate', 'ground', 'generate', 'validate'].forEach((s) => stageLi[s].classList.add('skip'));
        light('respond');
        trace('respond', 'no_reply · nothing worth saying');
        hostMsg('stays quiet. Nothing in this batch is worth an answer.', 'no_reply · 0 LLM calls', true);
        await sleep(STEP);
        light(null);
        return;
      }

      // 03 aggregate
      light('aggregate');
      const groups = new Map();
      kept.forEach((ev) => { if (!groups.has(ev.key)) groups.set(ev.key, []); groups.get(ev.key).push(ev); });
      const ranked = Array.from(groups.values()).sort((a, b) =>
        (b.some((e) => e.you) - a.some((e) => e.you)) || (b.length - a.length));
      const top = ranked[0];
      const rest = ranked.slice(1).flat();
      rest.forEach((ev) => { buffer.push(ev); tag(ev, 'wait', 'queued'); });
      top.forEach((ev) => tag(ev, 'group', top.length > 1 ? `grouped ×${top.length}` : 'selected'));
      const key = top[0].key;
      const intent = key === 'offtopic' ? 'offtopic' : key.split('|')[1];
      const prodId = key === 'offtopic' ? null : key.split('|')[0];
      const p = prodId ? CATALOG[prodId] : null;
      badge('aggregate', `×${top.length}`);
      trace('aggregate', (key === 'offtopic'
        ? `group intent=off_topic n=${top.length}`
        : `group sku=${p ? p.sku : 'policy'} intent=${intent} n=${top.length}`) + (rest.length ? ` · defer ${rest.length}` : ''));
      await sleep(STEP);

      // 04 ground
      light('ground');
      if (p) trace('ground', `sku=${p.sku} price=$${p.price} stock=${p.stock}${top.some((e) => e.c.fromPin) ? ' ← pinned item' : ''}`);
      else if (prodId === '*') trace('ground', 'policy=shipping eta=2–4d');
      else trace('ground', 'no product context → template path');
      await sleep(STEP);

      // 05 generate
      light('generate');
      let reply, mode;
      if (intent === 'offtopic') {
        mode = 'template';
        reply = OFFTOPIC_TEMPLATE;
        badge('generate', '0');
        trace('generate', 'template=off_topic llm_calls=0');
      } else {
        if (Math.random() < 0.14) {
          trace('generate', 'HTTP 429 rate-limited → backoff 400ms, retry', true);
          await sleep(STEP);
        }
        stats.llm++;
        mode = 'llm';
        reply = compose(intent, prodId, top.length);
        badge('generate', '1');
        trace('generate', `llm_call=1 tokens≈${40 + Math.round(Math.random() * 40)}`);
        updateStats();
      }
      await sleep(STEP);

      // 06 validate
      light('validate');
      if (p && /price|promo|info/.test(intent)) trace('validate', `price=$${p.price} ✓ promo ✓ language ✓`);
      else trace('validate', 'facts ✓ language ✓');
      await sleep(STEP);

      // 07 respond
      light('respond');
      answered.set(key, performance.now());
      top.forEach((ev) => tag(ev, 'done', 'answered ✓'));
      const who = top.some((e) => e.you) ? ' (incl. you)' : '';
      hostMsg(reply,
        `${mode === 'llm' ? '1 LLM call' : 'template · 0 LLM calls'} · ${top.length} viewer${top.length > 1 ? 's' : ''}${who} · validated ✓`);
      trace('respond', `sent → ${top.length} viewer${top.length > 1 ? 's' : ''} · ${mode}`);
      await sleep(STEP);
      light(null);

      Object.values(CATALOG).forEach((c) => { c.stock = Math.max(3, c.stock - Math.floor(Math.random() * 3)); });
      if (decisions % 4 === 0) {
        pinned = PIN_ORDER[(PIN_ORDER.indexOf(pinned) + 1) % PIN_ORDER.length];
        pinnedEl.innerHTML = 'Pinned: <b></b>';
        pinnedEl.querySelector('b').textContent = CATALOG[pinned].name;
        pinnedEl.classList.remove('flash'); void pinnedEl.offsetWidth; pinnedEl.classList.add('flash');
        trace('ground', `pinned item → sku=${CATALOG[pinned].sku}`);
      }
    };

    /* ---- loops ---- */
    const push = (user, text, you) => {
      const { li, tg } = addChat(user, text, you);
      buffer.push({ user, text, you, li, tg });
      stats.in++;
      updateStats();
    };
    const nextScripted = () => { const [u, t] = SCRIPT[scriptIdx++ % SCRIPT.length]; push(u, t, false); };
    const producer = async () => { for (;;) { await sleep(rand(1050, 1750)); nextScripted(); } };
    const consumer = async () => { for (;;) { await sleep(1000); if (buffer.length) await decide(); } };

    const start = () => {
      if (started) return;
      started = true;
      hostMsg('Welcome in! Ask me anything about today’s picks.', 'greeting · template', false);
      nextScripted(); nextScripted(); nextScripted();
      producer();
      consumer();
    };

    const setPaused = (v) => {
      userPaused = v;
      toggleBtn.textContent = v ? 'Resume' : 'Pause';
      toggleBtn.setAttribute('aria-pressed', String(v));
      lab.classList.toggle('paused', v);
    };
    toggleBtn.addEventListener('click', () => setPaused(!userPaused));

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const v = input.value.trim().slice(0, 80);
      if (!v) return;
      push('you', v, true);
      input.value = '';
      if (userPaused) setPaused(false);
    });
    $$('#suggest button').forEach((b) => b.addEventListener('click', () => {
      push('you', b.textContent, true);
      if (userPaused) setPaused(false);
    }));

    new IntersectionObserver((es) => {
      es.forEach((e) => {
        inView = e.isIntersecting;
        if (inView) start();
      });
    }, { threshold: 0.15 }).observe(lab);
  }
})();
