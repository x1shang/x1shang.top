/* 提示只在本机记进度。配置中的 id 与文案、数组顺序无关。 */
window.createSiteTips = photos => {
  const hint = document.querySelector('#dock-hint');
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

  function render(tip) {
    hint.textContent = tip.text;
    if (tip.format === 'rainbow') {
      const letters = Array.from(tip.text, char => {
        const span = document.createElement('span');
        span.textContent = char;
        span.className = 'tip-letter';
        return span;
      });
      hint.replaceChildren(...letters);
      // 按字形实际宽度分配色相，让半角 Tips 只占对应的一小段。
      const widths = letters.map(el => el.getBoundingClientRect().width);
      const total = widths.reduce((sum, width) => sum + width, 0);
      let offset = 0;
      letters.forEach((el, i) => {
        el.style.setProperty('--hue', 285 * offset / (total - widths.at(-1) || 1));
        offset += widths[i];
      });
    } else if (tip.format === 'markdown' && window.Render) {
      hint.innerHTML = window.Render.md(tip.text, { rawHtml: false });
      window.Render.math(hint);
    }
    hint.title = hint.textContent;
  }

  const available = t => t && !recent.includes(t.id) && !(t.once && seen.has(t.id));
  const passed = t => t.probability == null || Math.random() < t.probability;
  function draw(first) {
    const now = new Date();
    const date = [now.getMonth() + 1, now.getDate()].map(n => String(n).padStart(2, '0')).join('-');
    const choices = pool.filter(t => available(t) && (!first || t.first !== false)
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
  let timer, pending, first = true;
  function show(tip) {
    if (!available(tip)) return false;
    clearTimeout(timer);
    render(tip);
    first = false;
    seen.add(tip.id);
    recent = [...recent, tip.id].slice(-8);
    save();
    timer = setTimeout(rotate, reward() ? 6000 : 30000);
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
      const times = history.filter(t => now - t <= tip.seconds * 1000).slice(-tip.count);
      sessionStorage.setItem('x1-tip-reloads', JSON.stringify(times));
      if (times.length >= tip.count && passed(tip)) return tip;
    } catch { /* 无会话存储 */ }
  }
  if (tips.length) {
    visits++;
    save();
    const reload = rapidReload();
    pending = tips.find(t => t.visit === visits) || reload;
    rotate();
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
