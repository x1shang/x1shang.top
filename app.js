/* app.js — 纯静态站点：视图、检索、播放器
   内容 = content.auto.js（自动扫描 content/ 与 assets/）+ content.js（手工条目，同 id 优先）
   排序 = 断言按编号倒序，文章和学术兼顾新作、常读内容和主题分布
   检索 = 底部常驻命令行（全站含正文）
   阅读页 = 简约版式；索引页 = 仿 okmij.org Index 的自适应均衡分栏链接
   没有留言、点赞、友链申请：整站静态，互动层已移除。 */
(() => {
  'use strict';
  const { t: tr, ui } = window.SiteLanguage;
  const A = window.AUTO || {};
  const S = window.SITE || {};
  const R = window.Render || {
    escape: (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])),
    md: (s) => ui`<p>${String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])).replace(/\n{2,}/g, '</p><p>').replace(/\n/g, '<br>')}</p>`,
    sanitizeHtml: (s) => String(s ?? ''),
    renderFile: (f) => ui`<p>${String(f.body ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))}</p>`,
    math: () => {},
    assertionMeta: (a) => `<div class="reading-meta">${esc(a.status || 'PASS')} · ${esc(a.date)}</div>`,
    assertionRevision: (next, href) => `<a href="${esc(href)}">↳ Superseded by ${esc(next.title || next.id)}</a>`,
  };

  /* ------------------------------------------------------------------ 工具 */
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => [...document.querySelectorAll(s)];
  const esc = (v) => R.escape(v);
  /** 链接/资源地址：相对路径原样返回（file:// 直接双击打开也能用），只挡危险协议 */
  const safe = (u) => {
    const raw = String(u ?? '').trim();
    if (!raw) return '#';
    if (/^[a-z][a-z0-9+.-]*:/i.test(raw)) {
      try {
        const p = new URL(raw);
        return ['http:', 'https:', 'mailto:', 'file:'].includes(p.protocol) ? esc(p.href) : '#';
      } catch { return '#'; }
    }
    return esc(raw);
  };
  /* 站点根：从 app.js 自己的绝对地址反推（todo.md §1.4 修法 A）。
     根路径 → https://x1shang.top/ ｜ 预渲染页 → …/articles/x/../../app.js → 仍是根 ｜ file:// 双击 → 本地目录。三者都对。
     为什么需要它：下面的 fetch / href / img / audio 用的是相对路径，而相对路径按「当前文档 URL」解析，
     于是硬打开 /articles/<id>/ 的会话里全都指到 /articles/<id>/ 下面 → 访客图、照片、音乐、RSS 全 404。 */
  const SITE_ROOT = (() => {
    const src = document.currentScript?.src || document.querySelector('script[src$="app.js"]')?.src;
    try { return src ? new URL('.', src).href : new URL('.', location.href).href; }
    catch { return new URL('.', location.href).href; }
  })();
  /** 站内相对地址 → 绝对地址；本来就是绝对 URL（http / mailto / file / data）的原样返回 */
  const at = (p) => { try { return new URL(String(p ?? ''), SITE_ROOT).href; } catch { return String(p ?? ''); } };
  const fmt = (d) => String(d || '').slice(0, 10);
  const fmtCn = (d) => { if (window.SiteLanguage.get() === 'en') return fmt(d); const m = fmt(d).match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? ui`${m[1]}年${Number(m[2])}月${Number(m[3])}日` : fmt(d); };
  const host = (u) => { try { return new URL(u).host.replace(/^www\./, ''); } catch { return ''; } };
  const testBadge = (it) => (it && it.test ? tr('<span class="badge" title="测试样例：检查完可以删掉对应文件">测试样例</span>') : '');
  /** 站长标识：与「测试样例」同一种胶囊，蓝一点 */
  const ownerBadge = (it) => (it && it.owner ? tr('<span class="badge owner" title="站长发布">站长</span>') : '');
  /** 搜索 / 摘要用的可读纯文本：剥掉 HTML 标签与 Markdown、LaTeX 记号（保留行内 # 以便检索 #019、#AI 等） */
  const plain = (s) => String(s ?? '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/\\(begin|end)\{[^}]*\}/g, ' ')
    .replace(/\\[a-zA-Z]+\*?/g, ' ')
    .replace(/(?:^|\n)\s*#{1,6}(?=\s|$)/g, ' ')
    .replace(/[*`_>~|{}[\]$\\]/g, ' ')
    .replace(/&[a-z]+;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  /** 断言通常没有标题：用正文开头当标题（有 title 就用 title），截断时不留半个英文单词 */
  const assertionLabel = (a, n = 30) => {
    const full = plain(a.title || a.body || (a.tags || []).join(' '));
    if (full.length <= n) return full;
    let cut = full.slice(0, n);
    if (/[A-Za-z0-9]$/.test(cut) && /[A-Za-z0-9]/.test(full[n] || '')) cut = cut.replace(/[A-Za-z0-9]+$/, '').trimEnd();
    return ui`${cut}…`;
  };

  const sections = [
    ['home', '主页', 'Home'], ['academic', '学术', 'Academic'], ['articles', '文章', 'Articles'],
    ['assertions', '断言', 'Assertions'], ['notes', '笔记', 'Notes'], ['photography', '摄影', 'Photography'],
    ['music', '音乐', 'Music'], ['friends', '友链', 'Friends'], ['about', '关于', 'About'],
  ];
  /** 作品不再由本站承载：侧栏「作品」直接外链到导航页（磁贴 + 作品区都在那边） */
  const WORKS_URL = 'https://navi.x1shang.top/';
  const NAV = [
    ['home', '主页'], ['academic', '学术'], ['articles', '文章'], ['assertions', '断言'], ['notes', '笔记'],
    ['__works', '作品'], ['photography', '摄影'], ['music', '音乐'], ['friends', '友链'], ['about', '关于'],
  ];
  const descriptions = {
    academic: '论文、研究，与尚未解答的问题。', articles: '给值得展开的想法，留一整页的空间。',
    assertions: '断言可能失效，可能出错',
    notes: '任何人可以投稿，任何人可以指正。',
    photography: '快门落下时，留住片刻的光。', music: '让旋律继续，让思绪慢下来。',
    friends: '互联网很大，很高兴与你相遇。', about: '这座小站的记录与刻度。',
  };

  /* ------------------------------------------------------------------ 内容模型 */
  function normalize(kind, auto, manual) {
    const map = new Map();
    for (const it of auto || []) if (it && it.id) map.set(String(it.id), { ...it, _kind: kind });
    for (const it of manual || []) if (it && it.id) map.set(String(it.id), { ...it, _kind: kind });
    return [...map.values()].map((it) => ({ ...it, tags: it.tags || [], heat: Number(it.heat ?? it.likes) || 0 }));
  }
  /* ------------------------------------------------------------------ 音乐统一数据模型 */
  const neteaseOuter = (id) => ui`https://music.163.com/song/media/outer/url?id=${encodeURIComponent(String(id).trim())}.mp3`;
  const trackSrc = (t) => (t && (t.src || (t.netease && t.playable !== false ? neteaseOuter(t.netease) : ''))) || '';
  const parseDurationSec = (text, fallbackSec = 0) => {
    const m = String(text || '').trim().match(/^(\d+):(\d{1,2})(?::(\d{1,2}))?$/);
    if (m) return m[3] != null ? Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]) : Number(m[1]) * 60 + Number(m[2]);
    const n = Number(fallbackSec);
    return Number.isFinite(n) && n > 0 ? Math.round(n) : 0;
  };
  const formatDuration = (sec) => {
    const total = Math.max(0, Math.round(Number(sec) || 0));
    const h = Math.floor(total / 3600);
    const m = Math.floor((total % 3600) / 60);
    const s = total % 60;
    return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}` : `${m}:${String(s).padStart(2, '0')}`;
  };
  const cleanArtist = (a) => {
    const s = String(a ?? '').trim();
    return s === '未填写' ? '' : s;
  };
  const isAudioPlayable = (item) => Boolean(item && item.excluded !== true && item.playable !== false && trackSrc(item));

  function normalizeMusicWork(raw) {
    if (!raw || !raw.id || raw.excluded === true || raw.playable === false) return null;
    const tags = Array.isArray(raw.tags) ? raw.tags.map((x) => String(x).trim()).filter(Boolean) : [];
    const baseArtist = cleanArtist(raw.artist);
    if (Array.isArray(raw.movements) && raw.movements.length > 0) {
      const mvs = [...raw.movements]
        .sort((a, b) => Number(a.movement || 0) - Number(b.movement || 0))
        .filter(isAudioPlayable)
        .map((mv, idx) => {
          const sec = parseDurationSec(mv.duration, mv.durationSec);
          return {
            movement: Number(mv.movement || idx + 1),
            id: String(mv.id),
            title: String(mv.title || mv.id).trim(),
            artist: cleanArtist(mv.artist) || baseArtist,
            album: String(mv.album || ''),
            durationSec: sec,
            duration: sec > 0 ? formatDuration(sec) : String(mv.duration || ''),
            cover: String(mv.cover || ''),
            lyrics: String(mv.lyrics || ''),
            src: trackSrc(mv),
            sourceType: mv.sourceType || (mv.netease ? 'netease' : 'local'),
            netease: String(mv.netease || ''),
            thoughts: String(mv.thoughts || ''),
          };
        });
      if (!mvs.length) return null;
      const totalSec = mvs.reduce((sum, mv) => sum + mv.durationSec, 0);
      return {
        id: String(raw.id),
        title: String(raw.title || raw.id).trim(),
        artist: baseArtist || mvs[0].artist || '',
        album: mvs[0].album || '',
        durationSec: totalSec,
        duration: totalSec > 0 ? formatDuration(totalSec) : String(raw.duration || ''),
        heart: Boolean(raw.heart),
        tags,
        cover: String(raw.cover || mvs[0].cover || ''),
        thoughts: String(raw.thoughts || ''),
        date: fmt(raw.date),
        test: raw.test === true,
        movements: mvs,
      };
    }
    if (!isAudioPlayable(raw)) return null;
    const sec = parseDurationSec(raw.duration, raw.durationSec);
    return {
      id: String(raw.id),
      title: String(raw.title || raw.id).trim(),
      artist: baseArtist,
      album: String(raw.album || ''),
      durationSec: sec,
      duration: sec > 0 ? formatDuration(sec) : String(raw.duration || ''),
      heart: Boolean(raw.heart),
      tags,
      cover: String(raw.cover || ''),
      lyrics: String(raw.lyrics || ''),
      src: trackSrc(raw),
      sourceType: raw.sourceType || (raw.netease ? 'netease' : 'local'),
      netease: String(raw.netease || ''),
      thoughts: String(raw.thoughts || ''),
      date: fmt(raw.date),
      test: raw.test === true,
      movements: null,
    };
  }

  function buildMusicCatalog() {
    const srcMusic = (window.AUTO && window.AUTO.music) || {};
    const tags = Array.isArray(srcMusic.tags)
      ? srcMusic.tags.map((t) => ({
        name: String(t.name || '').trim(),
        parent: t.parent == null || t.parent === '' ? null : String(t.parent).trim(),
        visible: Boolean(t.visible),
      })).filter((t) => t.name)
      : [];
    const rawWorks = Array.isArray(srcMusic.works) ? srcMusic.works : (A.tracks || []);
    const map = new Map();
    for (const w of rawWorks) {
      const norm = normalizeMusicWork(w);
      if (norm) map.set(norm.id, norm);
    }
    for (const w of (S.tracks || [])) {
      const norm = normalizeMusicWork(w);
      if (norm) map.set(norm.id, norm);
    }
    const works = [...map.values()];
    const rawCalendar = Array.isArray(srcMusic.calendar) ? srcMusic.calendar : [];
    const calendar = rawCalendar
      .map((entry, idx) => {
        const id = String(entry.id || '').trim();
        const work = map.get(id) || null;
        const playable = Boolean(work && entry.playable !== false);
        return {
          month: String(entry.month || '').trim(),
          id,
          label: String(entry.label || '').trim(),
          playable,
          work: playable ? work : null,
          title: work ? work.title : String(entry.title || entry.label || id).trim(),
          artist: work ? work.artist : cleanArtist(entry.artist),
          duration: work ? work.duration : String(entry.duration || ''),
          heart: work ? work.heart : Boolean(entry.heart),
          thoughts: work ? work.thoughts : String(entry.thoughts || ''),
          _idx: idx,
        };
      })
      .filter((entry) => entry.month && entry.id && (entry.playable || entry.title))
      .sort((a, b) => b.month.localeCompare(a.month) || a._idx - b._idx)
      .map(({ _idx, ...rest }) => rest);
    return { tags, calendar, works, byId: map };
  }

  const M = buildMusicCatalog();
  const musicTagByName = new Map(M.tags.map((t) => [t.name, t]));
  const musicChildrenMap = new Map();
  for (const t of M.tags) {
    const key = t.parent || null;
    if (!musicChildrenMap.has(key)) musicChildrenMap.set(key, []);
    musicChildrenMap.get(key).push(t);
  }
  function getTagDescendants(tagName) {
    const set = new Set();
    const stack = [tagName];
    while (stack.length) {
      const cur = stack.pop();
      if (!cur || set.has(cur)) continue;
      set.add(cur);
      for (const child of musicChildrenMap.get(cur) || []) stack.push(child.name);
    }
    return set;
  }
  function getTagAncestors(tagName) {
    const out = [];
    const seen = new Set([tagName]);
    let cur = musicTagByName.get(tagName)?.parent || null;
    while (cur && !seen.has(cur)) {
      seen.add(cur);
      out.push(cur);
      cur = musicTagByName.get(cur)?.parent || null;
    }
    return out;
  }
  function worksForTag(tagName, pool = M.works) {
    if (!tagName) return pool;
    const desc = getTagDescendants(tagName);
    return pool.filter((w) => (w.tags || []).some((t) => desc.has(t)));
  }
  function buildVisibleTagGroups(pool = M.works) {
    const groups = [];
    function walk(parentName, currentGroup, depth) {
      const kids = (musicChildrenMap.get(parentName) || []).filter((t) => t.name !== '音乐万年历');
      for (const t of kids) {
        const count = worksForTag(t.name, pool).length;
        if (count === 0) continue;
        if (t.visible) {
          if (!currentGroup) {
            const group = { name: t.name, count, children: [] };
            groups.push(group);
            walk(t.name, group, 1);
          } else {
            currentGroup.children.push({ name: t.name, count, depth });
            walk(t.name, currentGroup, depth + 1);
          }
        } else {
          // 父标签隐藏时，将其可见后代提升到最近的可见祖先下（若无可见祖先则成为顶级分类）
          walk(t.name, currentGroup, currentGroup ? depth : 0);
        }
      }
    }
    walk(null, null, 0);
    return groups;
  }
  const almanacTagVisible = () => {
    const t = musicTagByName.get('音乐万年历');
    return (!t || t.visible) && M.calendar.length > 0;
  };
  const heartWorks = () => M.works.filter((w) => w.heart);

  const C = {
    articles: normalize('article', A.articles, S.articles),
    assertions: normalize('assertion', A.assertions, S.assertions),
    papers: normalize('paper', A.papers, S.papers),
    notes: normalize('note', A.notes, S.notes),
    photos: normalize('photo', A.photos, S.photos),
    tracks: M.works,
    friends: normalize('friend', A.friends, S.friends),
    about: A.about || S.about || '',
    generated: A.generated || '',
    count: (A.stats && Object.values(A.stats).reduce((a, b) => a + b, 0)) || 0,
  };
  const newestDate = () => [C.articles, C.assertions, C.papers, C.photos, C.tracks].flat()
    .map((x) => fmt(x.date)).filter(Boolean).sort().pop() || fmt(A.recent) || fmt(new Date());

  const INDEX_LIMIT = 100;
  const MOBILE_INDEX_LIMIT = 10;
  const byDate = (a, b) => String(b.date || '').localeCompare(String(a.date || ''))
    || String(a.title || a.name || '').localeCompare(String(b.title || b.name || ''), 'zh');
  const byHeatThenTime = (a, b) => Number(!!a.test) - Number(!!b.test)
    || b.heat - a.heat || byDate(a, b);

  function rankWriting(items) {
    const posts = items.filter(it => !it.test).sort(byDate);
    const samples = items.filter(it => it.test).sort(byDate);
    const extraVisits = it => Math.max(0, (Number(it.visits ?? it.heat) || 0) - 2);
    if (posts.length < 2 || !posts.some(extraVisits)) return posts.concat(samples);

    // 最新一篇先展示。以栏目最新日期为基准，停更时名次不会随日历漂移。
    const latest = Date.parse(posts[0].date);
    const ranked = [posts[0]];
    const pool = posts.slice(1).map(it => {
      const days = (latest - Date.parse(it.date)) / 86400000;
      const freshness = Number.isFinite(days) ? 90 / (90 + Math.max(0, days)) : 0;
      const v = extraVisits(it);
      return { it, score: freshness + 0.8 * v / (v + 6) };
    }).sort((a, b) => b.score - a.score);

    // 前十条里，主标签与前两条重复时，本轮只计原分的 2/3。
    while (pool.length && ranked.length < MOBILE_INDEX_LIMIT) {
      const recent = ranked.slice(-2).map(it => it.tags[0]).filter(Boolean);
      const best = pool.findIndex(row => !recent.includes(row.it.tags[0]));
      // 已按原分排好，只需比较队首和首个未降权的候选。
      const pick = best > 0 && pool[best].score > pool[0].score * 2 / 3 ? best : 0;
      ranked.push(pool.splice(pick, 1)[0].it);
    }
    return ranked.concat(pool.map(row => row.it), samples);
  }

  const assertionsById = new Map(C.assertions.map(a => [String(a.id), a]));

  // 首页、栏目和命令行共用同一顺序，动态仍从原始内容按日期取最新三条。
  const lists = {
    articles: rankWriting(C.articles),
    assertions: [...C.assertions].sort((a, b) => Number(!!a.test) - Number(!!b.test) || b.number - a.number || byDate(a, b)),
    papers: rankWriting(C.papers),
    notes: [...C.notes].sort(byHeatThenTime),
    photos: [...C.photos].sort(byHeatThenTime),
    friends: [...C.friends].sort(byHeatThenTime),
    tracks: M.works,
  };

  /* ------------------------------------------------------------------ 检索索引 */
  const SEARCH_LIMIT = 60;
  let searchIndex = [];
  function buildSearchIndex() {
    const push = (kind, label, item, route, extra = '') => {
      if (!item) return;
      const tags = (item.tags || []).map((t) => `#${t}`).join(' ');
      searchIndex.push({
        kind, label, route,
        title: item.title || item.name || '',
        titleColor: item.titleColor,
        date: fmt(item.date),
        text: plain([item.summary, item.abstract, item.description, item.body, item.caption, item.location, tags, item.authors, item.venue, extra].filter(Boolean).join(' \n ')),
      });
    };
    searchIndex = [];
    for (const [id, label] of sections) searchIndex.push({ kind: 'page', label: tr('页面'), route: ui`#${id}`, title: tr(label), date: '', text: tr(descriptions[id] || '') });
    searchIndex.push(
      { kind: 'page', subpage: true, label: tr('音乐'), route: '#music/heart', title: tr('红心歌单'), date: '', text: tr('音乐 红心歌单') },
      { kind: 'page', subpage: true, label: tr('音乐'), route: '#music/playlists', title: tr('分歌单'), date: '', text: tr('音乐 分歌单 全部曲目') },
    );
    if (almanacTagVisible()) {
      searchIndex.push({ kind: 'page', subpage: true, label: tr('音乐'), route: '#music/almanac', title: tr('音乐万年历'), date: '', text: [tr('音乐 音乐万年历'), ...ALMANAC_INTRO.map(tr)].join(' ') });
    }
    for (const a of lists.articles) push('article', tr('文章'), a, ui`#articles/${encodeURIComponent(a.id)}`);
    for (const a of lists.assertions) {
      const num = a.number ? String(a.number).padStart(3, '0') : '';
      const next = a.supersededBy ? assertionsById.get(a.supersededBy) : null;
      const nextNum = next && next.number ? String(next.number).padStart(3, '0') : '';
      const extra = [
        num && `#${num}`,
        a.status || 'PASS',
        nextNum && `Superseded by #${nextNum}`,
        a.id,
      ].filter(Boolean).join(' ');
      push('assertion', tr('断言'), { ...a, title: assertionLabel(a, 42) }, ui`#assertions/${encodeURIComponent(a.id)}`, extra);
    }
    for (const p of lists.papers) push('paper', tr('学术'), p, ui`#academic/${encodeURIComponent(p.id)}`);
    for (const n of lists.notes) push('note', tr('笔记'), n, ui`#notes/${encodeURIComponent(n.id)}`, n.nickname || '');
    for (const p of lists.photos) push('photo', tr('摄影'), p, ui`#photography/${encodeURIComponent(p.id)}`);
    const calLabelById = new Map();
    for (const c of M.calendar) {
      if (c.playable && (c.label || c.month)) calLabelById.set(c.id, [calLabelById.get(c.id), c.label, c.month].filter(Boolean).join(' '));
    }
    for (const t of M.works) {
      const tagSet = new Set(t.tags || []);
      for (const tg of t.tags || []) for (const anc of getTagAncestors(tg)) tagSet.add(anc);
      const mvText = (t.movements || []).map((mv) => [mv.title, mv.thoughts].filter(Boolean).join(' ')).join(' ');
      const extra = [t.artist, t.album, [...tagSet].join(' '), calLabelById.get(t.id), mvText, t.thoughts].filter(Boolean).join(' ');
      push('track', tr('音乐'), t, ui`#music/${encodeURIComponent(t.id)}`, extra);
    }
    for (const f of lists.friends) push('friend', tr('友链'), f, f.url || '#friends', f.url || '');
    searchIndex.push({ kind: 'page', label: tr('作品'), route: WORKS_URL, title: tr('作品导航'), date: '', text: tr('作品 导航 磁贴') });
  }

  const KIND_FILTER = {
    article: 'article', articles: 'article', 文章: 'article',
    assertion: 'assertion', assertions: 'assertion', thought: 'assertion', thoughts: 'assertion', 断言: 'assertion',
    paper: 'paper', papers: 'paper', academic: 'paper', 学术: 'paper', 论文: 'paper',
    note: 'note', notes: 'note', 笔记: 'note',
    photo: 'photo', photos: 'photo', photography: 'photo', 摄影: 'photo', 照片: 'photo',
    track: 'track', tracks: 'track', music: 'track', 音乐: 'track',
    friend: 'friend', friends: 'friend', 友链: 'friend',
    page: 'page', pages: 'page', 页面: 'page',
  };
  function search(raw) {
    let q = String(raw || '').trim(), filter = '';
    const m = q.match(/^(?:([a-z]+)|(文章|断言|学术|论文|笔记|摄影|照片|音乐|友链|页面))[:：]\s*(.*)$/i);
    if (m) {
      const key = KIND_FILTER[(m[1] || m[2]).toLowerCase()];
      if (key) { filter = key; q = m[3].trim(); }
    }
    if (!q) { const emptyHits = []; emptyHits.total = 0; return emptyHits; }
    const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
    const hits = [];
    for (const entry of searchIndex) {
      if (filter && entry.kind !== filter) continue;
      const title = entry.title.toLowerCase(), text = entry.text.toLowerCase();
      let score = 0, firstAt = -1;
      for (const t of terms) {
        const inTitle = title.includes(t), inText = text.includes(t);
        if (!inTitle && !inText) { score = -1; break; }
        score += (inTitle ? 6 : 0) + (inText ? 1 : 0) + (inText ? Math.min(text.split(t).length - 1, 4) : 0);
        if (firstAt < 0 && inText) firstAt = text.indexOf(t);
      }
      if (score < 0) continue;
      let snip = '';
      if (firstAt >= 0) {
        const from = Math.max(0, firstAt - 38);
        snip = (from > 0 ? '…' : '') + entry.text.slice(from, firstAt + 62).replace(/\s+/g, ' ') + '…';
      } else snip = entry.text.replace(/\s+/g, ' ').slice(0, 76);
      hits.push({ ...entry, score, snip });
    }
    const sorted = hits.sort((a, b) => b.score - a.score || String(b.date).localeCompare(String(a.date)));
    const out = sorted.slice(0, SEARCH_LIMIT);
    out.total = sorted.length;
    return out;
  }

  function markTerms(text, q) {
    let out = esc(text);
    for (const t of String(q).trim().split(/\s+/).filter((x) => x.length > 1)) {
      try { out = out.replace(new RegExp(t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), (s) => ui`<mark>${s}</mark>`); } catch { /* 忽略 */ }
    }
    return out;
  }

  /* ------------------------------------------------------------------ 搜索与导航命令 */
  const ENTRY_ALIASES = { '/': 'sections', home: 'home', index: 'home', 主页: 'home', a: 'articles', 文章: 'articles', papers: 'academic', 学术: 'academic', t: 'assertions', thoughts: 'assertions', 断言: 'assertions', n: 'notes', 笔记: 'notes', p: 'photography', photos: 'photography', 摄影: 'photography', m: 'music', 音乐: 'music', f: 'friends', 友链: 'friends', 关于: 'about', w: 'works', 作品: 'works' };
  function commandEntries(scope) {
    scope = ENTRY_ALIASES[scope.toLowerCase()] || scope.toLowerCase();
    if (scope === 'all') return [...searchIndex];
    if (scope === 'sections') return searchIndex.filter(x => x.kind === 'page' && !x.subpage);
    const kinds = { articles: 'article', academic: 'paper', assertions: 'assertion', notes: 'note', photography: 'photo', music: 'track', friends: 'friend' };
    const rows = kinds[scope]
      ? searchIndex.filter(x => x.kind === kinds[scope])
      : searchIndex.filter(x => x.kind === 'page' && !x.subpage && (scope === 'home' || x.route === ui`#${scope}`));
    // 当页渲染出的正文链接、播放器及照片操作也能按编号访问（跳过已在音乐列表中列出的曲目按钮）。
    if (scope === currentPage) {
      for (const el of $$('#main a[href], #main button, #player:not([hidden]) button')) {
        const route = el.getAttribute('href');
        const title = el.textContent.trim() || el.getAttribute('aria-label') || el.querySelector('img')?.alt || tr('打开照片');
        if (route && rows.some(x => x.route === route)) continue;
        if (el.matches('[data-play-work]') && rows.some(x => x.route === ui`#music/${encodeURIComponent(el.dataset.playWork)}`)) continue;
        if (el.matches('button') && (el.hidden || el.disabled)) continue;
        rows.push({ kind: 'action', label: el.matches('button') ? tr('操作') : tr('链接'), title, route: route || '', action: () => el.click() });
      }
    }
    return rows;
  }
  const hasMusicRoute = (route) => {
    if (!route.startsWith('#music/')) return false;
    const sub = route.slice(7);
    if (sub === 'heart' || sub === 'playlists') return true;
    if (sub === 'almanac') return almanacTagVisible();
    if (sub.startsWith('tag/')) {
      let tg = ''; try { tg = decodeURIComponent(sub.slice(4)); } catch { tg = sub.slice(4); }
      return musicTagByName.has(tg) && worksForTag(tg, M.works).length > 0;
    }
    return false;
  };
  const tips = window.createSiteTips(C.photos);
  const siteDays = () => Math.max(1, Math.floor((Date.now() - new Date(`${S.since}T00:00:00+08:00`)) / 86400000) + 1);
  const dock = window.createSiteDock({
    tips, siteDays,
    search, esc, markTerms, entries: commandEntries, hasRoute: hasMusicRoute,
    path: () => {
      const raw = (location.hash.startsWith('#search/') ? dock.baseHash.slice(1) : location.hash.slice(1)) || routeFromPath() || 'home';
      return raw === 'content' ? 'home' : raw;
    },
    navigate: route => {
      if (/^https?:/i.test(route)) { window.open(route, '_blank', 'noopener,noreferrer'); return; }
      if (!route.startsWith('#')) return;
      if (route === location.hash) render(); else location.hash = route;
    },
  });

  /* ------------------------------------------------------------------ 视图 */
  const head = (id, title) => ui`<div class="eyebrow"><span>PERSONAL INDEX / ${(sections.find((x) => x[0] === id) || [, , 'READING'])[2].toUpperCase()}</span><span>x1shang / ${new Date().getFullYear()}</span></div><h1 class="page-title">${esc(tr(title))}</h1><p class="lead">${tr(descriptions[id] || '')}</p>`;
  const empty = (title, text = tr('新的内容会慢慢出现在这里。')) => ui`<div class="empty"><b>${title}</b>${text}</div>`;
  const runLink = (href, label, extra = '') => ui`<a href="${safe(href)}"${extra}>${esc(label)}</a>`;
  const titleAttr = a => a.titleColor === 'red' ? ' class="assertion-red"' : '';
  const joinRun = (rows, fallback) => rows.length ? rows.join('<span class="dot">·</span>') : ui`<span class="meta">${fallback}</span>`;

  /* 分享：国内社媒（微信/QQ/小红书/微博正文）基本不读 OG 卡片，所以不走"分享到 X"那套，
     只做一件事——点一下把「标题 + 链接」复制到剪贴板，用户自己粘。文章与论文的详情页末尾各一个。
     站内 SPA 与预渲染的真实路径页共用这段逻辑（预渲染页也会被 app.js 接管）。 */
  function shareBar(kind, id) {
    const pool = kind === 'academic' ? C.papers : kind === 'notes' ? C.notes : C.articles;
    const it = pool.find((x) => String(x.id) === id);
    if (!it) return '';
    const dir = kind === 'academic' ? 'academic' : kind === 'notes' ? 'notes' : 'articles';
    const base = ((A.site && A.site.url) || location.origin).replace(/\/$/, '');
    const url = ui`${base}/${dir}/${encodeURIComponent(id)}/`;
    return ui`<div class="share" data-share data-title="${esc(it.title || id)}" data-url="${esc(url)}">
      <button type="button" class="share-btn" data-share-btn>复制标题与链接</button>
      <span class="share-note">有意思的想法值得分享</span>
    </div>`;
  }

  /** 复制到剪贴板：先走异步 API（https / localhost 才有），失败退回 textarea + execCommand（http、file:// 也能用） */
  async function copyText(text) {
    try {
      if (navigator.clipboard && window.isSecureContext) { await navigator.clipboard.writeText(text); return true; }
    } catch { /* 落到下面的兜底 */ }
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;top:-1000px;left:0;opacity:0';
      document.body.appendChild(ta);
      ta.select();
      ta.setSelectionRange(0, text.length);
      const ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch { return false; }
  }

  async function onShareClick(box) {
    const btn = box.querySelector('[data-share-btn]');
    const text = ui`${box.dataset.title}\n${box.dataset.url}`;
    const ok = await copyText(text);
    if (!btn) return;
    btn.textContent = ok ? tr('已复制 ✓') : tr('复制失败，请手动选择');
    btn.classList.toggle('is-done', ok);
    clearTimeout(btn._shareTimer);
    btn._shareTimer = setTimeout(() => { btn.textContent = tr('复制标题与链接'); btn.classList.remove('is-done'); }, 1800);
  }

  /* 首页：仿 okmij.org Index —— 自适应均衡分栏链接 */
  /** 手机态每个板块只列 10 条，桌面仍是最多 100 条；以本次渲染时的视口宽度为准。 */
  const indexLimit = () => (matchMedia('(max-width:760px)').matches ? MOBILE_INDEX_LIMIT : INDEX_LIMIT);
  function home() {
    const limit = indexLimit();
    const { articles, papers, assertions, notes, photos, tracks, friends } = lists;
    const cat = (title, rows, opts = {}) => ui`<section class="idx-cat${opts.short ? ' short' : ''}"><h3>${esc(title)}</h3><p class="idx-run">${rows}</p>${opts.note ? ui`<p class="idx-sub">${opts.note}</p>` : ''}${opts.more ? ui`<p class="idx-more">${opts.more}</p>` : ''}</section>`;

    const shortcuts = [
      ['#articles', tr('文章')], ['#assertions', tr('断言')], ['#notes', tr('笔记')], ['#academic', tr('学术')],
      ['#photography', tr('摄影')], ['#music', tr('音乐')], ['#friends', tr('友链')], ['#about', tr('关于')],
    ].map(([h, l]) => runLink(h, l));
    shortcuts.splice(4, 0, ui`<a href="${WORKS_URL}" target="_blank" rel="noopener noreferrer">作品</a>`);
    shortcuts.push(ui`<a href="${safe(at('feed.xml'))}" type="application/rss+xml">RSS</a>`, ui`<a href="${safe(at('atom.xml'))}" type="application/atom+xml">Atom</a>`,
      ui`<a href="https://github.com/${encodeURIComponent(S.github)}" target="_blank" rel="noopener noreferrer">GitHub</a>`);

    /* 动态：全站最新的三条「非测试样例」更新（文章 / 断言 / 学术 / 摄影 / 音乐） */
    const UPD_KIND = { article: tr('文章'), assertion: tr('断言'), paper: tr('学术'), photo: tr('摄影'), track: tr('音乐') };
    const updates = [
      ...C.articles.map((x) => ['article', x, ui`#articles/${encodeURIComponent(x.id)}`]),
      ...C.assertions.map((x) => ['assertion', x, ui`#assertions/${encodeURIComponent(x.id)}`]),
      ...C.papers.map((x) => ['paper', x, ui`#academic/${encodeURIComponent(x.id)}`]),
      ...C.photos.map((x) => ['photo', x, ui`#photography/${encodeURIComponent(x.id)}`]),
      ...C.tracks.map((x) => ['track', x, ui`#music/${encodeURIComponent(x.id)}`]),
    ]
      .filter(([, it]) => !it.test && fmt(it.date))
      .sort((a, b) => fmt(b[1].date).localeCompare(fmt(a[1].date)))
      .slice(0, 3);
    const updateRow = ([kind, it, href]) =>
      ui`${runLink(href, it.title || it.location || assertionLabel(it, 24) || tr('未命名'), titleAttr(it))}<span class="meta">${UPD_KIND[kind]} · ${esc(fmt(it.date))}</span>`;

    const categories = [
      cat(tr('快捷入口'), joinRun(shortcuts, '—'), { short: true }),
      cat(tr('动态'), updates.length
        ? joinRun(updates.map(updateRow), '—')
        : tr('<span class="meta">还没有更新：新发布的内容会自动出现在这里。</span>'),
        { short: true, note: updates.length ? tr('最近三条 · 不含测试样例') : '' }),
      cat(tr('学术'), joinRun(papers.slice(0, limit).map((p) => runLink(ui`#academic/${encodeURIComponent(p.id)}`, p.title)), tr('论文列表还是空的：把 .md/.tex 丢进 content/papers/ 就行')),
        { note: papers.length ? ui`${papers.length} 篇` : '' }),
      cat(tr('摄影'), joinRun(photos.slice(0, limit).map((p) => runLink(ui`#photography/${encodeURIComponent(p.id)}`, p.title || p.location || tr('照片'))), tr('还没有照片：丢进 inbox/photos/')),
        { note: photos.length ? ui`${photos.length} 张 / 自动压缩为 WebP` : '' }),
      cat(tr('音乐'), joinRun(tracks.slice(0, limit).map((t) => runLink(ui`#music/${encodeURIComponent(t.id)}`, t.title)), tr('还没有音乐：把音频放进 assets/music/'))),

      cat(tr('文章'), joinRun(articles.slice(0, limit).map((a) => runLink(ui`#articles/${encodeURIComponent(a.id)}`, a.title)), tr('还没有文章：把 .md 丢进 content/articles/')),
        { note: articles.length ? ui`${articles.length} 篇` : '', more: articles.length ? tr('<a href="#articles">全部文章 →</a>') : '' }),
      cat(tr('断言'), joinRun(assertions.slice(0, limit).map((a) => runLink(ui`#assertions/${encodeURIComponent(a.id)}`, assertionLabel(a, 26), titleAttr(a))), tr('还没有断言：把短句丢进 content/assertions/')),
        { note: assertions.length ? ui`${assertions.length} 则` : '', more: assertions.length ? tr('<a href="#assertions">全部断言 →</a>') : '' }),
      cat(tr('笔记'), joinRun(notes.slice(0, limit).map((n) => runLink(ui`#notes/${encodeURIComponent(n.id)}`, n.title)), tr('笔记库还空着：去 submit.x1shang.top 投第一篇')),
        { note: notes.length ? ui`${notes.length} 篇 · 公开投稿` : '', more: notes.length ? tr('<a href="#notes">全部笔记 →</a>') : '' }),
      cat(tr('友链'), joinRun(friends.slice(0, limit).map((f) => ui`<a href="${safe(f.url)}" target="_blank" rel="noopener noreferrer">${esc(f.name)}</a>`), tr('还没有友链：写进 content/friends/')),
        { more: tr('<a href="#friends">友链 →</a>') }),

      cat(tr('作品'), ui`<a href="${WORKS_URL}" target="_blank" rel="noopener noreferrer">导航页</a>`,
        { note: tr('作品与磁贴入口都在站外的导航页') }),
      cat(tr('索引与元信息'), joinRun([runLink('#about', tr('关于本站')), ui`<a href="#search/%E7%89%A9%E7%90%86">检索「物理」</a>`], '—'),
        { short: true, note: tr('按 / 进入命令模式，输入 help 查看帮助') }),
      cat(tr('关于'), ui`<span class="meta">${esc(tr(S.intro || ''))}</span>`, { short: true }),
    ];

    return ui`<div class="idx-head">
        <h1 class="idx-title">Index</h1>
        <p class="idx-note">除非另有说明，本站的文字、照片与代码均由作者维护。文章和学术以最新一篇开头，再按日期、访问量和主题交错排列；断言按编号倒序排列。</p>
        <p class="idx-recent"><b>最近更新：</b> ${esc(fmtCn(newestDate()))}<span class="sep">|</span><a href="${safe(at('feed.xml'))}">RSS</a><span class="sep">|</span><a href="${safe(at('atom.xml'))}">Atom</a></p>
      </div>
      <div class="idx-columns">${categories.join('')}</div>
      <p class="idx-foot">共 ${C.articles.length} 篇文章 · ${C.assertions.length} 则断言 · ${C.papers.length} 篇论文 · ${C.notes.length} 篇笔记 · ${C.photos.length} 张照片 · ${C.tracks.length} 首音乐 · ${C.friends.length} 个友链${C.generated ? ui` · 内容包生成于 ${esc(fmt(C.generated))}` : ''}</p>`;
  }

  /* 板块列表：密集索引行 */
  function idxList(items, rowFn, opts = {}) {
    if (!items.length) return empty(opts.emptyTitle || tr('这里还空着'), opts.emptyText);
    return ui`<ol class="idx-list">${items.map((it, i) => ui`<li class="idx-item${it.test ? ' is-test' : ''}">
      <span class="rank">${String(i + 1).padStart(2, '0')}</span><span class="tt">${rowFn(it, i)}</span>
      ${opts.sub ? ui`<span class="sub">${opts.sub(it)}</span>` : ''}
      <span class="date">${esc(fmt(it.date))}</span>
    </li>`).join('')}</ol>`;
  }

  function academicList() {
    const papers = lists.papers;
    /* 学术页的机构邮箱（todo.md §2.2）：投稿 / 竞赛 / 暑研表格常点名要机构邮箱，
       而 ciallo@ 回信进 @sjtu.edu.cn 会被 SJTU 的 rspamd 灰名单拦进垃圾箱（§2.3），所以这里留 SJTU 这一封。 */
    return head('academic', tr('学术'))
      + ui`<p class="lead contact">学术联系：<a href="mailto:zhu_jiahe2008@sjtu.edu.cn">zhu_jiahe2008@sjtu.edu.cn</a></p>`
      + idxList(papers, (p) => ui`<a href="#academic/${encodeURIComponent(p.id)}">${esc(p.title)}</a>${testBadge(p)}`,
      { sub: (p) => [p.authors, p.venue].filter(Boolean).map(esc).join(' · '), emptyTitle: tr('研究记录，待续'), emptyText: tr('把 .md / .tex 丢进 content/papers/ 就会出现在这里。') });
  }

  function academicDetail(id) {
    const p = C.papers.find((x) => String(x.id) === id);
    if (!p) return empty(tr('论文未找到'), tr('<a href="#academic">返回学术列表</a>'));
    return ui`<a class="backlink" href="#academic">← 学术</a>
      <div class="reading-head"><h1>${esc(p.title)}</h1>${testBadge(p)}
      <div class="reading-meta"><span>${esc(fmt(p.date))}</span>${p.authors ? ui`<span>${esc(p.authors)}</span>` : ''}${p.venue ? ui`<span>${esc(p.venue)}</span>` : ''}${p.url ? ui`<span><a href="${safe(p.url)}" target="_blank" rel="noopener noreferrer">原文 ↗</a></span>` : ''}</div></div>
      ${p.abstract ? ui`<p class="lead">${esc(p.abstract)}</p>` : ''}
      <article class="prose" data-format="${esc(p.format || 'md')}">${p.body ? R.renderFile({ format: p.format, body: p.body }) : tr('<p class="meta">这条记录没有正文，只有上面的信息。</p>')}</article>`;
  }

  function articlesList() {
    const list = lists.articles;
    return head('articles', tr('文章')) + idxList(list, (a) => ui`<a href="#articles/${encodeURIComponent(a.id)}">${esc(a.title)}</a>${testBadge(a)}`,
      { sub: (a) => [...(a.tags || []).map((t) => '#' + t), a.summary].filter(Boolean).join(' '), emptyTitle: tr('还没有文章'), emptyText: tr('把 .md / .html / .tex / .txt 丢进 content/articles/，刷新即可。') });
  }

  function articlesDetail(id) {
    const a = C.articles.find((x) => String(x.id) === id);
    if (!a) return empty(tr('文章未找到'), tr('<a href="#articles">返回文章列表</a>'));
    return ui`<a class="backlink" href="#articles">← 所有文章</a>
      <div class="reading-head"><h1>${esc(a.title)}</h1>${testBadge(a)}
      <div class="reading-meta"><span>${esc(fmt(a.date))}</span>${(a.tags || []).map((t) => ui`<span>#${esc(t)}</span>`).join('')}<span>${esc(a.format || 'md')}</span></div></div>
      <article class="prose" data-format="${esc(a.format || 'md')}">${R.renderFile({ format: a.format, body: a.body })}</article>`;
  }

  let assertionsPassOnly = false;
  const isPassAssertion = (a) => String(a.status || 'PASS').trim().toUpperCase() === 'PASS';

  function assertionRevision(a) {
    const next = assertionsById.get(a.supersededBy);
    return next ? R.assertionRevision(next, `#assertions/${encodeURIComponent(next.id)}`) : '';
  }

  function renderAssertionsInner() {
    const shown = assertionsPassOnly ? lists.assertions.filter(isPassAssertion) : lists.assertions;
    const filterBar = ui`<div class="assertion-filter-bar"><button type="button" class="assertion-filter" data-assertion-filter aria-pressed="${assertionsPassOnly}">${assertionsPassOnly ? tr('全部显示') : tr('只显示 PASS')}</button></div>`;
    const body = shown.length
      ? shown.map((a) => ui`<article class="idx-item assertion${a.test ? ' is-test' : ''}">
          ${R.assertionMeta(a)}${testBadge(a)}
          ${a.title ? ui`<h2>${runLink(`#assertions/${encodeURIComponent(a.id)}`, a.title, titleAttr(a))}</h2>` : ''}
          <div class="prose">${R.renderFile(a)}</div>
          ${assertionRevision(a)}
        </article>`).join('')
      : empty(tr('暂无 PASS 断言'), '');
    return filterBar + body;
  }

  function assertionsList() {
    if (!lists.assertions.length) return head('assertions', tr('断言')) + empty(tr('等待下一个念头'), tr('把短句丢进 content/assertions/，一个文件一则。'));
    return head('assertions', tr('断言')) + ui`<div id="assertions-root">${renderAssertionsInner()}</div>`;
  }

  function refreshAssertionsView() {
    const root = $('#assertions-root');
    if (!root) return;
    root.innerHTML = renderAssertionsInner();
    fixRelativeUrls(root, relativePrefix());
    if (R.math) { try { R.math(root); } catch { /* 公式渲染失败不影响阅读 */ } }
  }

  function assertionDetail(id) {
    const a = assertionsById.get(id);
    if (!a) return empty(tr('断言未找到'), tr('<a href="#assertions">返回断言列表</a>'));
    return ui`<a class="backlink" href="#assertions">← 断言</a>
      <div class="reading-head"><h1${titleAttr(a)}>${esc(a.title || assertionLabel(a, 46) || tr('断言'))}</h1>${testBadge(a)}
      ${R.assertionMeta(a)}</div>
      <article class="prose" data-format="${esc(a.format || 'md')}">${R.renderFile(a)}${assertionRevision(a)}</article>`;
  }

  /* 笔记：公开投稿的条目。热度全是 0（不按访客排），于是 byHeatThenTime 退化成按日期倒序，
     测试样例仍然永远置底。正文一律走 Render.renderNote：md 关 raw HTML、tex 只做结构转换、
     其余格式原样 <pre>，永不编译、永不执行。 */
  /* 投稿按钮只出现在「笔记」页内部：跟着 #main 一起渲染，切到别的栏目就消失。
     线上指 submit 子域；本地（file:// 或 localhost）指本地 Node 服务，方便自测。 */
  const submitHref = () => (location.protocol === 'file:' || /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname))
    ? 'http://127.0.0.1:8787/'
    : 'https://submit.x1shang.top/';
  const submitFab = () => ui`<a class="fab" href="${safe(submitHref())}" target="_blank" rel="noopener noreferrer" aria-label="投稿笔记" title="投稿笔记"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></a>`;

  function notesList() {
    const list = lists.notes;
    return head('notes', tr('笔记'))
      + ui`<p class="note note-submit">投稿入口：<a href="https://submit.x1shang.top/" target="_blank" rel="noopener noreferrer">submit.x1shang.top</a>。同一昵称 + 同一标题再次投稿＝覆盖原文（不删除、可回溯）；标题写 <code>@某篇笔记</code> 就是在那篇末尾追加评论。</p>`
      + idxList(list, (n) => ui`<a href="#notes/${encodeURIComponent(n.id)}">${esc(n.title)}</a>${ownerBadge(n)}${testBadge(n)}`,
        {
          sub: (n) => [n.nickname ? tr('投稿：') + n.nickname : '', ...(n.tags || []).map((t) => '#' + t), (n.ext || n.format || '').toUpperCase()]
            .filter(Boolean).map(esc).join(' · '),
          emptyTitle: tr('笔记库还空着'),
          emptyText: tr('去 submit.x1shang.top 投第一篇；通过每日流水线进入这里。'),
        })
      + submitFab();
  }

  function noteDetail(id) {
    const n = C.notes.find((x) => String(x.id) === id);
    if (!n) return empty(tr('笔记未找到'), tr('<a href="#notes">返回笔记列表</a>'));
    const meta = [
      fmt(n.date),
      n.nickname ? tr('投稿：') + n.nickname : '',
      ...(n.tags || []).map((t) => '#' + t),
      (n.ext || n.format || '').toUpperCase(),
      n.updated ? tr('更新于 ') + fmt(n.updated) : '',
    ].filter(Boolean);
    return ui`<a class="backlink" href="#notes">← 笔记</a>
      <div class="reading-head"><h1>${esc(n.title)}</h1>${ownerBadge(n)}${testBadge(n)}
      <div class="reading-meta">${meta.map((m) => ui`<span>${esc(m)}</span>`).join('')}</div></div>
      <p class="note">公开投稿，不代表本站观点。同一昵称 + 同一标题再次投稿会覆盖原文，旧版本可在仓库历史里回溯。</p>
      ${n.source ? ui`<p class="note">原文件：<code>${esc(n.source)}</code></p>` : ''}
      <article class="prose" data-format="${esc(n.format || 'md')}">${n.body ? R.renderNote({ format: n.format, body: n.body }) : tr('<p class="meta">这条笔记没有正文。</p>')}</article>`
      + submitFab();
  }

  function worksPage() {
    return head('works', tr('作品'))
      + ui`<p class="note">作品都在站外的导航页：<a href="${WORKS_URL}" target="_blank" rel="noopener noreferrer">导航页</a>（磁贴入口 + 作品区都在那边）。</p>`;
  }

  function photographyPage(detail) {
    if (!C.photos.length) return head('photography', tr('摄影')) + empty(tr('留一个位置，给下一束光'), tr('把照片拖进 <code>inbox/photos/</code>，流水线会自动压缩成 WebP（该目录已 gitignore）。'));
    const list = lists.photos;
    return head('photography', tr('摄影')) + ui`<div class="photo-grid">${list.map((p) => ui`<figure class="photo" id="photo-${esc(p.id)}" style="margin:0">
        <button class="shot" data-photo="${esc(p.id)}" aria-label="放大：${esc(p.title || tr('照片'))}"><img loading="lazy" src="${safe(at(p.thumb || p.src))}" alt="${esc(p.title || '')}"></button>
        <figcaption class="cap"><span>${esc(p.title || '')}${testBadge(p)}</span><span class="meta">${esc(p.location || '')}</span><span class="date">${esc(fmt(p.date))}</span></figcaption>
      </figure>`).join('')}</div>
      <p class="note">照片来自 <code>inbox/photos/</code>（原始文件不入库），构建时自动旋转、压缩并转成 WebP。</p>`;
  }

  /* ------------------------------------------------------------------ 音乐页面视图 */
  const musicView = { tab: 'heart', tag: '' };
  const expandedWorks = new Set();
  const expandedThoughts = new Set();
  const THOUGHT_COLLAPSE_CHARS = 160;
  const THOUGHT_COLLAPSE_LINES = 3;
  const ALMANAC_INTRO = [
    '有些歌，听着听着，就成了某一段时光的名字。',
    '这里记录着在不同年月里，对我有着特殊意义的音乐。它们未必发行于那个年月，也未必是我当时听得最多的歌。但每当旋律再次响起，我总能想起那时的生活、遇见的人、正在做的事，以及彼时的自己。',
    '我试着用音乐为自己的时间编年。',
  ];

  function renderThoughtBlock(text, key) {
    const raw = String(text || '').trim();
    if (!raw) return '';
    const isLong = raw.length > THOUGHT_COLLAPSE_CHARS || raw.split(/\r?\n/).length > THOUGHT_COLLAPSE_LINES;
    const expanded = expandedThoughts.has(key);
    return ui`<div class="music-thought${isLong && !expanded ? ' is-collapsed' : ''}">
      <p class="music-thought-text">${esc(raw)}</p>
      ${isLong ? ui`<button type="button" class="music-thought-toggle" data-toggle-thought="${esc(key)}" aria-expanded="${expanded ? 'true' : 'false'}">${expanded ? tr('收起') : tr('展开')}</button>` : ''}
    </div>`;
  }

  function currentMusicViewWorks() {
    if (musicView.tab === 'almanac') return M.calendar.filter((c) => c.playable && c.work).map((c) => c.work);
    if (musicView.tab === 'playlists') return worksForTag(musicView.tag, M.works);
    return heartWorks();
  }

  function renderMovementsBlock(w) {
    if (!w.movements || !w.movements.length) return '';
    const open = expandedWorks.has(w.id);
    const mvRows = open ? ui`<div class="music-movements">${w.movements.map((mv, mi) => {
      const playingMv = activeWorkId === w.id && activeAudioId === mv.id;
      const cleanTitle = esc(mv.title);
      return ui`<div class="music-mv-item${playingMv ? ' is-playing' : ''}" data-mv-id="${esc(mv.id)}">
        <button type="button" class="music-mv-btn" data-play-movement="${esc(w.id)}" data-mv-index="${mi}">
          <span class="music-mv-label"><span class="music-mv-no">${window.SiteLanguage.get() === 'en' ? `Mov. ${mv.movement}` : `第 ${mv.movement} 乐章`}</span>${cleanTitle}</span>
          ${mv.duration ? ui`<span class="music-mv-dur">${esc(mv.duration)}</span>` : ''}
        </button>
        ${renderThoughtBlock(mv.thoughts, `mv:${w.id}:${mv.id}`)}
      </div>`;
    }).join('')}</div>` : '';
    const mvBtnLabel = window.SiteLanguage.get() === 'en'
      ? (open ? (w.movements.length === 1 ? 'Hide movement' : 'Hide movements') : (w.movements.length === 1 ? 'Movement' : 'Movements'))
      : (open ? '收起乐章' : '展开乐章');
    return ui`<button type="button" class="music-mv-toggle" data-toggle-movements="${esc(w.id)}" aria-expanded="${open ? 'true' : 'false'}">${mvBtnLabel} (${w.movements.length}) ${open ? '▴' : '▾'}</button>${mvRows}`;
  }

  function renderMusicTrackRow(w, index, opts = {}) {
    const isPlaying = activeWorkId === w.id;
    const displayTitle = opts.label || w.title;
    const metaParts = [];
    if (w.artist) metaParts.push(w.artist);
    if (w.movements && w.movements.length) {
      metaParts.push(window.SiteLanguage.get() === 'en'
        ? `${w.movements.length} ${w.movements.length === 1 ? 'movement' : 'movements'}`
        : ui`${w.movements.length} 个乐章`);
    }
    const sub = metaParts.join(' · ');
    const showHeart = opts.showHeart && w.heart;
    const monthBadge = opts.month ? opts.month.replace('-', '.') : '';

    if (opts.almanac) {
      return ui`<article class="music-almanac-item${opts.isLatest ? ' is-latest' : ''}${isPlaying ? ' is-playing' : ''}" id="track-${esc(w.id)}" data-work-id="${esc(w.id)}">
        <time class="music-almanac-month${opts.sameMonth ? ' is-same' : ''}" datetime="${esc(opts.month)}">${esc(monthBadge)}</time>
        <div class="music-main">
          <button type="button" class="track" data-play-work="${esc(w.id)}"><span class="track-body"><strong>${esc(displayTitle)}</strong>${sub ? ui`<small>${esc(sub)}</small>` : ''}</span></button>
          ${renderMovementsBlock(w)}
          ${renderThoughtBlock(w.thoughts, `work:${w.id}`)}
        </div>
        <div class="music-side">
          ${showHeart ? '<i class="music-heart" aria-hidden="true">♥</i>' : ''}
          ${w.duration ? ui`<span class="music-dur">${esc(w.duration)}</span>` : ''}
        </div>
      </article>`;
    }

    return ui`<div class="idx-item music-row${w.test ? ' is-test' : ''}${isPlaying ? ' is-playing' : ''}" id="track-${esc(w.id)}" data-work-id="${esc(w.id)}">
      <span class="rank">${String(index + 1).padStart(2, '0')}</span>
      <div class="music-main">
        <button type="button" class="track" data-play-work="${esc(w.id)}"><span class="track-body"><strong>${esc(displayTitle)}</strong>${sub ? ui`<small>${esc(sub)}</small>` : ''}</span></button>
        ${renderMovementsBlock(w)}
        ${renderThoughtBlock(w.thoughts, `work:${w.id}`)}
      </div>
      <div class="music-side">
        ${showHeart ? '<i class="music-heart" aria-hidden="true">♥</i>' : ''}
        ${w.duration ? ui`<span class="music-dur">${esc(w.duration)}</span>` : ''}
      </div>
    </div>`;
  }

  function renderUnavailableAlmanacRow(entry, opts = {}) {
    const displayTitle = entry.label || entry.title;
    const monthBadge = opts.month ? opts.month.replace('-', '.') : '';
    return `<article class="music-almanac-item is-unavailable${opts.isLatest ? ' is-latest' : ''}" data-almanac-id="${esc(entry.id)}" aria-disabled="true">
      <time class="music-almanac-month${opts.sameMonth ? ' is-same' : ''}" datetime="${esc(opts.month)}">${esc(monthBadge)}</time>
      <div class="music-main">
        <div class="track is-disabled" aria-disabled="true"><span class="track-body"><strong>${esc(displayTitle)}</strong>${entry.artist ? `<small>${esc(entry.artist)}</small>` : ''}</span></div>
        ${renderThoughtBlock(entry.thoughts, `cal:${entry.id}`)}
      </div>
      <div class="music-side">
        ${entry.heart ? '<i class="music-heart" aria-hidden="true">♥</i>' : ''}
        ${entry.duration ? `<span class="music-dur">${esc(entry.duration)}</span>` : ''}
      </div>
    </article>`;
  }

  function renderMusicInner() {
    if (!M.works.length) {
      return empty(tr('歌单，正在酝酿'), ui`把音频放进 <code>assets/music/</code>，并在 <code>content/music.json</code> 中登记曲目。`);
    }

    const showAlmanac = almanacTagVisible();
    if (musicView.tab === 'almanac' && !showAlmanac) musicView.tab = 'heart';

    const tagGroups = buildVisibleTagGroups(M.works);
    if (musicView.tab === 'playlists' && musicView.tag && worksForTag(musicView.tag, M.works).length === 0) {
      musicView.tag = '';
    }

    const tabsHtml = ui`<div class="music-tabs" role="tablist" aria-label="${tr('音乐')}">
      <button type="button" role="tab" class="music-tab${musicView.tab === 'heart' ? ' is-active' : ''}" data-music-tab="heart" aria-selected="${musicView.tab === 'heart'}"><i class="music-tab-heart" aria-hidden="true">♥</i>${tr('红心歌单')}</button>
      <button type="button" role="tab" class="music-tab${musicView.tab === 'playlists' ? ' is-active' : ''}" data-music-tab="playlists" aria-selected="${musicView.tab === 'playlists'}">${tr('分歌单')}</button>
      ${showAlmanac ? ui`<button type="button" role="tab" class="music-tab${musicView.tab === 'almanac' ? ' is-active' : ''}" data-music-tab="almanac" aria-selected="${musicView.tab === 'almanac'}">${tr('音乐万年历')}</button>` : ''}
    </div>`;

    let indexHtml = '';
    if (musicView.tab === 'playlists') {
      const groupsHtml = tagGroups.map((g) => {
        const childrenHtml = g.children.length
          ? ui`<div class="music-tag-children">${g.children.map((c) => ui`<button type="button" class="music-tag-btn music-tag-child${musicView.tag === c.name ? ' is-active' : ''}" data-music-tag="${esc(c.name)}" aria-pressed="${musicView.tag === c.name}">${esc(c.name)}<small>${c.count}</small></button>`).join('')}</div>`
          : '';
        return ui`<div class="music-tag-group">
          <button type="button" class="music-tag-btn music-tag-parent${musicView.tag === g.name ? ' is-active' : ''}" data-music-tag="${esc(g.name)}" aria-pressed="${musicView.tag === g.name}">${esc(g.name)}<small>${g.count}</small></button>
          ${childrenHtml}
        </div>`;
      }).join('');
      indexHtml = ui`<section class="music-index" aria-label="${tr('分歌单')}">
        <div class="music-index-all">
          <button type="button" class="music-tag-btn${!musicView.tag ? ' is-active' : ''}" data-music-tag="" aria-pressed="${!musicView.tag}">${tr('全部曲目')}<small>${M.works.length}</small></button>
        </div>
        <div class="music-index-grid">${groupsHtml}</div>
      </section>`;
    }

    let introHtml = '';
    let summaryLabel = tr('红心歌单');
    let listHtml = '';
    let count = 0;

    if (musicView.tab === 'almanac') {
      introHtml = `<div class="music-almanac-intro">${ALMANAC_INTRO.map((p) => `<p>${esc(tr(p))}</p>`).join('')}</div>`;
      summaryLabel = tr('按月份倒序');
      count = M.calendar.length;
      const latestMonth = M.calendar[0]?.month || '';
      let prevMonth = '';
      listHtml = count
        ? ui`<section class="music-almanac">${M.calendar.map((entry, idx) => {
          const sameMonth = entry.month === prevMonth;
          prevMonth = entry.month;
          const rowOpts = {
            almanac: true,
            month: entry.month,
            sameMonth,
            isLatest: idx === 0 && entry.month === latestMonth,
            label: entry.label || entry.title,
            showHeart: true,
          };
          return entry.playable && entry.work
            ? renderMusicTrackRow(entry.work, idx, rowOpts)
            : renderUnavailableAlmanacRow(entry, rowOpts);
        }).join('')}</section>`
        : empty(tr('该分类下暂无可播放曲目。'), '');
    } else {
      const works = musicView.tab === 'playlists' ? worksForTag(musicView.tag, M.works) : heartWorks();
      summaryLabel = musicView.tab === 'playlists' ? (musicView.tag || tr('全部曲目')) : tr('红心歌单');
      count = works.length;
      listHtml = count
        ? ui`<section class="music-list">${works.map((w, idx) => renderMusicTrackRow(w, idx, { showHeart: musicView.tab === 'playlists' })).join('')}</section>`
        : empty(tr('该分类下暂无可播放曲目。'), '');
    }

    const countLabel = window.SiteLanguage.get() === 'en'
      ? `${count} ${count === 1 ? 'track' : 'tracks'}`
      : ui`${count} 首`;
    return ui`${tabsHtml}${indexHtml}${introHtml}
      <div class="music-summary"><strong>${esc(summaryLabel)}</strong><span class="music-count">${countLabel}</span></div>
      ${listHtml}`;
  }

  function applyMusicRoute(detail) {
    if (!detail) {
      // 首次从其他栏目切入 #music 默认进入红心歌单
      return null;
    }
    if (detail === 'heart') { musicView.tab = 'heart'; musicView.tag = ''; return null; }
    if (detail === 'playlists') { musicView.tab = 'playlists'; musicView.tag = ''; return null; }
    if (detail === 'almanac') { musicView.tab = almanacTagVisible() ? 'almanac' : 'heart'; musicView.tag = ''; return null; }
    if (detail.startsWith('tag/')) {
      musicView.tab = 'playlists';
      musicView.tag = detail.slice(4);
      return null;
    }
    // 否则视为曲目 ID（来自首页索引、底栏搜索或直链）
    const w = M.byId.get(detail);
    if (w) {
      if (w.heart) { musicView.tab = 'heart'; musicView.tag = ''; }
      else { musicView.tab = 'playlists'; musicView.tag = ''; }
      return w;
    }
    return null;
  }

  function musicPage(detail, options = {}) {
    if (!options.languageOnly) applyMusicRoute(detail);
    return head('music', tr('音乐')) + ui`<div id="music-root">${renderMusicInner()}</div>`;
  }

  function refreshMusicView() {
    const root = $('#music-root');
    if (!root) return;
    root.innerHTML = renderMusicInner();
    renderLyrics();
  }

  function friendsPage() {
    const list = lists.friends;
    const rows = list.length ? idxList(list, (f) => ui`<a href="${safe(f.url)}" target="_blank" rel="noopener noreferrer">${esc(f.name)} ↗</a>${testBadge(f)}`,
      { sub: (f) => esc(f.description || host(f.url)) })
      : empty(tr('期待在这里，遇见同路人'));
    const avatar = 'https://x1shang.top/assets/img/x1shang-avatar.webp';
    // 友链卡片给别人抄：订阅地址写成带域名的绝对地址，复制粘贴就能用
    const home = String(S.url || 'https://x1shang.top').replace(/\/$/, '');
    const feed = `${home}/feed.xml`;
    const atomUrl = `${home}/atom.xml`;
    return head('friends', tr('友链')) + rows
      + ui`<div class="friend-apply glass">
          <p>${tr('如想添加请')}<a href="mailto:ciallo@x1shang.top">${tr('邮箱')}</a>${tr('联系，并使用以下信息添加我进入你的友链哦')}</p>
          <dl>
            <dt>${tr('名称：')}</dt><dd>x1shang-山与回响</dd>
            <dt>${tr('简介：')}</dt><dd>${tr('山有轮廓，思绪没有')}</dd>
            <dt>${tr('链接：')}</dt><dd><a href="https://www.x1shang.top" target="_blank" rel="noopener noreferrer">https://www.x1shang.top</a></dd>
            <dt>${tr('RSS：')}</dt><dd><a href="${safe(feed)}" target="_blank" rel="noopener noreferrer">${esc(feed)}</a></dd>
            <dt>${tr('Atom：')}</dt><dd><a href="${safe(atomUrl)}" target="_blank" rel="noopener noreferrer">${esc(atomUrl)}</a></dd>
            <dt>${tr('头像：')}</dt><dd><a href="${avatar}" target="_blank" rel="noopener noreferrer">${avatar}</a></dd>
          </dl>
        </div>`;
  }

  function aboutPage() {
    const about = window.SiteLanguage.get() === 'en' ? (A.aboutEn || C.about) : C.about;
    const days = siteDays();
    const repos = A.github && Number.isInteger(Number(A.github.publicRepos)) ? Number(A.github.publicRepos) : null;
    const stats = [[days, tr('建站天数')], [C.articles.length + C.assertions.length + C.papers.length, tr('文字记录')], [C.photos.length, tr('摄影作品')], [C.tracks.length, tr('音乐')], [C.friends.length, tr('友链')], [repos ?? '—', tr('GitHub 仓库数')]];
    return head('about', tr('关于'))
      + ui`<div class="stats">${stats.map(([n, label]) => ui`<div class="stat glass"><strong>${n}</strong><span>${label}</span></div>`).join('')}</div>`
      + (about ? ui`<article class="prose" style="margin-top:32px">${R.renderFile({ format: 'md', body: about })}</article>` : '')
      + ui`<article class="row" style="margin-top:28px"><h3>这座小站怎么运转</h3>
          <p>整站是纯静态的 HTML / CSS / JavaScript：文字丢进 <code>content/</code>（文章 / 断言 / 学术 / 友链）、照片丢进 <code>inbox/photos/</code>、音乐丢进 <code>assets/music/</code>，跑一次构建就编入索引。照片目录已被 gitignore，只有压缩后的 WebP 会进仓库。</p>
          <p>页面底部常驻一条命令行检索：按 <kbd>/</kbd> 或 <kbd>&gt;</kbd> 聚焦，↑↓ 选择，Enter 打开。文章、断言与论文正文用简约阅读版式，公式由 KaTeX 渲染。</p>
        </article>
        <article class="row"><h3>订阅与统计</h3><p><a href="${safe(at('feed.xml'))}">RSS</a> · <a href="${safe(at('atom.xml'))}">Atom</a> · 内容数量来自站内数据，GitHub 仓库数来自仓库快照，建站天数按设定日期计算。</p></article>
        <article class="row"><h3>访客</h3>
          <div class="visits" id="visits" data-state="loading"><p class="note">正在读取访客数据…</p></div>
          <p class="note">图表只读站内的静态快照 <code>stats.json</code>（由 <code>tools/fetch-stats.mjs</code> 刷新）；访客的浏览器不会为这张图请求任何统计服务。</p>
        </article>`;
  }

  /** 关于页最下方：访客量图（读站内的 stats.json；拿不到就安静降级，不留破图） */
  async function hydrateVisits() {
    const box = document.getElementById('visits');
    if (!box) return;
    let data = null, why = '';
    try {
      const res = await fetch(at('stats.json'), { cache: 'no-store' });
      if (res.ok) {
        try { data = await res.json(); } catch { why = tr('stats.json 解析失败'); }
      } else why = ui`暂时读不到 stats.json（HTTP ${res.status}）`;
    } catch { why = tr('读取失败，可能是断网'); }
    const raw = data && Array.isArray(data.series) ? data.series : [];
    const series = raw.filter((x) => x && typeof x.n === 'number' && x.d).slice(-30);
    if (!series.length) {
      box.dataset.state = 'empty';
      // 三分支：真失败 → 说清楚失败在哪；拿到了但没数据 → 才说"还在积累"
      box.innerHTML = why
        ? ui`<p class="note">${esc(why)}</p>`
        : tr('<p class="note">统计刚上线，数据还在积累。</p>');
      return;
    }
    const W = 640, H = 170, T = 12, B = 26, L = 6, R = 6;
    const max = Math.max(1, ...series.map((x) => x.n));
    const bw = (W - L - R) / series.length;
    const bars = series.map((x, i) => {
      const h = Math.round((H - T - B) * (x.n / max));
      const bx = L + i * bw + bw * 0.18, by = H - B - h;
      return ui`<rect class="vb" x="${bx.toFixed(1)}" y="${by}" width="${Math.max(1.2, bw * 0.64).toFixed(1)}" height="${Math.max(1, h)}" rx="1.6"><title>${esc(x.d)}：${x.n} 位访客</title></rect>`;
    }).join('');
    const total = Number(data.total || series.reduce((s, x) => s + x.n, 0));
    const updated = data.updated ? String(data.updated).slice(0, 10) : '';
    const first = series[0].d, last = series[series.length - 1].d;
    box.dataset.state = 'ready';
    box.innerHTML = ui`
      <p class="visits-total"><strong>${total}</strong><span>近 ${series.length} 天访客</span>${data.allTime ? ui`<span class="visits-all">累计 ${data.allTime}</span>` : ''}</p>
      <svg class="visits-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="近 ${series.length} 天每日访客数">
        <line class="vaxis" x1="${L}" y1="${H - B}" x2="${W - R}" y2="${H - B}"></line>
        <text class="vmax" x="${L}" y="${T - 1}">${max}</text>
        ${bars}
        <text class="vlabel" x="${L}" y="${H - 8}">${esc(first)}</text>
        <text class="vlabel" x="${W - R}" y="${H - 8}" text-anchor="end">${esc(last)}</text>
      </svg>
      ${updated ? ui`<p class="note">更新于 ${esc(updated)}${data.site ? ui` · 数据源 <a href="${safe(data.site)}" target="_blank" rel="noopener noreferrer">GoatCounter</a>` : ''}</p>` : ''}`;
  }

  /* ------------------------------------------------------------------ 渲染调度 */
  let currentPage = 'home';

  /**
   * 预渲染的真实路径 → 站内路由：/articles/<id>/ 这类地址（爬虫、分享、搜索结果来的）
   * 也能落到对应文章；本地双击 articles/<id>/index.html 同样认得（file:// 也能用）。
   */
  const DETAIL_KIND = { articles: 1, assertions: 1, academic: 1, notes: 1 };
  function routeFromPath() {
    const m = location.pathname.match(/\/(articles|assertions|academic|notes)\/([^/]+)\/(?:index\.html)?$/);
    if (!m) return '';
    try { return ui`${m[1]}/${decodeURIComponent(m[2])}`; } catch { return ui`${m[1]}/${m[2]}`; }
  }

  /** 当前地址是「深层详情页」时，正文里的相对资源要补的前缀；否则空串 */
  function relativePrefix() {
    return /\/(?:articles|assertions|academic|notes)\/[^/]+\/(?:index\.html)?$/.test(location.pathname) ? '../../' : '';
  }

  /** 给 root 内所有「相对」的 src/href 补前缀：协议地址、//、#锚点、/根路径都不动 */
  function fixRelativeUrls(root, prefix) {
    if (!root || !prefix) return;
    root.querySelectorAll('[src],[href]').forEach((el) => {
      for (const attr of ['src', 'href']) {
        const v = el.getAttribute(attr);
        if (!v || /^(?:[a-z][a-z0-9+.-]*:|\/\/|#|\/)/i.test(v)) continue;
        el.setAttribute(attr, prefix + v);
      }
    });
  }

  /**
   * 访客统计补报：GoatCounter 按 location.pathname 记账，哈希路由（#articles/x）原本全算在 / 上。
   * 因此站内跳转到文章 / 断言 / 论文时手工补一条真实路径的 pageview；直接从真实路径进来的
   * 那一次由 count.js 自己记，不重复补报。
   */
  function trackVisit(route, detail) {
    const gc = window.goatcounter;
    if (!gc || typeof gc.count !== 'function' || !detail || !DETAIL_KIND[route]) return;
    try { gc.count({ path: ui`/${route}/${encodeURIComponent(detail)}/` }); } catch { /* 统计失败不影响阅读 */ }
  }

  function render(options = {}) {
    const fromPath = routeFromPath();
    const raw = location.hash.slice(1) || fromPath;
    const [route, ...rest] = raw.split('/');
    let detail = ''; try { detail = decodeURIComponent(rest.join('/')); } catch { detail = rest.join('/'); }
    if (!options.languageOnly && detail && !(fromPath && fromPath === raw)) trackVisit(route, detail);
    const isSection = sections.some((x) => x[0] === route);
    const prevPage = currentPage;
    currentPage = isSection ? route : 'home';
    if (currentPage === 'music' && prevPage !== 'music' && !detail && !options.languageOnly) {
      musicView.tab = 'heart';
      musicView.tag = '';
    }
    const reading = (currentPage === 'articles' && detail) || (currentPage === 'academic' && detail) || (currentPage === 'assertions' && detail) || (currentPage === 'notes' && detail);
    document.body.classList.toggle('reading', !!reading);
    $('#hero').hidden = currentPage !== 'home' || !!detail;
    $$('[data-page]').forEach((a) => {
      const active = a.dataset.page === currentPage;
      a.classList.toggle('active', active);
      if (active) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    const title = (sections.find((x) => x[0] === currentPage) || [, , 'Index'])[1];
    document.title = `${tr(title)} · x1shang`;

    let body;
    if (currentPage === 'home') body = home();
    else if (currentPage === 'academic') body = detail ? academicDetail(detail) : academicList();
    else if (currentPage === 'articles') body = detail ? articlesDetail(detail) : articlesList();
    else if (currentPage === 'assertions') body = detail ? assertionDetail(detail) : assertionsList();
    else if (currentPage === 'notes') body = detail ? noteDetail(detail) : notesList();
    else if (currentPage === 'photography') body = photographyPage(detail);
    else if (currentPage === 'music') body = musicPage(detail, options);
    else if (currentPage === 'friends') body = friendsPage();
    else if (currentPage === 'about') body = aboutPage();
    else body = home();

    $('#main').innerHTML = body;
    tips.observeGallery($('#main').querySelector('.photo-grid'));
    // 文章 / 论文详情页末尾挂一个"复制标题与链接"（预渲染页与站内 SPA 都会走到这里）
    if (reading && (currentPage === 'articles' || currentPage === 'academic' || currentPage === 'notes')) {
      $('#main').insertAdjacentHTML('beforeend', shareBar(currentPage, detail));
    }
    // 直接落在 /articles/<id>/、/academic/<id>/ 这类真实路径时（预渲染页 / 分享链接 / 搜索结果），
    // 正文里的相对资源（assets/…）会被浏览器按当前目录解析，去找 /articles/<id>/assets/… 而 404。
    // 这里补上 ../../，与 tools/build-content.mjs 给静态壳页做的是同一件事，只是发生在运行时。
    fixRelativeUrls($('#main'), relativePrefix());
    if (R.math) { try { R.math($('#main')); } catch { /* 公式渲染失败不影响阅读 */ } }
    if (currentPage === 'about') hydrateVisits();
    if (currentPage === 'music') {
      renderLyrics(); updateTime();
      if (detail && !['heart', 'playlists', 'almanac'].includes(detail) && !detail.startsWith('tag/')) {
        const targetWork = M.byId.get(detail);
        if (targetWork) {
          if (!options.languageOnly && activeWorkId !== targetWork.id) {
            playWorkFromList(currentMusicViewWorks(), targetWork.id, 0);
          }
          requestAnimationFrame(() => {
            const el = document.getElementById(ui`track-${targetWork.id}`);
            if (el) el.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
          });
        }
      }
    }
    if (currentPage === 'photography' && detail) openPhoto(detail);
    if (currentPage === 'home') {
      alignMountain();
      if (location.hash === '#content') requestAnimationFrame(() => $('#content').scrollIntoView());
      else window.scrollTo(0, 0);
    } else window.scrollTo(0, 0);
    if (dock.command) dock.input.focus({ preventScroll: true });
    else if (!reading) $('#main').focus({ preventScroll: true });
    if (location.hash.startsWith('#search/')) {
      try { dock.input.value = decodeURIComponent(location.hash.slice(8)); } catch { /* 忽略 */ }
      dock.render(dock.input.value);
    }
  }

  /* ------------------------------------------------------------------ 交互 */
  document.addEventListener('click', (e) => {
    const shareBox = e.target.closest('[data-share]');
    if (shareBox) { onShareClick(shareBox); return; }
    const shot = e.target.closest('[data-photo]');
    if (shot && !shot.closest('dialog')) { openPhoto(shot.dataset.photo); return; }

    const assertionFilter = e.target.closest('[data-assertion-filter]');
    if (assertionFilter) {
      assertionsPassOnly = !assertionsPassOnly;
      refreshAssertionsView();
      $('#assertions-root [data-assertion-filter]')?.focus({ preventScroll: true });
      return;
    }

    const tabBtn = e.target.closest('[data-music-tab]');
    if (tabBtn) {
      const nextTab = tabBtn.dataset.musicTab;
      if (nextTab === 'heart' || nextTab === 'playlists' || (nextTab === 'almanac' && almanacTagVisible())) {
        musicView.tab = nextTab;
        refreshMusicView();
      }
      return;
    }
    const tagBtn = e.target.closest('[data-music-tag]');
    if (tagBtn) {
      musicView.tab = 'playlists';
      musicView.tag = tagBtn.dataset.musicTag || '';
      refreshMusicView();
      return;
    }
    const mvToggle = e.target.closest('[data-toggle-movements]');
    if (mvToggle) {
      const wid = mvToggle.dataset.toggleMovements;
      if (expandedWorks.has(wid)) expandedWorks.delete(wid);
      else expandedWorks.add(wid);
      refreshMusicView();
      return;
    }
    const thoughtToggle = e.target.closest('[data-toggle-thought]');
    if (thoughtToggle) {
      const key = thoughtToggle.dataset.toggleThought;
      if (expandedThoughts.has(key)) expandedThoughts.delete(key);
      else expandedThoughts.add(key);
      refreshMusicView();
      return;
    }
    const playMvBtn = e.target.closest('[data-play-movement]');
    if (playMvBtn) {
      const wid = playMvBtn.dataset.playMovement;
      const mvIdx = Number(playMvBtn.dataset.mvIndex) || 0;
      playWorkFromList(currentMusicViewWorks(), wid, mvIdx);
      return;
    }
    const playWorkBtn = e.target.closest('[data-play-work]');
    if (playWorkBtn) {
      const wid = playWorkBtn.dataset.playWork;
      playWorkFromList(currentMusicViewWorks(), wid, 0);
      return;
    }
  });

  /* ------------------------------------------------------------------ 照片弹窗 */
  function openPhoto(id) {
    const p = C.photos.find((x) => String(x.id) === id);
    if (!p) return;
    $('#large-photo').src = at(p.src);
    $('#large-photo').alt = p.title || '';
    $('#photo-caption').textContent = [p.title, p.location, fmt(p.date), p.caption].filter(Boolean).join(' · ');
    const dialog = $('#photo-dialog');
    if (!dialog.open) dialog.showModal();
    tips.viewPhotos([id]);
  }
  $('#close-photo').onclick = () => $('#photo-dialog').close();
  $('#photo-dialog').addEventListener('click', (e) => { if (e.target === $('#photo-dialog')) e.target.close(); });

  /* ------------------------------------------------------------------ 音乐播放器 */
  /* 播放队列与页面浏览视图解耦：
     - 点击歌曲/乐章时，把当前视图的可播放作品列表固化为 playbackQueue；
     - 浏览其他歌单或切换站内其他页面不会中断播放、也不会覆盖当前 playbackQueue；
     - 多乐章作品内部始终按乐章顺序连续播放（含随机与单曲循环模式），随机仅在作品之间发生。 */
  let playbackQueue = [];
  let queueWorkIndex = -1;
  let queueMovementIndex = 0;
  let activeWorkId = '';
  let activeAudioId = '';
  const PLAY_MODE_KEY = 'x1-play-mode';
  const PLAY_MODES = ['order', 'random', 'single'];
  const PLAY_MODE_LABEL = { order: '顺序播放', random: '随机播放', single: '单曲循环' };
  const PLAY_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.4v13.2L19 12z"/></svg>';
  const PAUSE_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7.5 5.4h3.2v13.2H7.5zM13.3 5.4h3.2v13.2h-3.2z"/></svg>';
  const MODE_ICON = {
    order: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h8.6M4 12h6.2M4 18h8.6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M15.6 9.2 19 12l-3.4 2.8" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    random: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 18h1.4c1.3 0 2.5-.6 3.3-1.7l6.1-8.6c.7-1.1 2-1.7 3.3-1.7H22"/><path d="m18 2 4 4-4 4"/><path d="M2 6h1.9c1.5 0 2.9.9 3.6 2.2"/><path d="M22 18h-5.9c-1.3 0-2.6-.7-3.3-1.8l-.5-.8"/><path d="m18 14 4 4-4 4"/></svg>',
    single: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m17 2 4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14"/><path d="m7 22-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/><path d="M11 10h1v4"/></svg>',
  };
  let timedLyrics = [], lyricIndex = -1, failStreak = 0;
  const LOCAL_RETRY_LIMIT = 2;
  let playMode = (() => {
    try { const saved = localStorage.getItem(PLAY_MODE_KEY); return PLAY_MODES.includes(saved) ? saved : 'order'; }
    catch { return 'order'; }
  })();
  let randomHistory = [], errorSkipTimer = 0, retryTimer = 0, modeTipTimer = 0, retryCount = 0;
  const audio = $('#audio');
  /** 播放器提示：锁住 #now-lyric，避免 loadedmetadata / timeupdate 把「重试中 / 点击播放」覆盖成 ♪ */
  let lyricNotice = '';
  function setPlayerNotice(text) { lyricNotice = text; $('#now-lyric').textContent = tr(text); }
  function clearPlayerNotice() { lyricNotice = ''; }
  function currentWork() { return queueWorkIndex >= 0 ? (playbackQueue[queueWorkIndex] || null) : null; }
  function audioItemOf(work, mvIdx = 0) {
    if (!work) return null;
    if (work.movements && work.movements.length) {
      const clamped = Math.max(0, Math.min(work.movements.length - 1, mvIdx));
      return work.movements[clamped];
    }
    return work;
  }
  function currentAudioItem() { return audioItemOf(currentWork(), queueMovementIndex); }
  function queueAudioCount() {
    return playbackQueue.reduce((sum, w) => sum + (w.movements && w.movements.length ? w.movements.length : 1), 0);
  }
  function formatNowTitle(work, item) {
    if (!work || !item) return '';
    if (work.movements && work.movements.length) {
      const mvTag = window.SiteLanguage.get() === 'en' ? `Mov. ${item.movement}` : `第 ${item.movement} 乐章`;
      return `${work.title} · ${mvTag}${work.artist ? ' · ' + work.artist : ''}`;
    }
    return `${work.title}${work.artist ? ' · ' + work.artist : ''}`;
  }
  function syncPlayingHighlight() {
    $$('#music-root [data-work-id]').forEach((el) => {
      el.classList.toggle('is-playing', el.dataset.workId === activeWorkId);
    });
    $$('#music-root [data-mv-id]').forEach((el) => {
      el.classList.toggle('is-playing', el.dataset.mvId === activeAudioId);
    });
  }
  function parseLrc(source) {
    const rows = [];
    String(source || '').split('\n').forEach((line) => {
      const text = line.replace(/\[.*?\]/g, '').trim();
      for (const m of line.matchAll(/\[(\d+):(\d+(?:\.\d+)?)\]/g)) rows.push({ time: Number(m[1]) * 60 + Number(m[2]), text });
    });
    return rows.sort((a, b) => a.time - b.time);
  }
  function renderLyrics() {
    $('#lyrics')?.remove();
    syncPlayingHighlight();
    const work = currentWork();
    const item = currentAudioItem();
    const row = work && document.getElementById(ui`track-${work.id}`);
    if (!row || !item) return;
    if (!timedLyrics.length) { lyricIndex = -2; return; }
    const box = document.createElement('div');
    box.id = 'lyrics'; box.className = 'lyrics track-lyrics';
    box.setAttribute('aria-label', ui`${work.title} · 同步歌词`);
    row.after(box);
    box.innerHTML = timedLyrics.map((l, i) => ui`<div class="lyric" data-lyric="${i}">${esc(l.text)}</div>`).join('');
    lyricIndex = -1;
  }
  async function play() {
    try {
      await audio.play();
    } catch (err) {
      // 切歌会中止上一首的 play()，这不是故障；自动播放被拦也不是地址问题。
      if (err && err.name === 'AbortError') return;
      if (err && err.name === 'NotAllowedError') { setPlayerNotice('点击播放键开始播放'); return; }
      if (audio.error) return; // 真正的加载失败交给 error 事件统一重试
      setPlayerNotice('无法播放，请检查网络后重试');
    }
  }
  function paintPlayMode() {
    const btn = $('#play-mode');
    if (!btn) return;
    const label = tr('播放模式：' + PLAY_MODE_LABEL[playMode] + '（点击切换）');
    btn.innerHTML = MODE_ICON[playMode];
    btn.setAttribute('aria-label', label);
    btn.title = label;
  }
  function paintPlayToggle() {
    const btn = $('#play-toggle');
    if (!btn) return;
    const paused = audio.paused;
    btn.innerHTML = paused ? PLAY_ICON : PAUSE_ICON;
    btn.setAttribute('aria-label', tr(paused ? '播放' : '暂停'));
    btn.title = btn.getAttribute('aria-label');
  }
  function syncPlayerLabels() {
    const set = (selector, text) => {
      const el = $(selector);
      if (!el) return;
      const label = tr(text);
      el.setAttribute('aria-label', label);
      el.title = label;
    };
    set('#prev-track', '上一首');
    set('#next-track', '下一首');
    set('#close-player', '停止并关闭');
    set('#seek', '播放进度');
    paintPlayToggle();
    paintPlayMode();
    const w = currentWork();
    const it = currentAudioItem();
    if (w && it) $('#now-title').textContent = formatNowTitle(w, it);
  }
  function showModeTip(text) {
    const tip = $('#play-mode-tip');
    if (!tip) return;
    tip.textContent = text;
    tip.classList.add('is-show');
    clearTimeout(modeTipTimer);
    modeTipTimer = setTimeout(() => tip.classList.remove('is-show'), 1200);
  }
  function setPlayMode(mode, { announce = false } = {}) {
    playMode = PLAY_MODES.includes(mode) ? mode : 'order';
    randomHistory = [];
    try { localStorage.setItem(PLAY_MODE_KEY, playMode); } catch { /* 隐私模式也能用 */ }
    paintPlayMode();
    if (announce) showModeTip(tr(PLAY_MODE_LABEL[playMode]));
  }
  function pickNextWorkIndex() {
    if (!playbackQueue.length) return -1;
    if (queueWorkIndex < 0) return 0;
    if (playMode === 'random') {
      if (playbackQueue.length < 2) return queueWorkIndex;
      let next = queueWorkIndex;
      while (next === queueWorkIndex) next = Math.floor(Math.random() * playbackQueue.length);
      return next;
    }
    return (queueWorkIndex + 1) % playbackQueue.length;
  }
  function startFromQueue(workIndex, movementIndex = 0, opts = {}) {
    const work = playbackQueue[workIndex];
    if (!work) return;
    const item = audioItemOf(work, movementIndex);
    if (!item) return;
    const src = trackSrc(item);
    if (!src) return;
    const normMvIdx = work.movements && work.movements.length
      ? Math.max(0, Math.min(work.movements.length - 1, movementIndex))
      : 0;
    if (!opts.retry) retryCount = 0;
    clearTimeout(errorSkipTimer);
    clearTimeout(retryTimer);
    retryTimer = 0;
    if (playMode === 'random' && !opts.fromHistory && queueWorkIndex >= 0 && queueWorkIndex !== workIndex) {
      randomHistory.push(queueWorkIndex);
      if (randomHistory.length > 50) randomHistory.shift();
    }
    queueWorkIndex = workIndex;
    queueMovementIndex = normMvIdx;
    activeWorkId = work.id;
    activeAudioId = item.id;

    const url = at(src);
    const retryUrl = opts.retry && /^https?:/i.test(url)
      ? ui`${url}${url.includes('?') ? '&' : '?'}retry=${retryCount}`
      : url;
    audio.src = retryUrl;
    audio.dataset.track = work.id;
    audio.dataset.audio = item.id;
    timedLyrics = parseLrc(item.lyrics);
    $('#player').hidden = false;
    $('#now-title').textContent = formatNowTitle(work, item);
    const cover = $('#now-cover');
    const coverUrl = item.cover || work.cover;
    if (cover) {
      if (coverUrl) { cover.src = at(coverUrl); cover.hidden = false; }
      else { cover.hidden = true; cover.removeAttribute('src'); }
    }
    const seek = $('#seek');
    if (seek) { seek.value = 0; seek.style.setProperty('--seek', '0%'); }
    $('#time').textContent = '0:00 / 0:00';
    setPlayerNotice(opts.notice || '正在加载…');
    renderLyrics();
    play();
  }
  function playWorkFromList(list, workId, movementIndex = 0) {
    const queue = Array.isArray(list) && list.length ? list.slice() : M.works.slice();
    let idx = queue.findIndex((w) => w.id === workId);
    if (idx < 0) {
      const fallback = M.byId.get(workId);
      if (!fallback) return;
      playbackQueue = M.works.slice();
      idx = playbackQueue.findIndex((w) => w.id === workId);
    } else {
      playbackQueue = queue;
    }
    if (idx < 0) return;
    randomHistory = [];
    failStreak = 0;
    startFromQueue(idx, movementIndex, { fromHistory: true });
  }
  function nextStep(opts = {}) {
    if (!playbackQueue.length) return;
    const work = currentWork();
    if (work && work.movements && queueMovementIndex + 1 < work.movements.length) {
      startFromQueue(queueWorkIndex, queueMovementIndex + 1, { ...opts, fromHistory: true });
      return;
    }
    const nextIdx = pickNextWorkIndex();
    if (nextIdx >= 0) startFromQueue(nextIdx, 0, opts);
  }
  function prevStep() {
    if (!playbackQueue.length) return;
    if (queueWorkIndex < 0) { startFromQueue(playbackQueue.length - 1, 0, { fromHistory: true }); return; }
    const work = currentWork();
    if (work && work.movements && queueMovementIndex > 0) {
      startFromQueue(queueWorkIndex, queueMovementIndex - 1, { fromHistory: true });
      return;
    }
    if (playMode === 'random' && randomHistory.length) {
      startFromQueue(randomHistory.pop(), 0, { fromHistory: true });
      return;
    }
    startFromQueue((queueWorkIndex - 1 + playbackQueue.length) % playbackQueue.length, 0, { fromHistory: true });
  }
  const timeText = (n) => ui`${Math.floor((Number.isFinite(n) ? n : 0) / 60)}:${String(Math.floor((Number.isFinite(n) ? n : 0) % 60)).padStart(2, '0')}`;
  function updateTime() {
    const duration = audio.duration;
    $('#time').textContent = ui`${timeText(audio.currentTime)} / ${timeText(duration)}`;
    const seek = $('#seek');
    if (seek) {
      const percent = Number.isFinite(duration) && duration > 0 ? (audio.currentTime / duration) * 100 : 0;
      seek.value = percent;
      seek.style.setProperty('--seek', `${percent}%`);
    }
    if (lyricNotice) return;
    let i = -1;
    timedLyrics.forEach((l, k) => { if (l.time <= audio.currentTime) i = k; });
    if (i !== lyricIndex) {
      lyricIndex = i;
      $('#now-lyric').textContent = (timedLyrics[i] && timedLyrics[i].text) || '♪';
      $$('.lyric').forEach((el, k) => el.classList.toggle('current', k === i));
      const el = $(ui`[data-lyric="${i}"]`), box = $('#lyrics');
      if (el && box) {
        const boxRect = box.getBoundingClientRect(), elRect = el.getBoundingClientRect();
        box.scrollTo({
          top: box.scrollTop + (elRect.top - boxRect.top) - box.clientHeight / 2 + elRect.height / 2,
          behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
        });
      }
    }
  }
  audio.addEventListener('timeupdate', updateTime);
  audio.addEventListener('loadedmetadata', updateTime);
  audio.addEventListener('play', paintPlayToggle);
  audio.addEventListener('playing', () => {
    failStreak = 0;
    retryCount = 0;
    clearTimeout(retryTimer);
    retryTimer = 0;
    clearPlayerNotice();
    updateTime();
  });
  audio.addEventListener('pause', paintPlayToggle);
  const showBuffering = () => {
    if (queueWorkIndex >= 0 && !audio.paused && audio.currentTime > 0) setPlayerNotice('缓冲中…');
  };
  audio.addEventListener('waiting', showBuffering);
  audio.addEventListener('stalled', showBuffering);
  audio.addEventListener('error', () => {
    if (queueWorkIndex < 0) return;
    const item = currentAudioItem();
    if (!item) return;
    if (item.sourceType === 'netease' || item.netease) {
      const maxSkips = Math.min(Math.max(0, queueAudioCount() - 1), 8);
      if (failStreak < maxSkips) {
        failStreak++;
        setPlayerNotice('音频暂时无法加载，正在切换下一首…');
        clearTimeout(errorSkipTimer);
        errorSkipTimer = setTimeout(() => { nextStep({ fromHistory: true }); }, 1200);
      } else {
        setPlayerNotice('音频暂时无法加载，请稍后重试');
      }
      return;
    }
    if (retryCount < LOCAL_RETRY_LIMIT && !retryTimer) {
      retryCount++;
      setPlayerNotice('网络波动，正在重试…');
      retryTimer = setTimeout(() => {
        retryTimer = 0;
        if (queueWorkIndex >= 0) startFromQueue(queueWorkIndex, queueMovementIndex, { retry: true, fromHistory: true, notice: '网络波动，正在重试…' });
      }, 900 * retryCount);
      return;
    }
    setPlayerNotice('音频加载失败，请检查网络后重试');
  });
  audio.addEventListener('ended', () => {
    if (!playbackQueue.length || queueWorkIndex < 0) return;
    const work = currentWork();
    // 1. 多乐章作品内部：无论顺序、随机还是单曲循环，均严格按乐章顺序自动衔接下一个可播放乐章
    if (work && work.movements && queueMovementIndex + 1 < work.movements.length) {
      startFromQueue(queueWorkIndex, queueMovementIndex + 1, { fromHistory: true });
      return;
    }
    // 2. 作品全部乐章播放完毕后：单曲循环重播整部作品，其余模式进入下一部作品
    if (playMode === 'single') {
      if (work && work.movements && work.movements.length > 1) {
        startFromQueue(queueWorkIndex, 0, { fromHistory: true });
      } else {
        audio.currentTime = 0;
        play();
      }
      return;
    }
    const nextIdx = pickNextWorkIndex();
    if (nextIdx >= 0) startFromQueue(nextIdx, 0);
  });
  $('#play-toggle').onclick = () => {
    if (!audio.paused) { audio.pause(); return; }
    if (audio.error && queueWorkIndex >= 0) { startFromQueue(queueWorkIndex, queueMovementIndex, { fromHistory: true }); return; }
    play();
  };
  const prevButton = $('#prev-track');
  if (prevButton) prevButton.onclick = prevStep;
  const nextButton = $('#next-track');
  if (nextButton) nextButton.onclick = () => nextStep();
  const modeButton = $('#play-mode');
  if (modeButton) modeButton.onclick = () => setPlayMode(PLAY_MODES[(PLAY_MODES.indexOf(playMode) + 1) % PLAY_MODES.length], { announce: true });
  $('#close-player').onclick = () => {
    clearTimeout(errorSkipTimer);
    clearTimeout(retryTimer);
    retryTimer = 0;
    audio.pause();
    $('#player').hidden = true;
    activeWorkId = '';
    activeAudioId = '';
    $('#lyrics')?.remove();
    syncPlayingHighlight();
  };
  $('#seek').oninput = (e) => { if (Number.isFinite(audio.duration)) audio.currentTime = (Number(e.target.value) / 100) * audio.duration; };
  syncPlayerLabels();

  /* ------------------------------------------------------------------ 首页细节 */
  function alignMountain() {
    const box = $('.landscape'); if (!box) return;
    const rect = box.getBoundingClientRect(), scale = Math.max(rect.width / 1607, rect.height / 1080), dx = (rect.width - 1607 * scale) / 2, dy = (rect.height - 1080 * scale) / 2;
    const ridge = [[0, 606], [28, 590], [53, 555], [77, 520], [110, 502], [138, 509], [160, 541], [181, 561], [224, 590], [268, 582], [300, 571], [323, 554], [348, 523], [367, 552], [389, 591], [403, 583], [421, 610], [448, 590], [469, 616], [490, 627], [513, 644], [530, 640], [541, 660], [567, 629], [598, 584], [635, 542], [670, 501], [689, 479], [703, 453], [719, 440], [745, 406], [768, 379], [795, 342], [821, 308], [847, 273], [877, 239], [897, 252], [915, 264], [932, 292], [949, 318], [962, 345], [980, 367], [995, 391], [1012, 414], [1040, 438], [1083, 453], [1118, 471], [1138, 467], [1145, 453], [1155, 476], [1187, 493], [1201, 509], [1225, 511], [1238, 529], [1255, 525], [1277, 508], [1293, 516], [1307, 535], [1336, 550], [1368, 568], [1385, 612], [1400, 633], [1413, 637], [1428, 657], [1441, 637], [1473, 633], [1498, 629], [1514, 639], [1540, 646], [1563, 674], [1607, 702], [1607, 1080], [0, 1080]];
    const fg = $('.foreground');
    if (fg) fg.style.clipPath = ui`polygon(${ridge.map(([x, y]) => ui`${(x * scale + dx).toFixed(2)}px ${(y * scale + dy).toFixed(2)}px`).join(',')})`;
  }
  addEventListener('resize', alignMountain);
  document.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    document.documentElement.style.setProperty('--x', ui`${e.clientX}px`);
    document.documentElement.style.setProperty('--y', ui`${e.clientY}px`);
  });
  function clock() { $('#local-clock').textContent = ui`${new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Shanghai' })} / UTC+8`; }

  /* ------------------------------------------------------------------ 启动 */
  $('#year').textContent = new Date().getFullYear();
  $('#profile-github').href = ui`https://github.com/${encodeURIComponent(S.github)}`;
  function renderNavigation() { $('#navigation').innerHTML = NAV.map(([id, label], i) => (id === '__works'
    ? ui`<a class="is-out" href="${WORKS_URL}" target="_blank" rel="noopener noreferrer"><span>${String(i + 1).padStart(2, '0')}</span>${tr(label)}</a>`
    : ui`<a href="#${id}" data-page="${id}"><span>${String(i + 1).padStart(2, '0')}</span>${tr(label)}</a>`)).join(''); }
  renderNavigation();
  clock(); setInterval(clock, 60000);
  buildSearchIndex();
  alignMountain();
  addEventListener('hashchange', render);
  addEventListener('languagechange', () => {
    const scroll = window.scrollY;
    const focus = document.activeElement;
    const lyric = $('#now-lyric');
    // Translate player status messages, but keep timed lyrics verbatim.
    if (lyricIndex < 0) lyric.textContent = tr(window.SiteLanguage.source(lyric.textContent));
    syncPlayerLabels();
    renderNavigation(); buildSearchIndex(); render({ languageOnly: true });
    dock.refreshLanguage();
    window.scrollTo(0, scroll);
    if (focus?.isConnected) focus.focus({ preventScroll: true });
  });
  $('#now-lyric').textContent = tr('等待播放');
  render();
})();
