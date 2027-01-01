#!/usr/bin/env node
/**
 * tools/build-content.mjs — 把「拖进文件夹」的文件自动编入站内内容
 *
 * 用法：
 *   node tools/build-content.mjs                # 扫描并生成 content.auto.js / feed.xml / atom.xml
 *   node tools/build-content.mjs --photos       # 先跑一遍照片流水线（tools/build-photos.py）再生成
 *   node tools/build-content.mjs --root <目录>  # 指定站点根目录（默认 = 本脚本上一级）
 *
 * 输入（缺目录就跳过，不会报错）：
 *   content/articles/**   文章     .md .markdown .html .htm .tex .latex .txt
 *   content/assertions/** 断言     同上
 *   content/papers/**     学术     同上
 *   content/notes/**      笔记     同上；额外认 .py .json .yaml .m 等纯文本（详情页原样展示，不做高亮）
 *   content/friends/**    友链（站长手写，直接算已通过）
 *   content/about.md      关于页正文
 *   content/music.json    统一音乐曲库（标签树、红心、万年历、多乐章、thoughts 与本地音频引用）
 *   assets/music/**       本地音频文件与可选同名 .lrc 歌词；网易云状态与歌词缓存在 tools/netease-cache.json
 *   assets/photos/manifest.json    照片流水线产物
 *
 * 输出：
 *   content.auto.js   浏览器直接加载的内容包（window.AUTO）
 *   feed.xml atom.xml 订阅源
 *
 * 文字的访问量来自本地 stats.json，具体展示顺序由 app.js 决定。
 */
import { readdir, readFile, stat, writeFile, mkdir, rm } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { resolveNetease, readCache, outerUrl, isSongId, CACHE_FILE as NETEASE_CACHE_FILE } from './fetch-netease.mjs';

const HERE = path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
const argv = process.argv.slice(2);
const flag = (n) => argv.includes(n);
const opt = (n, d) => { const i = argv.indexOf(n); return i >= 0 ? argv[i + 1] : d; };

const ROOT = path.resolve(opt('--root', path.join(HERE, '..')));
const WITH_PHOTOS = flag('--photos');
const QUIET = flag('--quiet');
const log = (...a) => { if (!QUIET) console.log(...a); };

/* 笔记栏目收「纯文本」：这些扩展名只做原样展示（render.js 的 Render.renderNote 用 <pre> 输出），不做语法高亮 */
const PLAIN_EXT = ['.py', '.json', '.yaml', '.yml', '.m', '.js', '.ts', '.css', '.c', '.h', '.cpp',
  '.java', '.rs', '.go', '.sh', '.ini', '.toml', '.lua', '.sql', '.r', '.jl', '.rb', '.php',
  '.swift', '.kt', '.cs', '.hs', '.ex', '.exs', '.scala', '.pl'];
const TEXT_EXT = new Set(['.md', '.markdown', '.html', '.htm', '.tex', '.latex', '.txt', ...PLAIN_EXT]);
/* 文件名去扩展名用：显式列出，避免 `.py` 被 slugify 当成「点 + 字母」折成 `-py` */
const TEXT_EXT_RE = new RegExp(`\\.(?:md|markdown|html?|tex|latex|txt|${PLAIN_EXT.map((e) => e.slice(1)).join('|')})$`, 'i');
const AUDIO_EXT = new Set(['.mp3', '.wav', '.m4a', '.ogg', '.oga', '.opus', '.flac']);
const FORMAT = {
  '.md': 'md', '.markdown': 'md', '.html': 'html', '.htm': 'html',
  '.tex': 'tex', '.latex': 'tex', '.txt': 'txt',
};
const rel = (p) => path.relative(ROOT, p).split(path.sep).join('/');

/* ------------------------------------------------------------------ 小工具 */

/** 极简 YAML front matter：--- 开头，到下一个 --- 结束；支持 key: value / [a, b] / a, b */
export function parseFrontMatter(text) {
  const src = String(text ?? '').replace(/^\uFEFF/, '');
  const m = src.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  if (!m) return { data: {}, body: src };
  const data = {};
  for (const line of m[1].split(/\r?\n/)) {
    if (!line.trim() || /^\s*#/.test(line)) continue;
    const kv = line.match(/^\s*([A-Za-z_][\w-]*)\s*:\s*(.*)$/);
    if (!kv) continue;
    const key = kv[1].toLowerCase();
    let value = kv[2].trim().replace(/^["']|["']$/g, '');
    if (/^\[.*\]$/.test(value)) value = value.slice(1, -1).split(',');
    else if (/^(tags|authors|keywords)$/.test(key) && value.includes(',')) value = value.split(',');
    if (Array.isArray(value)) value = value.map((v) => String(v).trim()).filter(Boolean);
    else if (/^(true|false)$/i.test(value)) value = /^true$/i.test(value);
    else if (/^-?\d+(\.\d+)?$/.test(value)) value = Number(value);
    data[key] = value;
  }
  return { data, body: src.slice(m[0].length).replace(/\r\n?/g, '\n') };
}

/** 文件名 → URL 安全的 id：去掉日期前缀，保留中日韩与字母数字 */
export function slugify(name) {
  return String(name)
    .replace(TEXT_EXT_RE, '')
    .replace(/^\d{4}-\d{2}-\d{2}[-_ ]*/, '')
    .trim()
    .toLowerCase()
    .replace(/[\s_]+/g, '-')
    .replace(/[^\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}a-z0-9-]+/gu, '-')
    .replace(/-{2,}/g, '-')
    .replace(/^-|-$/g, '') || 'item';
}

const isoDay = (d) => new Date(d).toISOString().slice(0, 10);

/**
 * 补齐非补零日期：`2026-9-15` → `2026-09-15`。必须补，有两个原因：
 *   1) `new Date('2026-9-15T00:00:00+08:00')` 在 V8 里是 Invalid Date，
 *      RSS/Atom 的 stamp() 会抛 RangeError，直接中断构建（feed/sitemap 都写不出来）；
 *   2) 日期是拿字符串排序的，不补零时 `2026-11-4` 会排到 `2026-2-21` 前面。
 */
const normDate = (s) => {
  const m = String(s ?? '').trim().match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  return m ? `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}` : '';
};

async function walk(dir, out = []) {
  let items;
  try { items = await readdir(dir, { withFileTypes: true }); } catch { return out; }
  for (const it of items) {
    if (it.name.startsWith('.')) continue;
    const full = path.join(dir, it.name);
    if (it.isDirectory()) await walk(full, out);
    else if (it.isFile()) out.push(full);
  }
  return out;
}

async function readJson(file, fallback) {
  try { return JSON.parse(await readFile(file, 'utf8')); } catch { return fallback; }
}

/* ------------------------------------------------- 文本类：文章 / 断言 / 学术 / 友链 */

async function collectText(kind, dir, seen) {
  const files = (await walk(dir)).filter((f) => TEXT_EXT.has(path.extname(f).toLowerCase()));
  const rows = [];
  for (const file of files.sort()) {
    const raw = await readFile(file, 'utf8');
    const { data, body } = parseFrontMatter(raw);
    if (data.draft === true) { log(`  · 跳过草稿 ${rel(file)}`); continue; }
    if (kind === 'friends' && data.status === 'hidden') continue;
    const st = await stat(file);
    const base = path.basename(file);
    const date = normDate(data.date) || String((base.match(/^(\d{4}-\d{2}-\d{2})/) || [])[1] || isoDay(st.mtime)).slice(0, 10);
    let id = String(data.id || slugify(base));
    let n = 2;
    while (seen.has(`${kind}:${id}`)) id = `${slugify(base)}-${n++}`;
    seen.add(`${kind}:${id}`);
    const format = FORMAT[path.extname(file).toLowerCase()] || 'txt';
    const heading = (body.match(/^#\s+(.+)$/m) || [])[1];
    // 断言一般没有标题，正文本身就是标题：不要在构建期造一个 slug 标题出来
    const title = String(data.title || heading || (kind === 'assertions' ? '' : slugify(base).replace(/-/g, ' '))).trim();
    // 正文开头的 `# 标题` 会和页面外壳注入的 <h1> 重复（标题会显示两遍）。
    // 仅在它与 title 完全一致时删掉；不一致时保留作者原意（如「回甘（二稿）」正文写的是「回甘」）。
    const bodyRaw = body.trim();
    const dupH1 = bodyRaw.match(/^#\s+(.+?)\s*(?:\r?\n|$)/);
    const bodyOut = dupH1 && dupH1[1].trim() === title
      ? bodyRaw.slice(dupH1[0].length).trimStart()
      : bodyRaw;

    const common = {
      id, date, format, title,
      tags: Array.isArray(data.tags) ? data.tags : [],
      test: data.test === true,
      heat: Math.max(0, Number(data.heat ?? data.likes) || 0),
      body: bodyOut,
    };
    if (kind === 'articles') {
      rows.push({ ...common, summary: String(data.summary || data.description || firstLine(body)) });
    } else if (kind === 'assertions') {
      const status = String(data.status ?? '').trim().toUpperCase() || 'PASS';
      if (!['PASS', 'ONHOLD', 'EXPIRED', 'FAILED', 'PENDING', 'REVISED'].includes(status)) {
        throw new Error(`${rel(file)} 断言状态无效：${status}`);
      }
      if ((status === 'REVISED') !== Boolean(data.supersededby)) {
        throw new Error(`${rel(file)} 仅 REVISED 断言需要填写 supersededBy，值为新版断言的 id`);
      }
      if (data.time && !/^([01]\d|2[0-3]):[0-5]\d$/.test(data.time)) {
        throw new Error(`${rel(file)} 断言时间应写作 HH:mm`);
      }
      rows.push({
        ...common, number: data.number, status,
        ...(data.time && { time: data.time }),
        ...(data.supersededby && { supersededBy: String(data.supersededby) }),
        ...(data.titlecolor === 'red' && { titleColor: 'red' }),
      });
    } else if (kind === 'papers') {
      rows.push({
        ...common,
        summary: String(data.summary || data.description || firstLine(body)),
        authors: String(data.authors || ''),
        venue: String(data.venue || ''),
        url: String(data.url || ''),
        abstract: String(data.abstract || firstLine(body)),
      });
    } else if (kind === 'notes') {
      /* 笔记：昵称 / 原始文件名 / 原始扩展名 / 投稿号 / 覆盖时间，都由每日流水线写进 front matter。
         `ext` 决定详情页怎么展示（md 渲染、tex 结构转换、其余原样 <pre>）。 */
      rows.push({
        ...common,
        nickname: String(data.nickname || data.author || '匿名'),
        source: String(data.source || ''),
        ext: String(data.ext || path.extname(file).slice(1) || 'txt').toLowerCase(),
        submission: String(data.submission || ''),
        updated: normDate(data.updated) || '',
        owner: data.owner === true,
      });
    } else if (kind === 'friends') {
      rows.push({
        id, date, name: String(data.name || title), url: String(data.url || ''),
        description: String(data.description || data.summary || ''), avatar: String(data.avatar || ''),
        status: 'approved', source: 'file', test: data.test === true, tags: common.tags,
      });
    }
  }
  rows.sort((a, b) => String(b.date).localeCompare(String(a.date)));
  return rows;
}

function firstLine(body) {
  for (const line of String(body).split(/\r?\n/)) {
    const t = line.replace(/^#+\s*/, '').replace(/[*_`>]/g, '').trim();
    if (t) return t.length > 90 ? t.slice(0, 90) + '…' : t;
  }
  return '';
}

/* ------------------------------------------------------------------ 音乐（统一曲库 content/music.json + 缓存 tools/netease-cache.json） */

function parseDurationSec(text, durationMs = 0) {
  const m = String(text || '').trim().match(/^(\d+):(\d{1,2})(?::(\d{1,2}))?$/);
  if (m) {
    if (m[3] != null) return Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]);
    return Number(m[1]) * 60 + Number(m[2]);
  }
  const ms = Number(durationMs);
  return Number.isFinite(ms) && ms > 0 ? Math.round(ms / 1000) : 0;
}

function formatDuration(sec) {
  const total = Math.max(0, Math.round(Number(sec) || 0));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  return `${m}:${String(s).padStart(2, '0')}`;
}

function resolveLocalPath(localFile) {
  if (!localFile) return '';
  const cleaned = String(localFile).replace(/\\/g, '/').replace(/^\/+/, '');
  return cleaned.startsWith('assets/music/') ? cleaned : `assets/music/${cleaned}`;
}

async function readLocalLyrics(relAudioPath) {
  if (!relAudioPath) return '';
  const abs = path.join(ROOT, relAudioPath);
  const stem = abs.slice(0, -path.extname(abs).length);
  const lrcFile = `${stem}.lrc`;
  if (!existsSync(lrcFile)) return '';
  try { return await readFile(lrcFile, 'utf8'); } catch { return ''; }
}

async function collectMusicCatalog() {
  const catalogFile = path.join(ROOT, 'content/music.json');
  if (!existsSync(catalogFile)) return null;

  const catalog = JSON.parse(await readFile(catalogFile, 'utf8'));
  const rawTracks = Array.isArray(catalog.tracks) ? catalog.tracks : [];
  const rawTags = Array.isArray(catalog.tags) ? catalog.tags : [];
  const rawCalendar = Array.isArray(catalog.calendar) ? catalog.calendar : [];

  // 收集所有非纯云盘的网易云 ID；若缓存中缺条目，构建期自动按需补抓（尊重 NETEASE_SKIP=1）
  const neededNeteaseIds = [];
  const seenNid = new Set();
  const collectNid = (item) => {
    if (!item || item.cloudOnly === true) return;
    const nid = String(item.neteaseId ?? (isSongId(item.id) ? item.id : '')).trim();
    if (isSongId(nid) && !seenNid.has(nid)) {
      seenNid.add(nid);
      neededNeteaseIds.push(nid);
    }
  };
  for (const w of rawTracks) {
    if (Array.isArray(w.movements) && w.movements.length) w.movements.forEach(collectNid);
    else collectNid(w);
  }

  const cacheFile = path.join(ROOT, 'tools/netease-cache.json');
  let cache = await readCache(cacheFile);
  const missingFromCache = neededNeteaseIds.filter((id) => !cache.songs[id] || typeof cache.songs[id].playable !== 'boolean');
  if (missingFromCache.length) {
    const resolved = await resolveNetease(missingFromCache, { refresh: false, cacheFile, log });
    cache = resolved.cache;
  }

  let localPlayableCount = 0;
  let neteasePlayableCount = 0;
  let hiddenWorkCount = 0;

  async function resolveLeaf(item) {
    const excluded = item.excluded === true;
    const nid = String(item.neteaseId ?? (isSongId(item.id) ? item.id : '')).trim();
    const snap = isSongId(nid) ? cache.songs[nid] : null;
    const relLocal = resolveLocalPath(item.localFile);
    const absLocal = relLocal ? path.join(ROOT, relLocal) : '';
    const localExists = Boolean(absLocal && existsSync(absLocal));
    if (relLocal && !localExists) {
      log(`⚠️  音乐本地文件缺失：${item.title || item.id} → ${relLocal}`);
    }
    const localPlayable = !excluded && localExists && item.localPublic !== false;
    const neteasePlayable = !excluded && !localPlayable && item.cloudOnly !== true && isSongId(nid)
      && Boolean(snap && snap.playable === true && snap.vip !== true && snap.trialOnly !== true);

    const playable = localPlayable || neteasePlayable;
    let src = '';
    let sourceType = '';
    let bytes = 0;
    let lyrics = '';
    if (localPlayable) {
      src = relLocal;
      sourceType = 'local';
      try { bytes = (await stat(absLocal)).size; } catch { bytes = 0; }
      lyrics = (await readLocalLyrics(relLocal)) || String(item.lyrics || (snap && snap.lrc) || '');
      localPlayableCount++;
    } else if (neteasePlayable) {
      src = outerUrl(nid);
      sourceType = 'netease';
      lyrics = String(item.lyrics || (snap && snap.lrc) || '');
      neteasePlayableCount++;
    }

    const durationSec = parseDurationSec(item.duration, snap && snap.durationMs);
    const artistRaw = String(item.artist || (snap && snap.artist) || '').trim();
    const artist = artistRaw === '未填写' ? '' : artistRaw;

    return {
      playable,
      id: String(item.id),
      title: String(item.title || (snap && snap.title) || item.id).trim(),
      artist,
      album: String(item.album || (snap && snap.album) || ''),
      duration: formatDuration(durationSec),
      durationSec,
      cover: String(item.cover || (snap && snap.cover) || ''),
      lyrics,
      src,
      sourceType,
      netease: sourceType === 'netease' ? nid : '',
      bytes,
      thoughts: String(item.thoughts || ''),
      date: normDate(item.date) || '',
      test: item.test === true,
    };
  }

  const works = [];
  const playableById = new Map();
  const registeredById = new Map();

  for (const w of rawTracks) {
    if (!w || !w.id || w.excluded === true) { hiddenWorkCount++; continue; }
    const tags = Array.isArray(w.tags) ? w.tags.map((x) => String(x).trim()).filter(Boolean) : [];
    const artistRaw = String(w.artist || '').trim();
    const workArtist = artistRaw === '未填写' ? '' : artistRaw;

    if (Array.isArray(w.movements) && w.movements.length > 0) {
      const sortedRaw = [...w.movements].sort((a, b) => Number(a.movement || 0) - Number(b.movement || 0));
      const allResolved = [];
      const resolvedMovements = [];
      for (const mv of sortedRaw) {
        const res = await resolveLeaf(mv);
        allResolved.push(res);
        if (!res.playable) continue;
        resolvedMovements.push({
          movement: Number(mv.movement || resolvedMovements.length + 1),
          id: res.id,
          title: res.title,
          artist: res.artist || workArtist,
          album: res.album,
          duration: res.duration,
          durationSec: res.durationSec,
          cover: res.cover,
          lyrics: res.lyrics,
          src: res.src,
          sourceType: res.sourceType,
          netease: res.netease,
          bytes: res.bytes,
          thoughts: res.thoughts,
        });
      }
      const fallbackTotalSec = allResolved.reduce((sum, mv) => sum + mv.durationSec, 0);
      registeredById.set(String(w.id), {
        id: String(w.id),
        title: String(w.title || w.id).trim(),
        artist: workArtist || (allResolved[0] && allResolved[0].artist) || '',
        duration: formatDuration(fallbackTotalSec),
        heart: Boolean(w.heart),
        thoughts: String(w.thoughts || ''),
      });
      if (!resolvedMovements.length) { hiddenWorkCount++; continue; }
      const totalSec = resolvedMovements.reduce((sum, mv) => sum + mv.durationSec, 0);
      const workObj = {
        id: String(w.id),
        title: String(w.title || w.id).trim(),
        artist: workArtist || resolvedMovements[0].artist || '',
        album: resolvedMovements[0].album || '',
        duration: formatDuration(totalSec),
        durationSec: totalSec,
        heart: Boolean(w.heart),
        tags,
        cover: String(w.cover || resolvedMovements[0].cover || ''),
        thoughts: String(w.thoughts || ''),
        date: normDate(w.date) || '',
        test: w.test === true,
        movements: resolvedMovements,
      };
      works.push(workObj);
      playableById.set(workObj.id, workObj);
    } else {
      const res = await resolveLeaf(w);
      registeredById.set(res.id, {
        id: res.id,
        title: res.title,
        artist: res.artist,
        duration: res.duration,
        heart: Boolean(w.heart),
        thoughts: res.thoughts,
      });
      if (!res.playable) { hiddenWorkCount++; continue; }
      const workObj = {
        id: res.id,
        title: res.title,
        artist: res.artist,
        album: res.album,
        duration: res.duration,
        durationSec: res.durationSec,
        heart: Boolean(w.heart),
        tags,
        cover: res.cover,
        lyrics: res.lyrics,
        src: res.src,
        sourceType: res.sourceType,
        netease: res.netease,
        bytes: res.bytes,
        thoughts: res.thoughts,
        date: res.date,
        test: res.test,
      };
      works.push(workObj);
      playableById.set(workObj.id, workObj);
    }
  }

  // 音乐万年历：按 ID 引用统一曲库，按年月倒序排列；
  // 仅万年历保留当前不可播放条目（前端置灰、不可点击、顺序播放自动跳过），不对外暴露 VIP 原因。
  const calendar = rawCalendar
    .map((entry, idx) => ({
      month: String(entry.month || '').trim(),
      id: String(entry.id || '').trim(),
      label: String(entry.label || '').trim(),
      _idx: idx,
    }))
    .filter((entry) => entry.month && entry.id && registeredById.has(entry.id))
    .sort((a, b) => b.month.localeCompare(a.month) || a._idx - b._idx)
    .map(({ month, id, label }) => {
      if (playableById.has(id)) return { month, id, label, playable: true };
      const reg = registeredById.get(id);
      return {
        month,
        id,
        label,
        playable: false,
        title: reg.title,
        artist: reg.artist,
        duration: reg.duration,
        heart: reg.heart,
        thoughts: reg.thoughts,
      };
    });

  const tags = rawTags.map((t) => ({
    name: String(t.name || '').trim(),
    parent: t.parent == null || t.parent === '' ? null : String(t.parent).trim(),
    visible: Boolean(t.visible),
  })).filter((t) => t.name);

  const calPlayable = calendar.filter((c) => c.playable).length;
  log(`🎵 音乐曲库：展示 ${works.length}/${rawTracks.length} 个作品（本地 ${localPlayableCount} · 网易云 ${neteasePlayableCount} · 自动隐藏 ${hiddenWorkCount} · 万年历 ${calendar.length} 条，其中可播 ${calPlayable}）`);
  return { tags, calendar, works };
}

async function collectMusicLegacy(dir) {
  const files = (await walk(dir)).filter((f) => AUDIO_EXT.has(path.extname(f).toLowerCase()));
  const rows = [];
  const seen = new Set();
  for (const file of files.sort()) {
    const ext = path.extname(file);
    const stem = file.slice(0, -ext.length);
    let meta = {};
    for (const cand of ['.md', '.json', '.txt']) {
      if (existsSync(stem + cand)) {
        const raw = await readFile(stem + cand, 'utf8');
        meta = cand === '.json' ? await readJson(stem + cand, {}) : parseFrontMatter(raw).data;
        break;
      }
    }
    let lyrics = '';
    if (existsSync(stem + '.lrc')) lyrics = await readFile(stem + '.lrc', 'utf8');
    const st = await stat(file);
    const name = path.basename(stem);
    let id = String(meta.id || slugify(name));
    let n = 2;
    while (seen.has(id)) id = `${slugify(name)}-${n++}`;
    seen.add(id);
    rows.push({
      id, src: rel(file), title: String(meta.title || name), artist: String(meta.artist || ''),
      date: normDate(meta.date) || isoDay(st.mtime), lyrics: String(meta.lyrics || lyrics || ''),
      tags: Array.isArray(meta.tags) ? meta.tags : [], test: meta.test === true,
      heat: Math.max(0, Number(meta.heat ?? meta.likes) || 0),
      netease: String(meta.netease || ''),
      bytes: st.size,
    });
  }
  rows.sort((a, b) => String(b.date).localeCompare(String(a.date)));
  return rows;
}

async function collectNeteaseLegacy(dir, taken) {
  let files = [];
  try { files = (await walk(dir)).filter((f) => /\.(md|markdown|json|txt)$/i.test(f)); } catch { return []; }
  const entries = [];
  for (const file of files.sort()) {
    const ext = path.extname(file);
    const stem = file.slice(0, -ext.length);
    if ([...AUDIO_EXT].some((a) => existsSync(stem + a))) continue;
    const raw = await readFile(file, 'utf8');
    const meta = ext.toLowerCase() === '.json' ? await readJson(file, {}) : parseFrontMatter(raw).data;
    const neteaseId = String(meta.netease || '').trim();
    if (!isSongId(neteaseId)) continue;
    entries.push({ file, stem, meta, neteaseId });
  }
  if (!entries.length) return [];

  const { songs } = await resolveNetease(entries.map((e) => e.neteaseId), { log });
  const rows = [];
  for (const { file, stem, meta, neteaseId } of entries) {
    const snap = songs.get(neteaseId) || {};
    const name = path.basename(stem);
    const st = await stat(file);
    let id = String(meta.id || slugify(name));
    let n = 2;
    while (taken.has(id)) id = `${slugify(name)}-${n++}`;
    taken.add(id);
    const playable = typeof meta.playable === 'boolean' ? meta.playable : snap.playable !== false;
    rows.push({
      id,
      src: playable ? outerUrl(neteaseId) : '',
      title: String(meta.title || snap.title || name),
      artist: String(meta.artist || snap.artist || ''),
      album: String(snap.album || ''),
      cover: String(meta.cover || snap.cover || ''),
      date: normDate(meta.date) || isoDay(st.mtime),
      lyrics: String(meta.lyrics || snap.lrc || ''),
      tags: Array.isArray(meta.tags) ? meta.tags : [],
      test: meta.test === true,
      heat: Math.max(0, Number(meta.heat ?? meta.likes) || 0),
      netease: neteaseId,
      remote: true,
      playable,
      bytes: 0,
    });
  }
  return rows;
}

/* ------------------------------------------------------------------ 主流程 */

if (WITH_PHOTOS) runPhotos();

function runPhotos() {
  const script = path.join(HERE, 'build-photos.py');
  if (!existsSync(script)) return;
  const args = [script, '--inbox', 'inbox/photos', '--out', 'assets/photos', '--manifest', 'assets/photos/manifest.json'];
  for (const py of [process.env.PYTHON || 'python', 'py']) {
    const r = spawnSync(py, py === 'py' ? ['-3', ...args] : args, { cwd: ROOT, stdio: 'inherit' });
    if (!r.error) { if (r.status !== 0) log('⚠️  照片流水线返回非零，继续用旧清单。'); return; }
  }
  log('⚠️  没找到可用的 python，跳过照片流水线（文本内容照常生成）。');
}

const seenIds = new Set();
const articles = await collectText('articles', path.join(ROOT, 'content/articles'), seenIds);
const assertions = await collectText('assertions', path.join(ROOT, 'content/assertions'), seenIds);
const assertionsById = new Map(assertions.map(a => [a.id, a]));
const numbers = new Set();
for (const a of assertions) {
  if (a.number != null) {
    if (!Number.isSafeInteger(a.number) || a.number < 1 || numbers.has(a.number)) {
      throw new Error(`断言 ${a.id} 的编号无效或重复：${a.number}`);
    }
    numbers.add(a.number);
  }
  const seen = new Set();
  for (let item = a; item.supersededBy; item = assertionsById.get(item.supersededBy)) {
    if (seen.has(item.id)) throw new Error(`断言修订链接形成循环：${item.id}`);
    if (!assertionsById.has(item.supersededBy)) throw new Error(`断言 ${item.id} 指向不存在的新版：${item.supersededBy}`);
    seen.add(item.id);
  }
}
// 未指定编号时，按时间从最早的断言开始补号，独立于前端热度排序。
let lastNumber = Math.max(0, ...numbers);
for (const a of [...assertions].reverse()) a.number ??= ++lastNumber;
const papers = await collectText('papers', path.join(ROOT, 'content/papers'), seenIds);
const notes = await collectText('notes', path.join(ROOT, 'content/notes'), seenIds);
const friendsFile = await collectText('friends', path.join(ROOT, 'content/friends'), seenIds);
const musicCatalog = await collectMusicCatalog();
let music;
let tracks;
if (musicCatalog) {
  music = musicCatalog;
  tracks = musicCatalog.works;
} else {
  const localTracks = await collectMusicLegacy(path.join(ROOT, 'assets/music'));
  const remoteTracks = await collectNeteaseLegacy(path.join(ROOT, 'assets/music'), new Set(localTracks.map((t) => t.id)));
  tracks = [...localTracks, ...remoteTracks].sort((a, b) => String(b.date).localeCompare(String(a.date)));
  music = { tags: [], calendar: [], works: tracks };
}

let about = '';
const aboutFile = path.join(ROOT, 'content/about.md');
if (existsSync(aboutFile)) about = parseFrontMatter(await readFile(aboutFile, 'utf8')).body.trim();
const aboutEnFile = path.join(ROOT, 'content/about.en.md');
const aboutEn = existsSync(aboutEnFile) ? parseFrontMatter(await readFile(aboutEnFile, 'utf8')).body.trim() : '';

/* 照片：读流水线清单 */
const photoManifest = await readJson(path.join(ROOT, 'assets/photos/manifest.json'), { photos: [] });
const photos = (photoManifest.photos || []).map((p) => ({
  id: p.id, src: p.src, thumb: p.thumb || p.src, title: p.title || '', date: p.date || '',
  location: p.location || '', tags: p.tags || [], album: p.album || '', caption: p.caption || '',
  width: p.width || 0, height: p.height || 0, bytes: p.bytes || 0,
  test: p.test === true || /(^|[-_/])test([-_/]|$)/i.test(p.source || ''),
  heat: Math.max(0, Number(p.heat ?? p.likes) || 0),
}));

/* 友链：站长手写在 content/friends/ 里的条目（本站不收在线申请） */
const friends = [...friendsFile].sort((a, b) => String(b.date).localeCompare(String(a.date)));

/* 站点信息：从 content.js 里抠 name/url/github/since，抠不到就用默认值 */
let siteCfg = { name: 'x1shang', url: 'https://x1shang.top', github: 'x1shang', since: '2026-10-11' };
try {
  const cfg = await readFile(path.join(ROOT, 'content.js'), 'utf8');
  const pick = (k) => (cfg.match(new RegExp(`\\b${k}\\s*:\\s*['"\`]([^'"\`]*)['"\`]`)) || [])[1];
  siteCfg = { name: pick('name') || siteCfg.name, url: (pick('url') || siteCfg.url).replace(/\/$/, ''), github: pick('github') || siteCfg.github, since: pick('since') || siteCfg.since };
} catch { /* 用默认值 */ }

/* 文章、断言和论文保留原始访问量，列表排序不影响订阅源。
   访客数据由 tools/fetch-stats.mjs 抓进 stats.json 的 pages 表（键 = 预渲染的真实路径）。 */
const URL_KIND = { articles: 'articles', assertions: 'assertions', papers: 'academic', notes: 'notes' };
const stats = await readJson(path.join(ROOT, 'stats.json'), {});
const pageVisits = stats.pages && typeof stats.pages === 'object' ? stats.pages : {};
/* GitHub 公开仓库数：tools/fetch-repos.mjs 的快照（Actions 每次跑 stats 时顺便刷新）。
   没有快照 / 数字不合法就不写这个字段，关于页会显示「—」。 */
const githubFile = await readJson(path.join(ROOT, 'github.json'), null);
const githubRepos = githubFile ? Number(githubFile.publicRepos) : NaN;
const github = Number.isInteger(githubRepos) && githubRepos >= 0
  ? {
    login: String(githubFile.login || siteCfg.github || ''),
    publicRepos: githubRepos,
    updated: String(githubFile.updated || ''),
  }
  : null;
const pathOf = (kindKey, id) => `/${URL_KIND[kindKey]}/${encodeURIComponent(id)}/`;
/** 查访客数：GoatCounter 会把路径结尾的斜杠去掉（存成 /articles/foo），所以两种写法都认 */
const visitsOf = (kindKey, id) => {
  const p = pathOf(kindKey, id);
  return Math.max(0, Number(pageVisits[p] ?? pageVisits[p.replace(/\/$/, '')]) || 0);
};
for (const [kindKey, list] of [['articles', articles], ['assertions', assertions], ['papers', papers]]) {
  for (const it of list) {
    it.visits = visitsOf(kindKey, it.id);
    it.heat = it.visits;   // 保留旧版内容包的 heat 字段
  }
}
if (!Object.keys(pageVisits).length) {
  log('ℹ️  stats.json 里还没有按页访客数据（pages）：文章热度一律 0 → 排序退化成按时间。跑 `npm run stats` 可补齐。');
}

const allDates = [articles, assertions, papers, photos].flat().map((x) => x.date).filter(Boolean).sort();
const tips = JSON.parse(await readFile(path.join(ROOT, 'tips.json'), 'utf8'));
if (!Array.isArray(tips)) throw new Error('tips.json 须为数组（可用 [] 暂停 tips）');
const tipIds = new Set();
for (const tip of tips) {
  if (typeof tip?.id !== 'string' || !tip.id.trim() || tipIds.has(tip.id) || typeof tip.text !== 'string') {
    throw new Error(`tips.json 需要唯一的非空 id 和字符串 text：${JSON.stringify(tip)}`);
  }
  tipIds.add(tip.id);
  if ((tip.trigger && tip.random !== false) ||
      (tip.weight != null && !(Number.isFinite(tip.weight) && tip.weight > 0)) ||
      (tip.probability != null && !(Number.isFinite(tip.probability) && tip.probability >= 0 && tip.probability <= 1))) {
    throw new Error(`tips.json 的触发规则或权重无效：${tip.id}`);
  }
}
const AUTO = {
  tips,
  generated: new Date().toISOString(),
  recent: allDates.at(-1) || new Date().toISOString().slice(0, 10),
  site: siteCfg,
  github,
  articles, assertions, papers, notes, photos, tracks, music, friends, about, aboutEn,
  stats: {
    articles: articles.length, assertions: assertions.length, papers: papers.length, notes: notes.length,
    photos: photos.length, tracks: tracks.length, friends: friends.length,
  },
};

const payload = JSON.stringify(AUTO, null, 1).replace(/</g, '\\u003c').replace(/\u2028|\u2029/g, (c) => (c === '\u2028' ? '\\u2028' : '\\u2029'));
await mkdir(ROOT, { recursive: true });
const autoFile = path.join(ROOT, 'content.auto.js');
const nextAuto = `/* 自动生成，请勿手改：由 tools/build-content.mjs 扫描 content/ 与 assets/ 产出。 */\nwindow.AUTO = ${payload};\n`;
// 除了 generated 时间戳没有任何变化时保持原文件：否则每次构建（尤其是每天定时的 stats 任务）都会产生无意义的 diff 与提交
const stripGen = (s) => {
  try { return JSON.stringify(JSON.parse(s.slice(s.indexOf('{'), s.lastIndexOf('}') + 1)), (k, v) => (k === 'generated' ? '' : v)); } catch { return ''; }
};
const prevAuto = await readFile(autoFile, 'utf8').catch(() => '');
if (prevAuto && stripGen(prevAuto) === stripGen(nextAuto)) {
  log('· content.auto.js 无实质变化，保持原文件（不动 generated 时间）');
} else {
  await writeFile(autoFile, nextAuto, 'utf8');
}

/* 订阅源 */
const feedItems = [
  ...articles.map((a) => ({ title: a.title, date: a.date, summary: a.summary, link: siteCfg.url + pathOf('articles', a.id) })),
  ...assertions.map((a) => ({ title: a.title || firstLine(a.body) || a.date, date: a.date, summary: a.body.slice(0, 200), link: siteCfg.url + pathOf('assertions', a.id) })),
  ...papers.map((p) => ({ title: p.title, date: p.date, summary: p.abstract, link: siteCfg.url + pathOf('papers', p.id) })),
].sort((a, b) => String(b.date).localeCompare(String(a.date))).slice(0, 40);
const xml = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c]));
const stamp = (d) => {
  const t = new Date(`${normDate(d) || '1970-01-01'}T00:00:00+08:00`);
  return (Number.isNaN(t.getTime()) ? new Date() : t).toISOString();   // 日期再离谱也不中断构建
};
const rss = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel>
<title>${xml(siteCfg.name)}</title><link>${xml(siteCfg.url)}</link>
<description>${xml(siteCfg.name)} 的文字与记录</description>
<lastBuildDate>${stamp(AUTO.recent)}</lastBuildDate>
${feedItems.map((i) => `<item><title>${xml(i.title)}</title><link>${xml(i.link)}</link><guid>${xml(i.link)}</guid><pubDate>${stamp(i.date)}</pubDate><description>${xml((i.summary || '').slice(0, 300))}</description></item>`).join('\n')}
</channel></rss>
`;
const atom = `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
<title>${xml(siteCfg.name)}</title><link href="${xml(siteCfg.url)}/"/><id>${xml(siteCfg.url)}/</id>
<updated>${stamp(AUTO.recent)}</updated>
${feedItems.map((i) => `<entry><title>${xml(i.title)}</title><link href="${xml(i.link)}"/><id>${xml(i.link)}</id><updated>${stamp(i.date)}</updated><summary>${xml((i.summary || '').slice(0, 300))}</summary></entry>`).join('\n')}
</feed>
`;
await writeFile(path.join(ROOT, 'feed.xml'), rss, 'utf8');
await writeFile(path.join(ROOT, 'atom.xml'), atom, 'utf8');

/* ------------------------------------------------- 预渲染：给文字类内容一个真实路径
   为什么：哈希路由（#articles/x）爬虫不认、每篇没有自己的分享卡片，访问统计也会全记在 / 上。
   做法：拿 index.html 当模板，整段替换 <!-- build:head:start -->…<!-- build:head:end --> 之间的
        头部（标题 / description / canonical / og / twitter）与该页正文，输出到
        articles/<id>/index.html（断言、学术、笔记同理）；相对引用改成 ../../，
        于是 http 与本机 file:// 双击都能打开。站内交互仍由 app.js 接管，URL 不跳转。
*/
if (!globalThis.Render) {
  try { await import(new URL('../render.js', import.meta.url).href); } catch { /* 渲染器加载失败就用纯文本兜底 */ }
}
const Render = globalThis.Render;
const HEAD_BLOCK = /<!-- build:head:start[\s\S]*?<!-- build:head:end -->/;

/* 静态资源版本戳
   GitHub Pages 给根目录文件的是 Cache-Control: max-age=600 —— 改了 app.js / content.auto.js 之后，
   浏览器按 F5 在 10 分钟内仍可能照用旧缓存，表现成「推了但站点没变」。
   这里按文件内容给 index.html 里的本地 js/css 打 ?v=<sha1 前 8 位>：内容一变 URL 就变，浏览器必取新的；
   内容没变则一个字不动，不产生无谓 diff。预渲染壳页复用同一份 template，也会带上同样的戳。 */
async function stampAssetUrls(html) {
  const re = /((?:src|href)\s*=\s*["'])((?!https?:|\/\/|data:)[^"'?#]+\.(?:js|css))(\?v=[0-9a-f]+)?(["'])/gi;
  const targets = new Set();
  for (const m of html.matchAll(re)) targets.add(m[2]);
  const hashes = new Map();
  for (const rel of targets) {
    try {
      hashes.set(rel, createHash('sha1').update(await readFile(path.join(ROOT, rel))).digest('hex').slice(0, 8));
    } catch { /* 引用了不存在的文件：交给 check.mjs 去报，这里不拦 */ }
  }
  return html.replace(re, (all, pre, rel, _old, post) => (hashes.has(rel) ? `${pre}${rel}?v=${hashes.get(rel)}${post}` : all));
}

const indexFile = path.join(ROOT, 'index.html');
const indexRaw = await readFile(indexFile, 'utf8');
const indexHtml = await stampAssetUrls(indexRaw);
if (indexHtml !== indexRaw) {
  await writeFile(indexFile, indexHtml, 'utf8');
  log('✅ index.html 静态资源版本戳已刷新（?v=内容哈希）');
}
/* 首页专属区块：<!-- home-only:start -->…<!-- home-only:end -->
   以 index.html 当模板生成子页时整段剔掉。首页上的一次性 / 季节性改动（例如 11.11 的灰度悼念，
   由 tools/memorial.mjs 写入）不能跟着模板漏进每一个子页面。 */
const HOME_ONLY_BLOCK = /[ \t]*<!-- home-only:start[^>]*-->[\s\S]*?<!-- home-only:end[^>]*-->[ \t]*\r?\n?/g;
const template = indexHtml.replace(HOME_ONLY_BLOCK, '');
if (/home-only:start/.test(template)) log('⚠️  index.html 的 home-only 区块没闭合（缺 home-only:end），子页可能会带上首页专属内容。');
if (!HEAD_BLOCK.test(template)) log('⚠️  index.html 里找不到 build:head 标记：预渲染页会沿用整站卡片。');

async function writeShell(kindKey, it) {
  const urlPath = pathOf(kindKey, it.id);
  const title = String(it.title || firstLine(it.body) || it.id).slice(0, 80);
  const desc = String(it.summary || it.abstract || firstLine(it.body) || '').replace(/\s+/g, ' ').slice(0, 160);
  const abs = siteCfg.url + urlPath;
  const head = `<!-- build:head:start（由 tools/build-content.mjs 为预渲染页生成，勿手改） -->
<meta name="description" content="${xml(desc)}">
<title>${xml(title)} · x1shang</title>
<link rel="canonical" href="${xml(abs)}">
<meta property="og:type" content="article">
<meta property="og:site_name" content="x1shang">
<meta property="og:locale" content="zh_CN">
<meta property="og:title" content="${xml(title)}">
<meta property="og:description" content="${xml(desc)}">
<meta property="og:url" content="${xml(abs)}">
<meta property="og:image" content="${xml(siteCfg.url)}/assets/og-cover.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="article:published_time" content="${xml(it.date)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${xml(title)}">
<meta name="twitter:description" content="${xml(desc)}">
<meta name="twitter:image" content="${xml(siteCfg.url)}/assets/og-cover.jpg">
<!-- build:head:end -->`;
  /* 笔记正文：md 关掉 raw HTML（陌生投稿不能走白名单清洗）、tex 走结构转换、其余原样 <pre>。
     普通文章 / 论文仍走 renderFile，行为不变。 */
  const bodyHtml = Render
    ? (kindKey === 'notes' ? Render.renderNote({ format: it.format, body: it.body }) : Render.renderFile({ format: it.format, body: it.body }))
    : `<pre>${xml(it.body)}</pre>`;
  const byline = kindKey === 'notes' && it.nickname
    ? `<p class="byline">投稿：${xml(it.nickname)}${it.owner ? ' · <span class="badge owner" title="站长发布">站长</span>' : ''}${it.updated ? ` · 更新于 ${xml(it.updated)}` : ''}${it.ext ? ` · ${xml(String(it.ext).toUpperCase())}` : ''}</p>`
    : '';
  const isAssertion = kindKey === 'assertions' && Render;
  const meta = isAssertion ? Render.assertionMeta(it) : '';
  const next = isAssertion && assertionsById.get(it.supersededBy);
  const revision = next ? Render.assertionRevision(next, `assertions/${encodeURIComponent(next.id)}/`) : '';
  const titleAttr = it.titleColor === 'red' ? ' class="assertion-red"' : '';
  const main = `<article class="prose" data-prerendered="${xml(urlPath)}">${it.title ? `<h1${titleAttr}>${xml(it.title)}</h1>` : ''}${byline}${meta}${bodyHtml}${revision}</article>`;
  // 内容可能包含 $& 等字符，让 replace 按字面插入生成的 HTML。
  let html = template.replace(HEAD_BLOCK, () => head);
  html = html.replace('<body>', '<body class="reading">');
  html = html.replace('<main id="main" tabindex="-1"></main>', () => `<main id="main" tabindex="-1">${main}</main>`);
  // 子目录页面：相对引用补上 ../../，这样 http 与 file:// 都能找到站点根目录的资源
  // `[^"<>]` 是防呆：正文里被转义成文本的 `&lt;iframe src="…"&gt;` 不能让这条正则跨过标签边界去改写
  html = html.replace(/(\s(?:src|href)=")(?!https?:|data:|mailto:|tel:|javascript:|#|\/\/|\/)([^"<>]*)(")/g, '$1../../$2$3');
  const dir = path.join(ROOT, URL_KIND[kindKey], it.id);
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, 'index.html'), html, 'utf8');
  return { urlPath, lastmod: it.date, kindKey };
}

// 每次重建都先清空这三棵生成目录，避免删掉的文章留下僵尸页
for (const dir of Object.values(URL_KIND)) await rm(path.join(ROOT, dir), { recursive: true, force: true });
const shells = [];
for (const [kindKey, list] of [['articles', articles], ['assertions', assertions], ['papers', papers], ['notes', notes]]) {
  for (const it of list) shells.push(await writeShell(kindKey, it));
}

/* sitemap：首页 + 全部预渲染页（自动生成，别手改） */
const sitemapUrls = [
  { loc: `${siteCfg.url}/`, lastmod: AUTO.recent, changefreq: 'weekly', priority: '1.0' },
  ...shells.map((s) => ({ loc: siteCfg.url + s.urlPath, lastmod: s.lastmod, changefreq: 'monthly', priority: s.kindKey === 'assertions' ? '0.6' : s.kindKey === 'notes' ? '0.7' : '0.8' })),
];
await writeFile(path.join(ROOT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<!-- 自动生成，请勿手改：由 tools/build-content.mjs 扫描 content/ 产出。 -->
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemapUrls.map((u) => `  <url>\n    <loc>${xml(u.loc)}</loc>\n    <lastmod>${xml(u.lastmod)}</lastmod>\n    <changefreq>${u.changefreq}</changefreq>\n    <priority>${u.priority}</priority>\n  </url>`).join('\n')}
</urlset>
`, 'utf8');

log(`✅ content.auto.js：文章 ${articles.length} · 断言 ${assertions.length} · 学术 ${papers.length} · 笔记 ${notes.length} · 摄影 ${photos.length} · 音乐 ${tracks.length} · 友链 ${friends.length}` +
  (about ? ' · 关于页来自 content/about.md' : '') + `（最近更新 ${AUTO.recent}）`);
log(`✅ 预渲染 ${shells.length} 个真实路径页（articles/ · assertions/ · academic/ · notes/）+ sitemap.xml（${sitemapUrls.length} 条）` +
  (Render ? '' : '（⚠️ 渲染器没加载上，正文以纯文本兜底）'));
