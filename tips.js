/* 提示只在本机记进度。配置中的 id 与文案、数组顺序无关。 */
window.createSiteTips = photos => {
  const hint = document.querySelector('#dock-hint');
  const audio = document.querySelector('#audio');
  const tips = window.AUTO?.tips || [];
  const rule = trigger => tips.find(t => t.trigger === trigger);
  const pool = tips.filter(t => t.random !== false);
  const photosNeeded = new Set(photos.map(p => String(p.id)));
  const key = 'x1-tips';
  const ids = values => Array.isArray(values) ? values.filter(v => typeof v === 'string') : [];
  let visits = 0, seen = new Set(), viewed = new Set(), recent = [];
  function restore() {
    try {
      const data = JSON.parse(localStorage.getItem(key));
      if (!data) return;
      visits = Number.isSafeInteger(data.visits) && data.visits > 0 ? data.visits : 0;
      seen = new Set(ids(data.seen));
      viewed = new Set(ids(data.photos));
      recent = ids(data.recent).slice(-8);
    } catch { /* 禁用存储时沿用当前页面的记录 */ }
  }
  function save() {
    try {
      localStorage.setItem(key, JSON.stringify({ visits, seen: [...seen], photos: [...viewed], recent }));
    } catch { /* 存储已满时仍可轮播 */ }
  }
  restore();
  addEventListener('storage', e => { if (e.key === key) restore(); });

  const text = document.createElement('span');
  text.className = 'tip-text';
  hint.replaceChildren(text);
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const pixelsPerSecond = 32, pauseMs = 1500;
  let slide, distance;
  function updateSlide() {
    const overflow = reducedMotion.matches ? 0 : Math.max(0, text.offsetWidth - hint.clientWidth);
    if (overflow === distance) return;
    distance = overflow;
    slide?.cancel();
    slide = null;
    hint.scrollLeft = 0;
    if (!distance) return;

    // 往返交界的两次半停顿合成一次完整停顿，首轮再补半次。
    const hold = pauseMs / 2;
    const duration = distance / pixelsPerSecond * 1000 + pauseMs;
    const start = 'translateX(0)';
    const end = `translateX(-${distance}px)`;
    slide = text.animate([
      { transform: start }, { transform: start, offset: hold / duration },
      { transform: end, offset: 1 - hold / duration }, { transform: end },
    ], { duration, delay: hold, easing: 'linear', direction: 'alternate', iterations: Infinity });
  }
  // 窗口、字体或异步公式的宽度变化都可能改变实际溢出量。
  const sizes = new ResizeObserver(updateSlide);
  sizes.observe(hint);
  sizes.observe(text);
  reducedMotion.addEventListener('change', updateSlide);

  function render(tip) {
    const year = new Date().getFullYear();
    text.textContent = tip.text.replaceAll('{yearsLeft}', 2126 - year)
      .replaceAll('{year}', year).replaceAll('{nextMillennium}', year + 1000);
    if (tip.format === 'rainbow') {
      const letters = Array.from(tip.text, char => {
        const span = document.createElement('span');
        span.textContent = char;
        span.className = 'tip-letter';
        return span;
      });
      text.replaceChildren(...letters);
      // 按字形实际宽度分配色相，让半角 Tips 只占对应的一小段。
      const widths = letters.map(el => el.getBoundingClientRect().width);
      const total = widths.reduce((sum, width) => sum + width, 0);
      let offset = 0;
      letters.forEach((el, i) => {
        el.style.setProperty('--hue', 285 * offset / (total - widths.at(-1) || 1));
        offset += widths[i];
      });
    } else if (tip.format === 'markdown' && window.Render) {
      text.innerHTML = window.Render.md(tip.text, { rawHtml: false });
      window.Render.math(text);
    }
    hint.title = hint.textContent;
    distance = undefined;
    updateSlide();
  }

  const available = t => t && !recent.includes(t.id) && !(t.once && seen.has(t.id));
  const passed = t => t.probability == null || Math.random() < t.probability;
  function draw(first) {
    const now = new Date();
    const date = [now.getMonth() + 1, now.getDate()].map(n => String(n).padStart(2, '0')).join('-');
    const choices = pool.filter(t => available(t) && (!first || t.first !== false)
      && (!t.playing || (audio && !audio.paused && !audio.ended && !audio.error && audio.readyState >= 3))
      && (!t.visit || visits >= t.visit)
      && (!t.date || t.date === date)
      && (!t.hours || (now.getHours() >= t.hours[0] && now.getHours() < t.hours[1])));
    let n = Math.random() * choices.reduce((sum, t) => sum + (t.weight ?? 1), 0);
    return choices.find(t => (n -= t.weight ?? 1) < 0);
  }

  // 集齐时先让访客读完最后一条。条件由已读记录推导，刷新不会丢失待显示的提示。
  function reward() {
    const gallery = rule('photos');
    if (available(gallery) && photosNeeded.size && [...photosNeeded].every(id => viewed.has(id))) return gallery;
    const normal = rule('pool');
    if (available(normal) && pool.length && pool.every(t => seen.has(t.id))) return normal;
    const all = rule('all');
    if (available(all) && tips.every(t => t === all || t.trigger === 'never' || seen.has(t.id))) return all;
  }
  const dialog = document.querySelector('#photo-dialog');
  const visible = () => !document.hidden && !dialog.open;
  let timer, pending, current, first = true;
  function show(tip) {
    if (!available(tip)) return false;
    clearTimeout(timer);
    render(tip);
    current = tip;
    first = false;
    seen.add(tip.id);
    recent = [...recent, tip.id].slice(-8);
    save();
    const firstPass = distance / pixelsPerSecond * 1000 + 2 * pauseMs;
    timer = setTimeout(rotate, Math.max(reward() ? 6000 : 30000, firstPass));
    return true;
  }
  function rotate() {
    if (!visible()) return;
    const next = pending;
    pending = null;
    if (show(next) || show(reward()) || show(draw(first))) return;
    timer = setTimeout(rotate, 30000);
  }
  function trigger(tip) {
    if (!available(tip) || !passed(tip)) return;
    if (visible()) show(tip);
    else pending = tip;
  }

  function rapidReload() {
    const tip = rule('reload');
    if (!tip) return;
    // 同一标签页的实际刷新才算，站内跳转、前进后退和新标签页不计。
    try {
      const reload = performance.getEntriesByType('navigation')[0]?.type === 'reload';
      const now = Date.now();
      const history = reload ? JSON.parse(sessionStorage.getItem('x1-tip-reloads') || '[]') : [];
      if (reload) history.push(now);
      const times = history.filter(t => t <= now && now - t <= tip.seconds * 1000).slice(-tip.count);
      sessionStorage.setItem('x1-tip-reloads', JSON.stringify(times));
      if (times.length >= tip.count && passed(tip)) return tip;
    } catch { /* 无会话存储 */ }
  }
  // 用时间戳判断倒流，切换时区不会误触。只在打开、离开和时钟事件时写入。
  const morning = rule('morning');
  const rollback = rule('rollback');
  const rollbackMs = 60000;
  const clockKey = 'x1-tips-clock';
  let lastTime = 0, inMorning = false;
  function rememberTime() {
    try { localStorage.setItem(clockKey, String(lastTime)); } catch {}
  }
  function clockEvent() {
    const now = new Date();
    const backwards = lastTime - now.getTime() >= rollbackMs;
    const inside = morning && now.getFullYear() === morning.year
      && now.getHours() >= morning.hours[0] && now.getHours() < morning.hours[1];
    const event = backwards && rollback ? rollback : inside && !inMorning ? morning : null;
    lastTime = now.getTime();
    inMorning = inside;
    return event;
  }
  function checkClock() {
    if (document.hidden) return;
    const event = clockEvent();
    if (event) {
      rememberTime();
      trigger(event);
    }
    if (morning && !inMorning) {
      if (pending === morning) pending = null;
      if (current === morning) rotate();
    }
  }
  if (tips.length) {
    visits++;
    save();
    try { lastTime = Number(localStorage.getItem(clockKey)); } catch {}
    const timed = clockEvent();
    rememberTime();
    const reload = rapidReload();
    const visit = tips.find(t => t.visit === visits);
    pending = visit || (available(timed) && timed) || reload;
    rotate();
    if (visit && timed) pending = timed;
    if (morning || rollback) {
      setInterval(checkClock, 1000);
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) rememberTime();
        else checkClock();
      });
    }
    const dwell = rule('dwell');
    if (dwell) setTimeout(() => trigger(dwell), dwell.seconds * 1000);
    function resume() {
      clearTimeout(timer);
      if (!visible()) return;
      if (first || pending || reward()) rotate();
      else timer = setTimeout(rotate, 30000);
      observeGallery(document.querySelector('.photo-grid'));
    }
    document.addEventListener('visibilitychange', resume);
    dialog.addEventListener('close', resume);
  }

  const stages = tips.filter(t => t.trigger === 'theme').sort((a, b) => a.count - b.count);
  let started = 0, switches = 0, active = false;
  addEventListener('site-theme-change', () => {
    if (!stages.length) return;
    const now = Date.now();
    if (!switches || now - started > stages[0].seconds * 1000) {
      started = now;
      switches = 0;
      active = false;
    }
    switches++;
    const stage = stages.find(t => switches === t.count);
    if (!stage) return;
    if (stage === stages[0]) active = passed(stage);
    if (active) show(stage);
  });

  function viewPhotos(ids) {
    if (!available(rule('photos'))) return;
    const before = viewed.size;
    for (const id of ids) if (photosNeeded.has(id)) viewed.add(id);
    if (viewed.size === before) return;
    save();
    if (visible() && reward()) rotate();
  }
  let observer;
  function observeGallery(grid) {
    observer?.disconnect();
    if (!grid || !available(rule('photos')) || !window.IntersectionObserver) return;
    observer = new IntersectionObserver((entries, source) => {
      if (!visible()) return;
      const shots = entries.filter(e => e.intersectionRatio >= 0.5).map(e => e.target);
      viewPhotos(shots.map(el => el.dataset.photo));
      for (const shot of shots) source.unobserve(shot);
    }, { threshold: 0.5, rootMargin: `0px 0px -${hint.closest('form').offsetHeight}px` });
    for (const shot of grid.querySelectorAll('[data-photo]')) {
      if (!viewed.has(shot.dataset.photo)) observer.observe(shot);
    }
  }
  return { observeGallery, viewPhotos, quitVim: () => trigger(rule(':q!')) };
};
