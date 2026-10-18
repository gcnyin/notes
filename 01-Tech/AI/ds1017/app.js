/* ==========================================================================
   1017 · 掀翻底牌 — interactions
   No external dependencies. All motion is CSS / Canvas / WebAudio.
   ========================================================================== */
(() => {
  'use strict';

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const nf = new Intl.NumberFormat('zh-CN');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const isReduced = () => reducedMotion.matches;

  const store = {
    get(key, fallback) {
      try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; }
      catch { return fallback; }
    },
    set(key, value) {
      try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
    },
  };

  /* ---------------------------------------------------------------- sound */
  const Sound = (() => {
    let ctx = null;
    let enabled = false;
    const ensure = () => {
      if (!ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        ctx = new AC();
      }
      if (ctx.state === 'suspended') ctx.resume();
      return ctx;
    };
    const blip = (freq = 540, dur = 0.045, type = 'sine', gain = 0.035, delay = 0) => {
      if (!enabled) return;
      const c = ensure(); if (!c) return;
      const t0 = c.currentTime + delay;
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = type; osc.frequency.setValueAtTime(freq, t0);
      osc.frequency.exponentialRampToValueAtTime(Math.max(60, freq * 0.82), t0 + dur);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(gain, t0 + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(g).connect(c.destination);
      osc.start(t0); osc.stop(t0 + dur + 0.02);
    };
    return {
      get enabled() { return enabled; },
      toggle() {
        enabled = !enabled;
        if (enabled) { ensure(); blip(620, .06, 'triangle', .04); setTimeout(() => blip(880, .08, 'sine', .03), 80); }
        return enabled;
      },
      nav(dir = 1) { blip(dir > 0 ? 520 : 390, .045, 'triangle', .028); },
      pop() { blip(780, .06, 'sine', .035); setTimeout(() => blip(1040, .06, 'sine', .025), 45); },
      soft() { blip(420, .035, 'sine', .018); },
      sonar() { blip(280, .5, 'sine', .03); setTimeout(() => blip(420, .45, 'sine', .02), 90); setTimeout(() => blip(560, .4, 'sine', .015), 190); },
      coin() { blip(880, .06, 'square', .02); setTimeout(() => blip(1320, .09, 'square', .016), 55); },
      whoosh() {
        if (!enabled) return;
        const c = ensure(); if (!c) return;
        const bufferSize = c.sampleRate * .35;
        const buffer = c.createBuffer(1, bufferSize, c.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize) * .35;
        const src = c.createBufferSource(); src.buffer = buffer;
        const filter = c.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.value = 900;
        const g = c.createGain(); g.gain.value = .05;
        src.connect(filter).connect(g).connect(c.destination); src.start();
      },
    };
  })();

  /* --------------------------------------------------------------- theme */
  const THEME = {
    cream:    { lum: 'light', bg: '#F4EFE3', accent: '#FF5D3A' },
    sky:      { lum: 'light', bg: '#C9ECFF', accent: '#FF5D3A' },
    lime:     { lum: 'light', bg: '#DEFF64', accent: '#133FE8' },
    cobalt:   { lum: 'blue',  bg: '#123BDB', accent: '#D8FF3D' },
    ice:      { lum: 'light', bg: '#DDF3FF', accent: '#FF5D3A' },
    pink:     { lum: 'pink',  bg: '#FFD9E7', accent: '#133FE8' },
    mint:     { lum: 'light', bg: '#D9F7E7', accent: '#FF5D3A' },
    ink:      { lum: 'dark',  bg: '#0D1424', accent: '#D8FF3D' },
  };
  const MASCOT_HINTS = {
    1: '点那只官方鲸鱼，有声呐。',
    2: '先崩后发，这很 D 老师。',
    3: '别只看参数，看看坐标轴。',
    4: '拖滑块，算算一年省多少。',
    5: '点表格行，看看在测什么。',
    6: '拖预算线，看谁能进你的预算。',
    7: '点 RUN，看它少绕几圈。',
    8: '选个愿望，按「许愿」。',
    9: '搜索按成功次数计费哦。',
    10: '翻牌吧，四张都有背面。',
    11: '掀桌之前，先看清牌面。',
    12: '冷水要泼，但别泼灭。',
    13: '选个身份，把清单带走。',
    14: '许个愿，我帮你记着。',
  };
  const MASCOT_MOODS = { 1: 'happy', 2: 'wow', 3: 'cool', 4: 'wow', 5: 'cool', 6: 'cool', 7: 'happy', 8: 'wow', 9: 'happy', 10: 'cool', 11: 'cool', 12: 'wow', 13: 'happy', 14: 'happy' };
  const MASCOT_CARD = { 1: '1017', 4: '¥1.6', 5: '77.0', 8: 'WISH', 10: '4', 14: '♡' };

  /* ------------------------------------------------------------- elements */
  const body = document.body;
  const deck = $('#deck');
  const slides = $$('.slide');
  const total = slides.length;
  let current = 0;
  let isAnimating = false;
  let pendingTarget = null;
  let wheelLock = 0;
  let toastTimer = 0;
  const slideThemes = slides.map(s => s.dataset.theme || 'cream');

  /* ------------------------------------------------------------- helpers */
  function toast(message, duration = 2200) {
    const el = $('#toast');
    if (!el) return;
    el.textContent = message;
    el.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('is-on'), duration);
  }

  function setRangeFill(input, pct) {
    if (!input) return;
    input.style.setProperty('--val', clamp(pct, 0, 100) + '%');
  }

  function formatCompact(n) {
    if (!isFinite(n)) return '—';
    if (n >= 1e8) return (n / 1e8).toFixed(n >= 1e9 ? 0 : 1).replace(/\.0$/, '') + ' 亿';
    if (n >= 1e4) return (n / 1e4).toFixed(n >= 1e5 ? 0 : 1).replace(/\.0$/, '') + ' 万';
    return nf.format(Math.round(n));
  }
  function formatYuan(n) { return '¥' + formatCompact(n); }
  function formatCalls(n) { return nf.format(Math.round(n)); }

  function playReveal(el, options = {}) {
    if (!el || isReduced()) return;
    el.animate(
      [{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }],
      { duration: 500, delay: options.delay || 0, easing: 'cubic-bezier(.22,.9,.25,1)', fill: 'both' }
    );
  }

  /* ------------------------------------------------------------ navigation */
  function slideIndexFromHash() {
    const m = location.hash.match(/s(\d+)/);
    if (!m) return 0;
    return clamp(parseInt(m[1], 10) - 1, 0, total - 1);
  }

  function setTheme(index) {
    const theme = THEME[slideThemes[index]] || THEME.cream;
    body.dataset.lum = theme.lum;
    body.style.setProperty('--ui-bg', theme.bg);
    body.style.setProperty('--ui-accent', theme.accent);
    if (window.Ambient) window.Ambient.setDark(theme.lum !== 'light');
  }

  function updateChrome(index) {
    const slide = slides[index];
    const chapter = (slide.dataset.chapter || '').split('/');
    $('#chapterNo').textContent = (chapter[0] || '').trim();
    $('#chapterName').textContent = (chapter[1] || slide.dataset.title || '').trim();
    $('#slideNo').textContent = String(index + 1).padStart(2, '0');
    $('#slideTitle').textContent = slide.dataset.title || '';
    $('#prevBtn').disabled = index === 0;
    $('#nextBtn').disabled = index === total - 1;
    $$('.progress-seg').forEach((seg, i) => {
      seg.classList.toggle('is-done', i < index);
      seg.classList.toggle('is-current', i === index);
      seg.setAttribute('aria-current', i === index ? 'step' : 'false');
    });
    $$('.ov-card').forEach((card, i) => card.classList.toggle('is-current', i === index));
    // mascot
    const mascot = $('#mascot');
    if (mascot) {
      mascot.dataset.mood = MASCOT_MOODS[index + 1] || 'happy';
      const cardText = $('#mascotCardText');
      if (cardText) cardText.textContent = MASCOT_CARD[index + 1] || '1017';
    }
    body.dataset.slide = String(index + 1);
    document.title = `${String(index + 1).padStart(2, '0')} / ${total} · ${slide.dataset.title || '1017'} — 掀翻底牌`;
  }

  function enterSlide(index, first = false) {
    const slide = slides[index];
    setTheme(index);
    updateChrome(index);
    setTimeout(() => showMascotHint(index + 1), first ? 1800 : 700);
    if (index === 5) setTimeout(layoutFrontier, 80);
    if (index === 6) resetRace();
    if (index === 12) updatePersonaProgress();
    if (!isReduced()) {
      // gently replay selected animations
      $$('#slide' + (index + 1) + ' .is-active') // noop safeguard
    }
  }

  function goTo(index, opts = {}) {
    index = clamp(index, 0, total - 1);
    if (isAnimating && !opts.instant) { pendingTarget = index; return; }
    if (index === current && !opts.force) { pendingTarget = null; return; }
    if (opts.instant) pendingTarget = null;
    const prev = current;
    const dir = index >= prev ? 'next' : 'prev';
    if (!opts.instant) {
      isAnimating = true;
      deck.dataset.dir = dir;
      wipeTransition(dir);
      const old = slides[prev];
      old.classList.remove('is-active');
      old.classList.add('is-leaving');
      setTimeout(() => old.classList.remove('is-leaving'), 600);
      if (old.contains(document.activeElement)) document.activeElement.blur();
    }
    current = index;
    const nextSlide = slides[current];
    nextSlide.classList.add('is-active');
    nextSlide.setAttribute('aria-hidden', 'false');
    slides.forEach((s, i) => {
      if (i !== current) s.setAttribute('aria-hidden', 'true');
      if (i !== prev && i !== current) s.classList.remove('is-leaving');
    });
    if (opts.instant) {
      slides.forEach((s, i) => { if (i !== current) s.classList.remove('is-leaving'); });
    }
    enterSlide(current, opts.instant);
    history.replaceState(null, '', '#s' + (current + 1));
    if (!opts.instant) {
      Sound.nav(dir === 'next' ? 1 : -1);
      setTimeout(() => {
        isAnimating = false;
        if (pendingTarget != null) {
          const target = pendingTarget; pendingTarget = null;
          if (target !== current) goTo(target);
        }
      }, 520);
    }
    if (current === 13) setTimeout(() => { /* finale entrance */ }, 250);
  }

  function wipeTransition(dir) {
    if (isReduced()) return;
    const wipe = $('#wipe');
    if (!wipe) return;
    const theme = THEME[slideThemes[current]] || THEME.cream;
    wipe.style.background = dir === 'next' ? theme.accent : '#101A36';
    wipe.classList.remove('run');
    void wipe.offsetWidth;
    wipe.classList.add('run');
    setTimeout(() => wipe.classList.remove('run'), 780);
    Sound.whoosh();
  }

  function nextSlide() { goTo((pendingTarget != null ? pendingTarget : current) + 1); }
  function prevSlide() { goTo((pendingTarget != null ? pendingTarget : current) - 1); }

  function buildProgress() {
    const wrap = $('#progress');
    slides.forEach((slide, i) => {
      const b = document.createElement('button');
      b.className = 'progress-seg';
      b.type = 'button';
      b.setAttribute('aria-label', `第 ${i + 1} 页：${slide.dataset.title || ''}`);
      b.title = `${String(i + 1).padStart(2, '0')} / ${slide.dataset.title || ''}`;
      b.addEventListener('click', () => goTo(i));
      wrap.appendChild(b);
    });
  }

  function buildOverview() {
    const grid = $('#overviewGrid');
    slides.forEach((slide, i) => {
      const theme = THEME[slideThemes[i]] || THEME.cream;
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'ov-card';
      b.style.setProperty('--ovc', theme.accent);
      b.innerHTML = `<span class="ov-card__swatch"></span><span class="ov-card__no">${String(i + 1).padStart(2, '0')}</span><span class="ov-card__kicker">${slide.dataset.kicker || 'SLIDE'}</span><span class="ov-card__title">${slide.dataset.title || ''}</span>`;
      b.addEventListener('click', () => { closeOverlays(); goTo(i); });
      grid.appendChild(b);
    });
  }

  /* ------------------------------------------------------------- overlays */
  let openOverlayId = null;
  function openOverlay(id) {
    const overlay = $(id);
    if (!overlay) return;
    closeMiniWindow();
    openOverlayId = id;
    overlay.classList.add('is-open');
    overlay.setAttribute('aria-hidden', 'false');
    if (id === '#overview') {
      const idx = current;
      $$('.ov-card').forEach((c, i) => c.classList.toggle('is-current', i === idx));
    }
    const focusable = overlay.querySelector('button, a, input');
    setTimeout(() => focusable && focusable.focus({ preventScroll: true }), 80);
  }
  function closeOverlays() {
    const focused = document.activeElement;
    $$('.overlay').forEach(o => { o.classList.remove('is-open'); o.setAttribute('aria-hidden', 'true'); });
    openOverlayId = null;
    if (focused && focused.closest && focused.closest('.overlay')) focused.blur();
  }
  function toggleOverlay(id) {
    if (openOverlayId === id) closeOverlays();
    else openOverlay(id);
  }

  /* ----------------------------------------------------------- mini window */
  const mini = $('#mini');
  const miniInput = $('#miniInput');
  const miniMsgs = $('#miniMsgs');
  let miniOpen = false;

  function openMiniWindow(tab) {
    if (!mini) return;
    if (tab) switchMiniTab(tab);
    closeOverlays();
    miniOpen = true;
    mini.classList.add('is-open');
    mini.setAttribute('aria-hidden', 'false');
    mascotTalk('小鲸窗已上线。问点正经的，或者不正经的。', 2600);
    if (window.innerWidth > 780) setTimeout(() => miniInput && miniInput.focus({ preventScroll: true }), 250);
    Sound.pop();
  }
  function closeMiniWindow() {
    if (!mini || !miniOpen) return;
    miniOpen = false;
    mini.classList.remove('is-open');
    mini.setAttribute('aria-hidden', 'true');
    if (document.activeElement && mini.contains(document.activeElement)) document.activeElement.blur();
  }
  function switchMiniTab(name) {
    $$('.mini__tab').forEach(t => {
      const on = t.dataset.miniTab === name;
      t.classList.toggle('is-active', on);
      t.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    $$('.mini__panel').forEach(p => p.classList.toggle('is-on', p.dataset.miniPanel === name));
  }

  const BOT_ANSWERS = [
    { keys: ['便宜', '成本', '价格', '钱', '1.6', '一元'], text: '因为优化目标从「多吐 token」换成了「把任务做完」：自反馈 RL、更短输出、harness 适配。任务级成本自然下来了。' },
    { keys: ['opus', 'claude', '超过', '赢', '第一', '最强'], text: '官方表里，DeepSWE / Automation / ALE / Apex 它领先；但 HLE 42.6 vs 56.3、Terminal 42.3 vs 51.8，仍然有差距。别把一张表当全部世界。' },
    { keys: ['鲸鱼娘', '是谁', '你是谁', '二创', '官方'], text: '社区二创里的非官方形象，我是这次 deck 的原创 SVG 演绎版。官方只有那条蓝鲸 logo，版权归 DeepSeek。' },
    { keys: ['1017', '版本', '是什么', '模型'], text: 'DeepSeek V4.1-Flash-1017，2026-10-17 的日期快照。网页 / App / API 同步更新，权重同日开源。' },
    { keys: ['许愿', 'wish', '编程', '项目'], text: '许愿式编程：一句人话 → 规划 → 写码 → 运行 → 自检。去第 08 页，有个小窗口可以亲手试。' },
    { keys: ['搜索', 'fetch', 'search', 'api'], text: 'Search + Fetch，5 元 / 千次成功调用，失败、超时、空结果不计费。11 月 1 日前 server-side 工具调用还免单。' },
    { keys: ['开源', '权重', 'mit', 'hugging'], text: '权重在 Hugging Face 和 ModelScope 同日开放，官方仓库标注 MIT 许可。可以下载、微调、私有化，但推理硬件还是你自己的账单。' },
    { keys: ['宕机', '补偿', '崩', '故障'], text: '10 月 15 日约 5 小时故障，随后按 10.8—10.14 的消耗金额全额返还赠金。之后，周末就发新模型了。' },
    { keys: ['熊猫', '猫', '吃', '喝'], text: '鲸鱼不吃猫，也不喝咖啡。但如果你要请我喝，我要一杯「冰美式」，谢谢。' },
    { keys: ['爱你', '喜欢', '贴贴', '可爱'], text: '收到。鲸鱼娘把这句写进牌堆了。♡' },
  ];
  function openMiniWithAnswer() {
    if (!miniOpen) openMiniWindow();
  }
  function appendMsg(type, text) {
    if (!miniMsgs) return null;
    const el = document.createElement('div');
    el.className = 'msg ' + (type === 'user' ? 'msg--user' : 'msg--bot');
    if (type === 'user') {
      el.innerHTML = `<p></p>`;
      el.querySelector('p').textContent = text;
    } else {
      el.innerHTML = `<span class="msg__ava"><svg><use href="#whale-mark"/></svg></span><p></p>`;
      el.querySelector('p').textContent = text;
    }
    miniMsgs.appendChild(el);
    miniMsgs.scrollTop = miniMsgs.scrollHeight;
    return el;
  }
  function botReply(question) {
    const q = question.toLowerCase();
    const hit = BOT_ANSWERS.find(a => a.keys.some(k => q.includes(k)));
    return hit ? hit.text : '这个问题超出小窗内存了。试试：为什么便宜 / 能超过 Opus 吗 / 鲸鱼娘是谁 / 许个愿。';
  }
  function sendMiniMessage(text) {
    const q = (text || '').trim();
    if (!q) return;
    appendMsg('user', q);
    if (miniInput) miniInput.value = '';
    const typing = appendMsg('bot', '');
    typing.classList.add('is-typing');
    typing.querySelector('p').innerHTML = '<i></i><i></i><i></i>';
    miniMsgs.scrollTop = miniMsgs.scrollHeight;
    Sound.soft();
    setTimeout(() => {
      typing.classList.remove('is-typing');
      typing.querySelector('p').textContent = botReply(q);
      miniMsgs.scrollTop = miniMsgs.scrollHeight;
    }, 650 + Math.min(850, q.length * 25));
  }

  // drag mini window
  (() => {
    const bar = $('#miniDrag');
    if (!bar || !mini) return;
    let dragging = false, ox = 0, oy = 0;
    bar.addEventListener('pointerdown', e => {
      if (e.target.closest('button')) return;
      if (window.innerWidth <= 780) return;
      const r = mini.getBoundingClientRect();
      mini.style.left = r.left + 'px';
      mini.style.top = r.top + 'px';
      mini.style.right = 'auto';
      mini.style.bottom = 'auto';
      dragging = true;
      ox = e.clientX - r.left; oy = e.clientY - r.top;
      bar.setPointerCapture(e.pointerId);
    });
    bar.addEventListener('pointermove', e => {
      if (!dragging) return;
      const w = mini.offsetWidth, h = mini.offsetHeight;
      const x = clamp(e.clientX - ox, 8, window.innerWidth - w - 8);
      const y = clamp(e.clientY - oy, 8, window.innerHeight - h - 8);
      mini.style.left = x + 'px'; mini.style.top = y + 'px';
    });
    const end = e => { dragging = false; if (bar.hasPointerCapture && bar.hasPointerCapture(e.pointerId)) bar.releasePointerCapture(e.pointerId); };
    bar.addEventListener('pointerup', end);
    bar.addEventListener('pointercancel', end);
    window.addEventListener('resize', () => {
      if (mini.style.left) { mini.style.left = ''; mini.style.top = ''; mini.style.right = ''; mini.style.bottom = ''; }
    });
  })();

  /* -------------------------------------------------------------- mascot */
  const mascot = $('#mascot');
  let mascotBubbleTimer = 0;
  function mascotTalk(text, duration = 3200) {
    if (!mascot) return;
    const bubble = $('#mascotBubble');
    if (!bubble) return;
    bubble.textContent = text;
    mascot.classList.add('is-talking');
    clearTimeout(mascotBubbleTimer);
    mascotBubbleTimer = setTimeout(() => mascot.classList.remove('is-talking'), duration);
  }
  function showMascotHint(slideNo) {
    if (!mascot || miniOpen || window.innerWidth < 740) return;
    const hint = MASCOT_HINTS[slideNo] || '点我，打开小鲸窗。';
    mascotTalk(hint, 4200);
  }
  if (mascot) {
    mascot.addEventListener('click', () => {
      openMiniWindow();
      mascot.classList.add('is-pop');
      setTimeout(() => mascot.classList.remove('is-pop'), 480);
      Sound.pop();
    });
    mascot.addEventListener('dblclick', e => {
      e.preventDefault();
      burstConfetti(window.innerWidth * .82, window.innerHeight * .7, 36);
      mascotTalk('许愿收到！（并没有真的许）', 2200);
      Sound.coin();
    });
    document.addEventListener('pointermove', e => {
      if (!mascot) return;
      const r = mascot.getBoundingClientRect();
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      const px = clamp((e.clientX - cx) / (window.innerWidth * .5), -1, 1);
      const py = clamp((e.clientY - cy) / (window.innerHeight * .5), -1, 1);
      mascot.style.setProperty('--px', px.toFixed(3));
      mascot.style.setProperty('--py', py.toFixed(3));
    }, { passive: true });
  }
  const heroWhale = $('#heroWhale');
  if (heroWhale) {
    let clicks = 0;
    heroWhale.addEventListener('click', () => {
      clicks++;
      heroWhale.classList.remove('is-sonar');
      void heroWhale.offsetWidth;
      heroWhale.classList.add('is-sonar');
      setTimeout(() => heroWhale.classList.remove('is-sonar'), 1500);
      Sound.sonar();
      burstConfetti(heroWhale.getBoundingClientRect().left + 80, heroWhale.getBoundingClientRect().top + 80, 18, 'bubble');
      const lines = ['鲸！声呐已发射。', '77.0 dB，正好是 DeepSWE 的分。', '收到一声鲸鸣。', '别点太狠，鲸鱼也会晕。'];
      toast(lines[Math.min(clicks - 1, lines.length - 1)]);
      if (clicks === 4) {
        mascotTalk('再点，我就要变成鲸鱼娘了。', 2600);
      }
    });
  }

  /* -------------------------------------------------------------- ambient */
  const Ambient = (() => {
    const canvas = $('#ambient');
    if (!canvas) return { setDark(){}, resize(){}, burst(){} };
    const ctx = canvas.getContext('2d');
    let W = 0, H = 0, dpr = 1;
    let dark = false;
    let bubbles = [];
    let fishes = [];
    let confetti = [];
    let pointer = { x: -999, y: -999 };
    let raf = 0;
    let running = true;

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = window.innerWidth; H = window.innerHeight;
      canvas.width = Math.floor(W * dpr); canvas.height = Math.floor(H * dpr);
      canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      seed();
    }
    function seed() {
      const pb = Math.round(clamp(W / 55, 14, 34));
      bubbles = Array.from({ length: pb }, () => newBubble(true));
      fishes = Array.from({ length: 3 }, (_, i) => newFish(i));
    }
    function newBubble(anywhere = false) {
      return {
        x: Math.random() * W,
        y: anywhere ? Math.random() * H : H + Math.random() * 80,
        r: 1 + Math.random() * 5,
        v: .12 + Math.random() * .45,
        drift: (Math.random() - .5) * .22,
        a: .06 + Math.random() * .14,
        hue: Math.random() < .28 ? 'accent' : (Math.random() < .5 ? 'coral' : 'blue'),
      };
    }
    function newFish(i) {
      return {
        x: i % 2 === 0 ? -80 - Math.random() * 300 : W + Math.random() * 300,
        y: 80 + Math.random() * (H - 200),
        s: .35 + Math.random() * .65,
        v: (i % 2 === 0 ? 1 : -1) * (.18 + Math.random() * .4),
        ph: Math.random() * Math.PI * 2,
        amp: 2 + Math.random() * 5,
      };
    }
    function setDark(v) { dark = v; }
    function burst(x, y, count = 34, type = 'confetti') {
      const palette = ['#FF5D3A', '#133FE8', '#D8FF3D', '#FF9EC4', '#8FE8FF', '#FFF6C4'];
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const sp = type === 'bubble' ? (1 + Math.random() * 3.6) : (2 + Math.random() * 7);
        confetti.push({
          x, y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp - (type === 'bubble' ? 1.8 : 2.4),
          g: type === 'bubble' ? -.025 : .12,
          rot: Math.random() * Math.PI, vr: (Math.random() - .5) * .22,
          size: type === 'bubble' ? 2 + Math.random() * 5 : 3 + Math.random() * 6,
          color: palette[(Math.random() * palette.length) | 0],
          life: 1, decay: .007 + Math.random() * .008,
          round: type === 'bubble' || Math.random() < .45,
        });
      }
    }
    function color(name) {
      if (name === 'accent') return dark ? 'rgba(216,255,61,' : 'rgba(216,255,61,';
      if (name === 'coral') return dark ? 'rgba(255,126,97,' : 'rgba(255,93,58,';
      return dark ? 'rgba(197,231,255,' : 'rgba(19,63,232,';
    }
    function drawWhaleFish(x, y, s, dir, ph) {
      const a = dark ? .16 : .12;
      ctx.save();
      ctx.translate(x, y + Math.sin(ph) * 4);
      ctx.scale(dir * s, s);
      ctx.fillStyle = dark ? 'rgba(197,231,255,.2)' : 'rgba(19,63,232,.13)';
      ctx.beginPath();
      ctx.ellipse(0, 0, 24, 12, -.08, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-20, 0); ctx.quadraticCurveTo(-34, -12, -38, 2); ctx.quadraticCurveTo(-33, 3, -22, 6); ctx.closePath(); ctx.fill();
      ctx.fillStyle = dark ? 'rgba(255,255,255,.22)' : 'rgba(255,255,255,.35)';
      ctx.beginPath(); ctx.arc(13, -3, 2, 0, 7); ctx.fill();
      ctx.restore();
    }
    function frame(t) {
      if (!running) return;
      ctx.clearRect(0, 0, W, H);
      // bubbles
      for (let i = 0; i < bubbles.length; i++) {
        const b = bubbles[i];
        b.y -= b.v; b.x += b.drift + Math.sin(t * .0007 + i) * .07;
        const dx = b.x - pointer.x, dy = b.y - pointer.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 120) { b.x += (dx / (dist + 1)) * .6; b.y += (dy / (dist + 1)) * .4; }
        if (b.y < -20 || b.x < -30 || b.x > W + 30) bubbles[i] = newBubble(false);
        const alpha = b.a * (dark ? 1.7 : 1);
        ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.fillStyle = color(b.hue) + alpha + ')';
        ctx.fill();
      }
      // fish silhouettes
      fishes.forEach((f, i) => {
        f.x += f.v;
        drawWhaleFish(f.x, f.y, f.s, f.v > 0 ? 1 : -1, f.ph + t * .001);
        if (f.v > 0 && f.x > W + 100) fishes[i] = newFish(i);
        if (f.v < 0 && f.x < -100) fishes[i] = newFish(i);
      });
      // confetti
      for (let i = confetti.length - 1; i >= 0; i--) {
        const c = confetti[i];
        c.vy += c.g; c.vx *= .994; c.vy *= .994;
        c.x += c.vx; c.y += c.vy; c.rot += c.vr; c.life -= c.decay;
        if (c.life <= 0 || c.y > H + 80) { confetti.splice(i, 1); continue; }
        ctx.save(); ctx.globalAlpha = clamp(c.life, 0, 1); ctx.translate(c.x, c.y); ctx.rotate(c.rot);
        ctx.fillStyle = c.color;
        if (c.round) { ctx.beginPath(); ctx.arc(0, 0, c.size * .55, 0, Math.PI * 2); ctx.fill(); }
        else ctx.fillRect(-c.size / 2, -c.size / 3, c.size, c.size * .62);
        ctx.restore();
      }
      raf = requestAnimationFrame(frame);
    }
    window.addEventListener('resize', resize, { passive: true });
    window.addEventListener('pointermove', e => { pointer.x = e.clientX; pointer.y = e.clientY; }, { passive: true });
    window.addEventListener('pointerleave', () => { pointer.x = -999; pointer.y = -999; });
    document.addEventListener('visibilitychange', () => {
      running = !document.hidden;
      if (running) raf = requestAnimationFrame(frame); else cancelAnimationFrame(raf);
    });
    resize();
    if (!isReduced()) raf = requestAnimationFrame(frame);
    return { setDark, resize, burst };
  })();
  window.Ambient = Ambient;
  function burstConfetti(x, y, n = 40, type = 'confetti') { Ambient.burst(x, y, n, type); }

  /* ---------------------------------------------------------------- intro */
  function init() {
    buildProgress();
    buildOverview();
    // initial chrome
    slides.forEach((s, i) => s.setAttribute('aria-hidden', i === 0 ? 'false' : 'true'));
    const startIdx = slideIndexFromHash();
    current = startIdx;
    slides[startIdx].classList.add('is-active');
    setTheme(startIdx);
    updateChrome(startIdx);
    deck.dataset.dir = 'next';
    enterSlide(startIdx, true);

    // start button
    const startBtn = $('#btnStart');
    if (startBtn) startBtn.addEventListener('click', () => goTo(1));
    $('#prevBtn')?.addEventListener('click', prevSlide);
    $('#nextBtn')?.addEventListener('click', nextSlide);
    $('#btnOverview')?.addEventListener('click', () => toggleOverlay('#overview'));
    $('#btnHelp')?.addEventListener('click', () => toggleOverlay('#helpOverlay'));
    $('#btnSound')?.addEventListener('click', () => {
      const on = Sound.toggle();
      const btn = $('#btnSound');
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      btn.innerHTML = `<svg><use href="#${on ? 'i-sound' : 'i-mute'}"/></svg>`;
      toast(on ? '音效已打开（很轻）' : '音效已关闭');
    });
    $('#btnFullscreen')?.addEventListener('click', toggleFullscreen);
    $$('[data-close-overlay]').forEach(el => el.addEventListener('click', closeOverlays));
    $$('[data-open-mini]').forEach(el => el.addEventListener('click', () => openMiniWindow()));
    $$('[data-open-sources]').forEach(el => el.addEventListener('click', () => openOverlay('#sources')));
    $('#miniClose')?.addEventListener('click', closeMiniWindow);
    $$('.mini__tab').forEach(t => t.addEventListener('click', () => switchMiniTab(t.dataset.miniTab)));
    $('#miniForm')?.addEventListener('submit', e => { e.preventDefault(); sendMiniMessage(miniInput.value); });
    $$('#miniSuggest button').forEach(b => b.addEventListener('click', () => sendMiniMessage(b.dataset.q)));

    // wheel & touch & keys
    window.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('keydown', onKey);
    bindSwipe();
    window.addEventListener('hashchange', () => {
      const idx = slideIndexFromHash();
      if (idx !== current) goTo(idx, { instant: true });
    });
    window.addEventListener('resize', debounce(() => { Ambient.resize(); layoutFrontier(); }, 180));
    // mark loaded
    setTimeout(() => body.classList.add('loaded'), 80);
  }

  function toggleFullscreen() {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => toast('浏览器拒绝了全屏'));
    } else {
      document.exitFullscreen?.();
    }
  }

  function debounce(fn, wait) {
    let t = 0;
    return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), wait); };
  }

  function onWheel(e) {
    if (window.innerWidth <= 980) return;
    if (openOverlayId || miniOpen) return;
    if (e.target.closest('.mini, .overlay, .bench__table, input, textarea')) return;
    const now = performance.now();
    if (now < wheelLock) return;
    const dy = e.deltaY;
    if (Math.abs(dy) < 22) return;
    e.preventDefault();
    wheelLock = now + 780;
    if (dy > 0) nextSlide(); else prevSlide();
  }

  function onKey(e) {
    const tag = (e.target.tagName || '').toLowerCase();
    const typing = tag === 'input' || tag === 'textarea' || e.target.isContentEditable;
    if (e.key === 'Escape') {
      if (openOverlayId) { closeOverlays(); return; }
      if (miniOpen) { closeMiniWindow(); return; }
      return;
    }
    if (typing) return;
    if (openOverlayId || miniOpen) return;
    switch (e.key) {
      case 'ArrowRight': case 'ArrowDown': case 'PageDown': case ' ': e.preventDefault(); nextSlide(); break;
      case 'ArrowLeft': case 'ArrowUp': case 'PageUp': e.preventDefault(); prevSlide(); break;
      case 'Home': e.preventDefault(); goTo(0); break;
      case 'End': e.preventDefault(); goTo(total - 1); break;
      case 'o': case 'O': toggleOverlay('#overview'); break;
      case 's': case 'S': toggleOverlay('#sources'); break;
      case 'f': case 'F': toggleFullscreen(); break;
      case 'm': case 'M': $('#btnSound')?.click(); break;
      case '?': toggleOverlay('#helpOverlay'); break;
      default: break;
    }
  }

  function bindSwipe() {
    let sx = 0, sy = 0, tracking = false;
    document.addEventListener('pointerdown', e => {
      if (e.pointerType === 'mouse') return;
      if (e.target.closest('button, input, .mini, .overlay, .plot, .harness-window, .bench__table, .wish-custom')) return;
      tracking = true; sx = e.clientX; sy = e.clientY;
    }, { passive: true });
    document.addEventListener('pointerup', e => {
      if (!tracking) return;
      tracking = false;
      const dx = e.clientX - sx, dy = e.clientY - sy;
      if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.4) {
        if (dx < 0) nextSlide(); else prevSlide();
      } else if (window.innerWidth > 980 && Math.abs(dy) > 80 && Math.abs(dy) > Math.abs(dx) * 1.6) {
        if (dy < 0) nextSlide(); else prevSlide();
      }
    }, { passive: true });
  }

  /* ------------------------------------------------------------- timeline */
  (() => {
    const timeline = $('#timeline');
    if (!timeline) return;
    $$('.tl-card').forEach(card => {
      card.addEventListener('click', () => {
        const open = card.classList.contains('is-open');
        $$('.tl-card').forEach(c => { c.classList.remove('is-open'); c.setAttribute('aria-expanded', 'false'); });
        if (!open) { card.classList.add('is-open'); card.setAttribute('aria-expanded', 'true'); Sound.soft(); }
      });
    });
    $('#replayTimeline')?.addEventListener('click', () => {
      const cards = $$('.tl-card');
      cards.forEach((card, i) => {
        card.classList.remove('is-open');
        card.setAttribute('aria-expanded', 'false');
        if (!isReduced()) card.animate([
          { opacity: 0, transform: 'translateY(24px) scale(.97)' },
          { opacity: 1, transform: 'none' }
        ], { duration: 520, delay: i * 110, easing: 'cubic-bezier(.22,.9,.25,1)', fill: 'both' });
      });
      toast('72 小时，重新播放。');
      Sound.pop();
    });
  })();

  /* --------------------------------------------------------- cost calculator */
  (() => {
    const range = $('#taskRange');
    if (!range) return;
    const prevBtn = $('[data-compare="prev"]');
    const flagBtn = $('[data-compare="flagship"]');
    let compare = 'prev';
    const unit = { prev: 3.5, flagship: 30 };
    const COFFEE = 20;
    const tasksFromSlider = v => Math.round(10 * Math.pow(10, v / 100 * 3));
    function update() {
      const v = +range.value;
      const tasks = tasksFromSlider(v);
      const a = 1.6;
      const b = unit[compare];
      const dailyA = tasks * a;
      const yearlyA = dailyA * 365;
      const dailyB = tasks * b;
      const yearlyB = dailyB * 365;
      const savings = yearlyB - yearlyA;
      $('#taskOut').textContent = nf.format(tasks);
      $('#costA').textContent = formatYuan(dailyA);
      $('#costAYear').textContent = formatYuan(yearlyA) + ' / 年';
      $('#costB').textContent = formatYuan(dailyB);
      $('#costBYear').textContent = formatYuan(yearlyB) + ' / 年';
      $('#savings').textContent = formatYuan(savings);
      $('#coffee').textContent = formatCompact(Math.round(savings / COFFEE));
      const pctA = clamp((dailyA / Math.max(dailyB, 1)) * 100, 5, 100);
      $('#barA').style.width = pctA + '%';
      $('#barB').style.width = '100%';
      $('#compareName').innerHTML = compare === 'prev' ? 'V4.1 Flash <small>旧版 max</small>' : '海外旗舰 <small>估算 ¥30 / 任务</small>';
      setRangeFill(range, v);
    }
    range.addEventListener('input', update);
    function setCompare(v) {
      compare = v;
      prevBtn?.classList.toggle('is-on', v === 'prev');
      flagBtn?.classList.toggle('is-on', v === 'flagship');
      Sound.soft();
      update();
    }
    prevBtn?.addEventListener('click', () => setCompare('prev'));
    flagBtn?.addEventListener('click', () => setCompare('flagship'));
    update();
  })();

  /* ------------------------------------------------------------ benchmarks */
  const BENCH_DATA = {
    coding: [
      { name: 'Terminal-Bench 4.0', note: '真实终端 · Claude Code', vals: [42.3, 31.2, 12.6, 37.9, 39.9, 51.8], desc: '在真实终端环境里完成多步工程任务，考的是会不会用工具、读报错、自己修。' },
      { name: 'DeepSWE v1.1', note: 'mini-swe-v2', vals: [77.0, 74.2, 67.5, 66.9, 73.0, 74.0], desc: '在真实代码仓库里定位并修复问题，按任务通过率算分。' },
      { name: 'ProgramBench', note: '从零写程序', vals: [29.1, 20.3, 17.5, 19.0, 23.0, 37.0], desc: '从零写一个可运行程序，考察从复杂需求到完整代码的落地能力。' },
      { name: 'NL2Repo-Bench', note: '自然语言 → 仓库', vals: [68.2, 65.4, 58.0, 58.0, 56.8, 75.3], desc: '把一句自然语言需求变成完整代码仓库，考察项目级组织能力。' },
    ],
    agent: [
      { name: 'Automation-Bench', note: 'V1.0.6 · 长链路', vals: [60.5, 54.8, 46.7, 48.8, 45.8, 50.3], desc: '自动化长链路办公 / 网页任务，考察多工具协作与状态保持。' },
      { name: "Agents' Last Exam", note: 'Agent 综合大考', vals: [35.4, 31.8, 27.6, 28.5, 26.7, 28.6], desc: '面向 Agent 的综合大考，强调真实任务中的规划、执行与纠错。' },
      { name: 'Apex Bench v1.1', note: '高难度 Agent', vals: [72.1, 64.6, 47.8, 56.6, 54.3, 65.8], desc: '高难度 Agent 任务集合，接近各家旗舰在真实交付中的能力上限。' },
    ],
    multi: [
      { name: 'HLE', note: 'w/o tools · *文本子集', vals: [42.6, 36.8, 43.5, 42.0, 44.5, 56.3], desc: "Humanity's Last Exam，高难度跨学科知识题；带工具时 1017 为 44.0，仍低于 Claude 56.3。" },
      { name: 'Chartography', note: 'w/ tools', vals: [83.0, 78.9, 68.1, null, 79.9, 84.0], desc: '带工具阅读、理解并生成图表，考察多模态与工具的组合能力。' },
      { name: 'BabyVision', note: 'w/ tools', vals: [92.5, 89.6, 85.7, null, 88.9, 94.1], desc: '基础视觉理解测试，考察图表、图像与空间关系的理解。' },
      { name: 'ZeroBench-main', note: 'w/ tools · Pass@5', vals: [51.0, 49.0, 41.0, null, 53.0, 52.0], desc: '极难视觉推理基准，按 Pass@5 计算；1017 仍略低于 GPT 与 Claude。' },
    ],
  };
  const MODEL_NAMES = ['DeepSeek 1017', 'V4.1 Flash', 'Kimi K3', 'GLM-5.3', 'GPT-5.6 Sol', 'Claude Opus 5'];
  let currentBench = 'coding';

  function renderBench(tab = currentBench) {
    currentBench = tab;
    const body = $('#benchBody');
    if (!body) return;
    const rows = BENCH_DATA[tab] || [];
    body.innerHTML = '';
    rows.forEach((row, ri) => {
      const best = Math.max(...row.vals.filter(v => typeof v === 'number'));
      const hero = row.vals[0];
      const rowEl = document.createElement('div');
      rowEl.className = 'bench-row';
      rowEl.tabIndex = 0;
      rowEl.setAttribute('role', 'row');
      rowEl.dataset.desc = row.desc;
      let cells = '';
      row.vals.forEach((v, i) => {
        if (v === null) { cells += `<span class="bench-cell" role="cell" style="--v:0">—</span>`; return; }
        const isBest = v === best;
        const isLoss = i === 0 && (best - v) >= 5;
        const cls = ['bench-cell'];
        if (i === 0) cls.push('is-hero');
        if (isBest) cls.push('is-best');
        if (isLoss) cls.push('is-loss');
        cells += `<span class="${cls.join(' ')}" role="cell" style="--v:${v}">${v.toFixed(1)}</span>`;
      });
      rowEl.innerHTML = `<span class="bench-name" role="rowheader">${row.name}<small>${row.note}</small></span>${cells}`;
      if (hero === best) rowEl.classList.add('is-win');
      rowEl.addEventListener('mouseenter', () => selectBenchRow(row, rowEl));
      rowEl.addEventListener('focus', () => selectBenchRow(row, rowEl));
      rowEl.addEventListener('click', () => {
        $$('.bench-row').forEach(r => r.classList.remove('is-focus'));
        rowEl.classList.add('is-focus');
        selectBenchRow(row, rowEl);
      });
      body.appendChild(rowEl);
      if (!isReduced()) {
        rowEl.animate([
          { opacity: 0, transform: 'translateX(-12px)' },
          { opacity: 1, transform: 'none' },
        ], { duration: 420, delay: 40 + ri * 45, easing: 'cubic-bezier(.22,.9,.25,1)', fill: 'both' });
      }
    });
    updateBenchDesc(rows[0]);
  }
  function selectBenchRow(row, el) {
    $$('.bench-row').forEach(r => r.classList.remove('is-focus'));
    if (el) el.classList.add('is-focus');
    updateBenchDesc(row);
  }
  function updateBenchDesc(row) {
    const box = $('#benchDesc');
    if (!box || !row) return;
    box.innerHTML = `<span>WHAT IT TESTS</span><b>${row.name}</b> ${row.desc}`;
  }
  $$('.bench-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      $$('.bench-tab').forEach(t => { t.classList.remove('is-active'); t.setAttribute('aria-selected', 'false'); });
      tab.classList.add('is-active'); tab.setAttribute('aria-selected', 'true');
      renderBench(tab.dataset.benchTab);
      Sound.soft();
    });
  });

  /* --------------------------------------------------------------- frontier */
  const FRONTIER_DATA = [
    { id: '1017-low', group: '1017', score: 72.5, cost: 1.1, label: '1017 · low', tag: false },
    { id: '1017-high', group: '1017', score: 74.0, cost: 1.3, label: '1017 · high', tag: false },
    { id: '1017-max', group: '1017', score: 77.0, cost: 1.6, label: '1017 · max', tag: true, hero: true },
    { id: 'old-max', group: 'old', score: 74.2, cost: 3.5, label: '旧版 Flash · max', tag: true },
    { id: 'gpt-sol', group: 'rivals', score: 73.0, cost: 25, label: 'GPT-5.6 Sol', tag: true, tagLeft: true },
    { id: 'opus-5', group: 'rivals', score: 74.0, cost: 60, label: 'Claude Opus 5', tag: true, tagLeft: true },
  ];
  const FRONTIER_FILTERS = { 1017: true, old: true, rivals: true };
  let frontierBudget = 2.0;
  let frontierBudgetRaw = 18;
  let frontierRendered = false;
  let frontierResizeObserver = null;

  const xLog = (cost, domain) => (Math.log(cost) - Math.log(domain[0])) / (Math.log(domain[1]) - Math.log(domain[0]));
  const budgetFromSlider = v => 0.9 * Math.pow(100 / 0.9, v / 100);

  function layoutFrontier() {
    const plot = $('#plot');
    if (!plot) return;
    if (!plot.clientWidth) return;
    const w = plot.clientWidth, h = plot.clientHeight;
    if (!w || !h) return;
    frontierRendered = true;
    const pad = { left: 48, top: 22, right: 20, bottom: 47 };
    const cw = w - pad.left - pad.right;
    const ch = h - pad.top - pad.bottom;
    const xDomain = [0.8, 100];
    const yDomain = [55, 80];
    const xPx = cost => pad.left + xLog(cost, xDomain) * cw;
    const yPx = score => pad.top + (1 - (score - yDomain[0]) / (yDomain[1] - yDomain[0])) * ch;
    const points = $('#plotPoints');
    const svg = $('#plotSvg');
    if (!points || !svg) return;
    points.innerHTML = '';

    // axes labels
    const ticks = [1, 2, 5, 10, 30, 100];
    const xAxis = $('.plot__axis--x');
    if (xAxis) {
      const labels = $$('span', xAxis);
      labels.forEach((label, i) => {
        if (ticks[i] == null) return;
        label.style.left = xPx(ticks[i]) + 'px';
      });
    }
    // svg grid + frontier lines
    svg.innerHTML = '';
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    svg.style.left = '0'; svg.style.top = '0'; svg.style.width = '100%'; svg.style.height = '100%';
    const ns = 'http://www.w3.org/2000/svg';
    const addLine = (x1, y1, x2, y2, stroke, dash = '', width = 1, opacity = 1) => {
      const l = document.createElementNS(ns, 'line');
      l.setAttribute('x1', x1); l.setAttribute('y1', y1); l.setAttribute('x2', x2); l.setAttribute('y2', y2);
      l.setAttribute('stroke', stroke); l.setAttribute('stroke-width', width); l.setAttribute('opacity', opacity);
      if (dash) l.setAttribute('stroke-dasharray', dash);
      svg.appendChild(l);
    };
    [0, .2, .4, .6, .8, 1].forEach(f => addLine(pad.left, pad.top + f * ch, pad.left + cw, pad.top + f * ch, 'rgba(16,26,54,.1)', '', 1));
    ticks.forEach(t => addLine(xPx(t), pad.top, xPx(t), pad.top + ch, 'rgba(16,26,54,.08)', '2 5', 1));
    // old frontier
    const oldVisible = FRONTIER_FILTERS.old || FRONTIER_FILTERS.rivals;
    const oldPts = FRONTIER_DATA.filter(p => (p.group === 'old' || p.group === 'rivals')).map(p => [xPx(p.cost), yPx(p.score)]);
    if (oldVisible && oldPts.length) {
      const d = oldPts.sort((a, b) => a[0] - b[0]).map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ');
      const path = document.createElementNS(ns, 'path');
      path.setAttribute('d', d); path.setAttribute('stroke', 'rgba(16,26,54,.35)'); path.setAttribute('stroke-width', '1.8'); path.setAttribute('stroke-dasharray', '6 6');
      svg.appendChild(path);
    }
    // new frontier
    if (FRONTIER_FILTERS['1017']) {
      const newPts = FRONTIER_DATA.filter(p => p.group === '1017').sort((a, b) => a.cost - b.cost).map(p => [xPx(p.cost), yPx(p.score)]);
      const d = newPts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ');
      const glow = document.createElementNS(ns, 'path');
      glow.setAttribute('d', d); glow.setAttribute('stroke', 'rgba(255,93,58,.16)'); glow.setAttribute('stroke-width', '12'); glow.setAttribute('fill', 'none'); glow.setAttribute('stroke-linecap', 'round');
      svg.appendChild(glow);
      const path = document.createElementNS(ns, 'path');
      path.setAttribute('d', d); path.setAttribute('stroke', '#FF5D3A'); path.setAttribute('stroke-width', '2.8'); path.setAttribute('fill', 'none'); path.setAttribute('stroke-linecap', 'round');
      svg.appendChild(path);
    }

    // points
    FRONTIER_DATA.forEach(p => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'point point--' + (p.group === '1017' ? 'ds' : p.group);
      if (p.hero) b.classList.add('point--hero', 'point--max');
      if (p.tagLeft) b.classList.add('point--tag-left');
      b.dataset.model = p.group;
      b.dataset.id = p.id;
      b.style.left = xPx(p.cost) + 'px';
      b.style.top = yPx(p.score) + 'px';
      b.setAttribute('aria-label', `${p.label}: ${p.score}% at ${p.cost} 元`);
      b.innerHTML = `<i class="point__dot"></i><span class="point__tag">${p.label}${p.hero ? ` <b>${p.score}%</b>` : ''}</span>`;
      b.addEventListener('mouseenter', () => { b.classList.add('is-hover'); });
      b.addEventListener('mouseleave', () => { b.classList.remove('is-hover'); });
      if (!FRONTIER_FILTERS[p.group]) b.classList.add('is-dim');
      if (p.cost <= frontierBudget) b.classList.add('is-under');
      points.appendChild(b);
    });

    // budget line
    const budgetLine = $('#plotBudget');
    const tag = $('#budgetTag');
    if (budgetLine) budgetLine.style.left = xPx(frontierBudget) + 'px';
    if (tag) tag.textContent = '预算 ' + formatBudget(frontierBudget);

    // best under budget
    const available = FRONTIER_DATA.filter(p => FRONTIER_FILTERS[p.group] && p.cost <= frontierBudget);
    const best = available.sort((a, b) => (b.score - a.score) || (a.cost - b.cost))[0];
    const bestCard = $('#bestCard');
    if (best) {
      $('#bestScoreV').innerHTML = `${best.score.toFixed(1)}<span>%</span>`;
      $('#bestNameV').textContent = best.group === '1017' ? `DeepSeek 1017 · ${best.id.split('-')[1]}` : best.label;
      $('#bestCostV').textContent = `约 ${formatBudget(best.cost)} / 任务`;
      bestCard?.classList.remove('is-empty');
    } else {
      $('#bestScoreV').innerHTML = `—<span>%</span>`;
      $('#bestNameV').textContent = '这个预算买不到前沿点';
      $('#bestCostV').textContent = '把预算拉到 ¥1.1 试试';
      bestCard?.classList.add('is-empty');
    }
    // budget fill
    const range = $('#budgetRange');
    if (range) {
      range.value = frontierBudgetRaw;
      setRangeFill(range, frontierBudgetRaw);
    }
    const out = $('#budgetOut');
    if (out) out.textContent = formatBudget(frontierBudget).replace('¥', '¥').replace(/^¥(\d+)$/, '¥$1.0');
  }

  function formatBudget(v) {
    if (v >= 10) return '¥' + Math.round(v);
    return '¥' + (Math.round(v * 10) / 10).toFixed(1);
  }

  (() => {
    const range = $('#budgetRange');
    if (!range) return;
    range.addEventListener('input', () => {
      frontierBudgetRaw = +range.value;
      frontierBudget = budgetFromSlider(frontierBudgetRaw);
      setRangeFill(range, frontierBudgetRaw);
      layoutFrontier();
      Sound.soft();
    });
    $$('.legend-chip').forEach(chip => {
      chip.addEventListener('click', () => {
        const key = chip.dataset.modelFilter;
        if (!key) return;
        FRONTIER_FILTERS[key] = !FRONTIER_FILTERS[key];
        chip.classList.toggle('is-off', !FRONTIER_FILTERS[key]);
        chip.classList.toggle('is-on', FRONTIER_FILTERS[key]);
        layoutFrontier();
        Sound.soft();
      });
    });
    const plot = $('#plot');
    if (plot && 'ResizeObserver' in window) {
      frontierResizeObserver = new ResizeObserver(debounce(() => { if (current === 5) layoutFrontier(); }, 100));
      frontierResizeObserver.observe(plot);
    }
  })();

  /* ------------------------------------------------------------------ race */
  let raceTimers = [];
  function clearRaceTimers() { raceTimers.forEach(clearTimeout); raceTimers = []; }
  function resetRace() {
    clearRaceTimers();
    $$('#race .race__steps li').forEach(li => li.classList.remove('is-on'));
    $$('#race .race__lane').forEach(l => l.classList.remove('is-done'));
    const oldMeter = $('#oldMeter'), newMeter = $('#newMeter');
    if (oldMeter) oldMeter.style.width = '0%';
    if (newMeter) newMeter.style.width = '0%';
    const oldScore = $('#oldScore'), newScore = $('#newScore');
    if (oldScore) oldScore.textContent = '—';
    if (newScore) newScore.textContent = '—';
    const oldCap = $('#oldCaption'), newCap = $('#newCaption');
    if (oldCap) oldCap.textContent = '绕路中…';
    if (newCap) newCap.textContent = '准备中…';
    const result = $('#raceResult');
    if (result) result.innerHTML = '<span>点击「跑一单」</span><small>路径越短，交付越快，账单越轻。</small>';
    const btn = $('#runRace');
    if (btn) { btn.classList.remove('is-running'); btn.querySelector('span').textContent = '跑一单，看看'; }
  }
  function runRace() {
    clearRaceTimers();
    const btn = $('#runRace');
    if (btn?.classList.contains('is-running')) return;
    resetRace();
    btn?.classList.add('is-running');
    const btnLabel = btn?.querySelector('span');
    if (btnLabel) btnLabel.textContent = '跑着呢…';
    Sound.soft();
    const oldSteps = $$('#race [data-lane="old"] .race__steps li');
    const newSteps = $$('#race [data-lane="new"] .race__steps li');
    const oldCaptions = ['先想清楚…', '开始写…', '跑一下…', '报错了…', '再想想…', '再改…', '再跑…', '终于交付'];
    const newCaptions = ['拆解任务…', '直接开工…', '运行通过…', '自检 2 处…', '交付。'];
    const oldMeter = $('#oldMeter'), newMeter = $('#newMeter');
    const oldScore = $('#oldScore'), newScore = $('#newScore');
    const oldCap = $('#oldCaption'), newCap = $('#newCaption');
    oldSteps.forEach((li, i) => {
      raceTimers.push(setTimeout(() => {
        li.classList.add('is-on');
        if (oldMeter) oldMeter.style.width = ((i + 1) / oldSteps.length * 100) + '%';
        if (oldCap) oldCap.textContent = oldCaptions[i];
        if (i === oldSteps.length - 1) {
          const lane = $('#race [data-lane="old"]');
          lane?.classList.add('is-done');
          if (oldScore) oldScore.textContent = '8 步';
          if (oldCap) oldCap.textContent = '多绕了 3 步';
          checkRaceDone();
        }
      }, 100 + i * 290));
    });
    newSteps.forEach((li, i) => {
      raceTimers.push(setTimeout(() => {
        li.classList.add('is-on');
        if (newMeter) newMeter.style.width = ((i + 1) / newSteps.length * 100) + '%';
        if (newCap) newCap.textContent = newCaptions[i];
        if (i === newSteps.length - 1) {
          const lane = $('#race [data-lane="new"]');
          lane?.classList.add('is-done');
          if (newScore) newScore.textContent = '5 步';
          if (newCap) newCap.textContent = '提前交付';
          Sound.pop();
          const result = $('#raceResult');
          if (result) result.innerHTML = '<span>同一单，少绕 3 步。</span><small>路径更短 → 交付更快 → 账单更轻。</small>';
          if (btn) { btn.classList.remove('is-running'); if (btnLabel) btnLabel.textContent = '再跑一次'; }
          burstConfetti(window.innerWidth * .72, window.innerHeight * .52, 22);
        }
      }, 150 + i * 260));
    });
  }
  function checkRaceDone() { /* timing intentionally overlaps */ }
  $('#runRace')?.addEventListener('click', runRace);

  /* Render first bench immediately if requested by slide enter (cheap). */
  renderBench('coding');

  /* ------------------------------------------------------------------ wish */
  const WISH_PRESETS = {
    palace: {
      prompt: '做一个可以自由看故宫的 3D 场景',
      logs: ['plan  → 场景拆解：中轴线 / 三重檐 / 材质', 'code  → Three.js 场景 + 轨道相机', 'run   → 启动实时预览', 'check → 自反馈：校正 2 处光照', 'done  → 3D 故宫 ready'],
      status: 'DELIVERED / 3D SCENE',
    },
    racer: {
      prompt: '做一个能开起来的网页赛车游戏',
      logs: ['plan  → 选车 / 赛道 / 速度系统', 'code  → 物理循环 + 碰撞 + HUD', 'run   → 霓虹赛道启动', 'check → 自反馈：抓地力 + 镜头', 'done  → RACER ready'],
      status: 'DELIVERED / PLAYABLE',
    },
    portal: {
      prompt: '用 Godot 复刻一个能玩的《传送门 2》',
      logs: ['plan  → 测试舱 / 传送门 / 物理方块', 'code  → GDScript 交互 + 关卡', 'run   → 第一人称测试舱加载', 'check → 自反馈：传送门法线与音效', 'done  → TEST CHAMBER ready'],
      status: 'DELIVERED / GODOT',
    },
    valley: {
      prompt: '做一个从史前演到现代的 3D 山谷',
      logs: ['plan  → 时间轴 / 地形 / 聚落演进', 'code  → 场景状态 + 相机推移', 'run   → Valley of Ages 播放', 'check → 自反馈：建筑密度与光照', 'done  → VALLEY ready'],
      status: 'DELIVERED / 3D JOURNEY',
    },
    spark: {
      prompt: '做一个只属于你的小项目',
      logs: ['plan  → 理解愿望，拆成可执行步骤', 'code  → 生成骨架与第一版交互', 'run   → 启动本地预览', 'check → 自反馈：修 3 个细节', 'done  → 你的愿望，能跑了'],
      status: 'DELIVERED / YOUR WISH',
    },
  };
  let wishSelected = 'palace';
  let wishTimers = [];
  function clearWishTimers() { wishTimers.forEach(clearTimeout); wishTimers = []; }
  function setWishScene(key, promptText) {
    const data = WISH_PRESETS[key] || WISH_PRESETS.spark;
    wishSelected = key;
    $$('#wishCases .case-chip').forEach(c => c.classList.toggle('is-active', c.dataset.wish === key));
    const prompt = $('#wishPrompt');
    if (prompt) prompt.textContent = promptText || data.prompt;
    $$('#wishPreview .scene').forEach(s => s.classList.toggle('is-on', s.dataset.scene === key));
    const log = $('#wishLog');
    if (log) log.innerHTML = '<span class="log-line">ready. 愿望已接收。</span>';
    const status = $('#wishStatus');
    if (status) status.textContent = 'READY / 等待许愿';
  }
  function runWish() {
    clearWishTimers();
    const data = WISH_PRESETS[wishSelected] || WISH_PRESETS.spark;
    const log = $('#wishLog');
    const status = $('#wishStatus');
    const btn = $('#wishRun');
    if (!log || !btn) return;
    btn.disabled = true;
    btn.classList.add('is-running');
    const label = btn.querySelector('span'); if (label) label.textContent = '许愿中…';
    log.innerHTML = '';
    data.logs.forEach((line, i) => {
      wishTimers.push(setTimeout(() => {
        const el = document.createElement('span');
        el.className = 'log-line is-active';
        el.innerHTML = line.replace(/→/g, '<b>→</b>');
        log.appendChild(el);
        while (log.children.length > 4) log.removeChild(log.firstElementChild);
        log.scrollTop = log.scrollHeight;
        if (status) status.textContent = 'RUNNING / STEP ' + String(i + 1).padStart(2, '0');
        if (i === data.logs.length - 1) {
          if (!isReduced()) {
            const preview = $('#wishPreview');
            if (preview) preview.animate([{ transform: 'scale(.985)', filter: 'brightness(1.4)' }, { transform: 'none', filter: 'none' }], { duration: 600, easing: 'cubic-bezier(.22,.9,.25,1)' });
          }
          if (status) status.textContent = data.status;
          btn.disabled = false;
          btn.classList.remove('is-running');
          if (label) label.textContent = '再许一个';
          const scene = $('#wishPreview');
          if (scene) burstConfetti(scene.getBoundingClientRect().left + scene.offsetWidth * .5, scene.getBoundingClientRect().top + scene.offsetHeight * .5, 18);
          Sound.pop();
        }
      }, 90 + i * 520));
    });
  }
  $$('#wishCases .case-chip').forEach(chip => {
    chip.addEventListener('click', () => { setWishScene(chip.dataset.wish); Sound.soft(); });
  });
  $('#wishRun')?.addEventListener('click', runWish);
  $('#wishCustom')?.addEventListener('submit', e => {
    e.preventDefault();
    const input = $('#wishInput');
    const value = (input?.value || '').trim();
    if (!value) { input?.focus(); toast('先写一个愿望。'); return; }
    setWishScene('spark', value);
    if (input) { input.value = ''; input.blur(); }
    setTimeout(runWish, 250);
  });

  /* ---------------------------------------------------------------- search */
  (() => {
    const range = $('#searchRange');
    const failRange = $('#failRange');
    if (!range) return;
    const callsFromSlider = v => Math.round(1000 * Math.pow(10000, v / 100));
    function update() {
      const calls = callsFromSlider(+range.value);
      const fail = +failRange.value;
      const naive = calls * .005;
      const billed = calls * (1 - fail / 100) * .005;
      const saved = naive - billed;
      $('#searchOut').textContent = formatCalls(calls);
      $('#failOut').textContent = fail + '%';
      $('#searchCost').textContent = '¥' + formatCompact(billed);
      $('#naiveCost').textContent = '¥' + formatCompact(naive);
      $('#savedCost').textContent = '省 ¥' + formatCompact(saved);
      setRangeFill(range, +range.value);
      setRangeFill(failRange, +failRange.value);
    }
    range.addEventListener('input', update);
    failRange.addEventListener('input', update);
    update();
  })();

  /* ------------------------------------------------------------------ cards */
  (() => {
    const cards = $$('.playcard');
    if (!cards.length) return;
    cards.forEach(card => {
      card.addEventListener('click', () => {
        const flipped = card.classList.toggle('is-flipped');
        card.setAttribute('aria-pressed', flipped ? 'true' : 'false');
        Sound.soft();
        if (flipped) {
          const r = card.getBoundingClientRect();
          burstConfetti(r.left + r.width / 2, r.top + r.height / 2, 10);
        }
      });
    });
    const flipAll = $('#flipAll');
    flipAll?.addEventListener('click', () => {
      const allFlipped = cards.every(c => c.classList.contains('is-flipped'));
      cards.forEach(c => {
        c.classList.toggle('is-flipped', !allFlipped);
        c.setAttribute('aria-pressed', (!allFlipped) ? 'true' : 'false');
      });
      const textNode = [...flipAll.childNodes].find(n => n.nodeType === 3);
      if (textNode) textNode.nodeValue = allFlipped ? '一键全翻 ' : '全部收起 ';
      Sound.pop();
    });
  })();

  /* --------------------------------------------------------------- domestic */
  (() => {
    const note = $('#ruleNote');
    const rules = {
      new: { tag: '新尺子', html: '<b>任务交付</b>：每任务成本 × Agent 完成率 × 开源可得性 × 工具链。分数是入场券，交付才是商品。' },
      old: { tag: '旧尺子', html: '<b>参数叙事</b>：参数规模、榜单总分、融资与声量。桌子很大，但离用户的实际任务很远。' },
    };
    $$('[data-rule]').forEach(btn => {
      btn.addEventListener('click', () => {
        $$('[data-rule]').forEach(b => b.classList.toggle('is-on', b === btn));
        const data = rules[btn.dataset.rule];
        if (note && data) note.innerHTML = `<span class="table-note__tag">${data.tag}</span><p>${data.html}</p>`;
        Sound.soft();
      });
    });
    $('#flipTable')?.addEventListener('click', () => {
      const matrix = $('#domesticMatrix');
      matrix?.classList.remove('is-flipping');
      void matrix?.offsetWidth;
      matrix?.classList.add('is-flipping');
      const r = matrix?.getBoundingClientRect();
      if (r) burstConfetti(r.left + r.width / 2, r.top + r.height / 2, 28);
      Sound.coin();
      toast('桌子：我招。新尺子已经生效。');
      const newRule = $('[data-rule="new"]');
      if (newRule && !newRule.classList.contains('is-on')) newRule.click();
    });
  })();

  /* ------------------------------------------------------------------- hype */
  (() => {
    const range = $('#hypeRange');
    if (!range) return;
    const labels = [[25, '微醺'], [50, '清醒'], [75, '冷静'], [101, '冰镇']];
    function update() {
      const v = +range.value;
      setRangeFill(range, v);
      const label = labels.find(([max]) => v < max)?.[1] || '冰镇';
      const el = $('#hypeLabel');
      if (el) el.textContent = label;
      const slide = $('.slide--check');
      if (slide) slide.classList.toggle('hype-hot', v < 30);
    }
    range.addEventListener('input', update);
    update();
  })();

  /* --------------------------------------------------------------- persona */
  (() => {
    const tabs = $$('.persona-tab');
    const panels = $$('.persona-panel');
    if (!tabs.length) return;
    let active = 'dev';
    function switchPersona(key) {
      active = key;
      tabs.forEach(t => t.classList.toggle('is-active', t.dataset.persona === key));
      panels.forEach(p => p.classList.toggle('is-on', p.dataset.panel === key));
      updatePersonaProgress();
      Sound.soft();
    }
    tabs.forEach(t => t.addEventListener('click', () => switchPersona(t.dataset.persona)));
    $$('.task-check input').forEach(input => input.addEventListener('change', updatePersonaProgress));
    window.updatePersonaProgress = updatePersonaProgress;
    function updatePersonaProgress() {
      const panel = panels.find(p => p.dataset.panel === active);
      if (!panel) return;
      const boxes = $$('input[type="checkbox"]', panel);
      const checked = boxes.filter(b => b.checked).length;
      const el = $('#planProgress');
      if (el) el.textContent = `${checked} / ${boxes.length}`;
    }
    $('#copyPlan')?.addEventListener('click', async () => {
      const panel = panels.find(p => p.dataset.panel === active);
      if (!panel) return;
      const title = panel.querySelector('.persona-panel__head b')?.textContent || '';
      const items = $$('.task-check', panel).map((item, i) => `${i + 1}. ${item.querySelector('b')?.textContent || ''}：${item.querySelector('small')?.textContent || ''}`);
      const text = `1017 行动清单 / ${title}\n` + items.join('\n');
      try {
        await navigator.clipboard.writeText(text);
        toast('清单已复制，去干活吧。');
        Sound.coin();
      } catch {
        const ta = document.createElement('textarea');
        ta.value = text; document.body.appendChild(ta); ta.select();
        try { document.execCommand('copy'); toast('清单已复制。'); } catch { toast('复制失败，手动选一下吧。'); }
        ta.remove();
      }
    });
    switchPersona('dev');
  })();

  /* ---------------------------------------------------------------- finale */
  (() => {
    const form = $('#finalWishForm');
    const wall = $('#wishWall');
    if (!form || !wall) return;
    const DEFAULTS = ['把活儿干完，比把话说满更酷。', '希望下次宕机，先发模型再补偿。', '让「许愿」真的成为工作流。', '价格战之后，别忘了可靠性。'];
    let wishes = store.get('ds1017_wishes', []);
    if (!Array.isArray(wishes)) wishes = [];

    function addWishCard(text, saved = false) {
      const extras = $$('.wish-card--extra', wall);
      if (extras.length >= 4) extras[0].remove();
      const card = document.createElement('div');
      card.className = 'wish-card wish-card--extra is-new';
      const idx = wishes.length + 5;
      card.innerHTML = `<span>WISH #${String(idx).padStart(3, '0')}</span><p></p><small>YOU · 1017</small>`;
      card.querySelector('p').textContent = text;
      const colors = ['#FFF2B8', '#D8FF3D', '#BFE9FF', '#FFD9E7'];
      card.style.background = colors[(extras.length + 1) % colors.length];
      card.style.left = (25 + Math.random() * 17) + '%';
      card.style.top = (40 + Math.random() * 12) + '%';
      card.style.transform = `rotate(${(Math.random() * 10 - 5).toFixed(1)}deg)`;
      card.style.zIndex = String(10 + extras.length);
      wall.appendChild(card);
      if (!saved) setTimeout(() => card.classList.remove('is-new'), 900);
      return card;
    }
    // restore wishes
    wishes.slice(-4).forEach(w => addWishCard(w, true));

    form.addEventListener('submit', e => {
      e.preventDefault();
      const input = $('#finalWish');
      const text = (input?.value || '').trim();
      if (!text) { input?.focus(); toast('写点什么再丢进来。'); return; }
      wishes.push(text);
      if (wishes.length > 12) wishes = wishes.slice(-12);
      store.set('ds1017_wishes', wishes);
      addWishCard(text);
      if (input) { input.value = ''; input.blur(); }
      burstConfetti(window.innerWidth * .55, window.innerHeight * .55, 80);
      window.Ambient?.burst(window.innerWidth * .8, window.innerHeight * .35, 28, 'bubble');
      Sound.coin();
      if (mascot) {
        mascot.dataset.mood = 'happy';
        mascot.classList.add('is-pop');
        setTimeout(() => mascot.classList.remove('is-pop'), 500);
        mascotTalk('愿望已写进牌堆。只存在你的浏览器里。', 2800);
      }
      toast(`已收录：${text.slice(0, 18)}${text.length > 18 ? '…' : ''}`);
    });
    $('#btnReplay')?.addEventListener('click', () => { goTo(0); Sound.pop(); });
    $('#btnSources')?.addEventListener('click', () => openOverlay('#sources'));
  })();

  /* ----------------------------------------------------------------- start */
  init();
  // Resize after fonts are ready (helps the chart labels).
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => setTimeout(() => { if (current === 5) layoutFrontier(); }, 60));
  }
  window.addEventListener('load', () => setTimeout(() => { if (current === 5) layoutFrontier(); }, 120));
})();
