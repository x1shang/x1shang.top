#!/usr/bin/env node
/**
 * tools/fetch-netease.mjs — 网易云曲目可用性检测与元数据缓存（纯静态构建期 / 每日工作流）
 *
 * 设计要点：
 *   1. 数据分离：绝不修改人工维护的 content/music.json，所有自动更新的 VIP / 可播放状态、
 *      专辑、封面、歌词均保存在 tools/netease-cache.json。
 *   2. 每日 --vip-only 只读歌曲详情，仅隐藏明确转为 VIP 的在播网易云曲目。
 *   3. 手动全量检测与本地首次建档：不依赖账号登录或私人 Cookie，不绕过付费与版权限制。
 *      - 批量调用 music.163.com/api/song/detail/?ids=[...] 获取 fee / status / copyright / 封面 / 时长
 *      - 对非 VIP、有版权曲目探测 music.163.com/song/media/outer/url?id=<ID>.mp3（redirect: manual）
 *        并对跳转后的 CDN 地址做 HEAD 校验，识别 404 失效、非音频响应及仅能试听的短片段。
 *      - 歌词仅对可播放且尚未缓存歌词的曲目按需抓取，避免每日重复请求。
 *   4. 手动全量检测的容错与限流保护：
 *      - 分批请求 + 节流间隔 + 遇到 405/406/429/5xx 指数退避重试。
 *      - 单曲检测因网络或接口故障失败时，严格保留上一次有效状态（不误隐藏）。
 *      - 若半数以上曲目检测失败（熔断保护），放弃覆写缓存并输出告警日志。
 *
 * 用法：
 *   node tools/fetch-netease.mjs --vip-only [--dry]
 *   node tools/fetch-netease.mjs --sync [--dry] [--refresh-lyrics] [--min-interval 18]
 *   node tools/fetch-netease.mjs 1809646618 3361076230 [--refresh]
 *   node tools/fetch-netease.mjs --all --refresh
 * 环境变量：
 *   NETEASE_SKIP=1         完全离线（只读缓存，不发请求）
 *   NETEASE_TIMEOUT=8000   单次请求超时毫秒数
 *   GITHUB_STEP_SUMMARY    在 GitHub Actions 中自动写入本次同步摘要
 */
import { readFile, writeFile, appendFile, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';

const HERE = path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
const ROOT = path.resolve(path.join(HERE, '..'));
export const CACHE_FILE = path.join(HERE, 'netease-cache.json');
export const CATALOG_FILE = path.join(ROOT, 'content/music.json');

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Safari/537.36';
const HEADERS = { 'User-Agent': UA, Referer: 'https://music.163.com/' };
const DEFAULT_TIMEOUT = Number(process.env.NETEASE_TIMEOUT || 10000);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** 播放地址：网易云公开外链（302 → CDN 直链，浏览器自动升级 http→https）。 */
export const outerUrl = (id) => `https://music.163.com/song/media/outer/url?id=${encodeURIComponent(String(id).trim())}.mp3`;

/** 合法网易云歌曲 ID：4 位及以上纯数字 */
export const isSongId = (v) => /^\d{4,}$/.test(String(v ?? '').trim());

/** 归一化缓存结构（兼容旧版 v1 格式） */
export function normalizeCache(raw) {
  const songs = raw && typeof raw === 'object' && raw.songs && typeof raw.songs === 'object' ? raw.songs : {};
  return {
    version: 2,
    updatedAt: String((raw && raw.updatedAt) || ''),
    lastSyncAt: String((raw && raw.lastSyncAt) || ''),
    songs,
  };
}

export async function readCache(file = CACHE_FILE) {
  try {
    return normalizeCache(JSON.parse(await readFile(file, 'utf8')));
  } catch {
    return normalizeCache(null);
  }
}

/** 从 content/music.json 提取全部音频条目（含多乐章作品的子乐章） */
export function flattenCatalogItems(catalog) {
  const items = [];
  for (const work of (catalog && catalog.tracks) || []) {
    if (Array.isArray(work.movements) && work.movements.length > 0) {
      for (const mv of work.movements) {
        items.push({ ...mv, _workId: work.id, _workTitle: work.title, _isMovement: true });
      }
    } else {
      items.push({ ...work, _workId: work.id, _workTitle: work.title, _isMovement: false });
    }
  }
  return items;
}

/** 扫描曲库（优先 content/music.json，兼容旧 assets/music/*.md），返回需检测的网易云 ID 及本地音频统计 */
export async function scanCatalogMusic({ catalogFile = CATALOG_FILE, root = ROOT, remoteOnly = false } = {}) {
  if (existsSync(catalogFile)) {
    const catalog = JSON.parse(await readFile(catalogFile, 'utf8'));
    const items = flattenCatalogItems(catalog);
    const neteaseIds = [];
    const seen = new Set();
    const titleById = new Map();
    const localStats = { total: 0, available: 0, privateHidden: 0, missing: [] };
    let cloudOnlySkipped = 0;

    for (const item of items) {
      if (remoteOnly && (item.excluded === true || item.localFile)) continue;
      const nid = String(item.neteaseId ?? (isSongId(item.id) ? item.id : '')).trim();
      if (item.localFile) {
        localStats.total++;
        const relPath = item.localFile.startsWith('assets/music/') ? item.localFile : `assets/music/${item.localFile}`;
        const exists = existsSync(path.join(root, relPath));
        if (!exists) localStats.missing.push({ id: item.id, title: item.title, file: relPath });
        else if (item.localPublic === false || item.excluded === true) localStats.privateHidden++;
        else localStats.available++;
      }
      if (item.cloudOnly === true) {
        cloudOnlySkipped++;
        continue;
      }
      if (isSongId(nid) && !seen.has(nid)) {
        seen.add(nid);
        neteaseIds.push(nid);
        titleById.set(nid, item.title || item._workTitle || nid);
      }
    }
    return { neteaseIds, titleById, localStats, cloudOnlySkipped, totalItems: items.length };
  }

  // 兼容兜底：扫描旧版 assets/music/*.md
  const legacyIds = await scanNeteaseIds(path.join(root, 'assets/music'));
  return {
    neteaseIds: legacyIds,
    titleById: new Map(),
    localStats: { total: 0, available: 0, privateHidden: 0, missing: [] },
    cloudOnlySkipped: 0,
    totalItems: legacyIds.length,
  };
}

/** 兼容旧函数名：返回曲库内所有需检测的网易云 ID */
export async function scanNeteaseIds(dir = path.join(ROOT, 'assets/music')) {
  if (existsSync(CATALOG_FILE)) {
    const { neteaseIds } = await scanCatalogMusic();
    return neteaseIds;
  }
  const out = new Set();
  const walk = async (d) => {
    let entries = [];
    try { entries = await readdir(d, { withFileTypes: true }); } catch { return; }
    for (const e of entries) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) { await walk(p); continue; }
      if (!/\.(md|json|txt)$/i.test(e.name)) continue;
      let text = '';
      try { text = await readFile(p, 'utf8'); } catch { continue; }
      for (const m of text.matchAll(/^\s*netease\s*:\s*["']?(\d{4,})["']?\s*$/gim)) out.add(m[1]);
      if (/\.json$/i.test(e.name)) {
        try { const j = JSON.parse(text); if (isSongId(j.netease)) out.add(String(j.netease).trim()); } catch { /* 忽略 */ }
      }
    }
  };
  await walk(dir);
  return [...out];
}

/** 带退避的请求封装：区分可重试故障（405/406/429/5xx/超时） */
async function fetchWithRetry(url, init, { fetchFn = globalThis.fetch, tries = 3, baseDelay = 1200, timeout = DEFAULT_TIMEOUT } = {}) {
  let lastErr = null;
  for (let attempt = 0; attempt < tries; attempt++) {
    try {
      const res = await fetchFn(url, { ...init, signal: AbortSignal.timeout(timeout) });
      if (res.status === 429 || res.status === 405 || res.status === 406 || res.status >= 500) {
        lastErr = new Error(`HTTP ${res.status}`);
        if (attempt < tries - 1) {
          await sleep(baseDelay * (2 ** attempt) + Math.round(Math.random() * 400));
          continue;
        }
        throw lastErr;
      }
      return res;
    } catch (err) {
      lastErr = err;
      if (attempt < tries - 1) {
        await sleep(baseDelay * (2 ** attempt) + Math.round(Math.random() * 400));
        continue;
      }
      throw lastErr;
    }
  }
  throw lastErr || new Error('unknown fetch failure');
}

/**
 * 判断音频字节长度是否疑似“仅能试听”（如 30 秒片段）。
 * 正常完整 128kbps MP3 约 16 KB/s；64kbps 约 8 KB/s。
 * 若曲目已知时长 >= 60s，但文件体积 < 650 KB 且等效码率 < 48 kbps，则判为仅试听。
 */
export function isLikelyTrialClip(contentLength, durationMs) {
  const bytes = Number(contentLength);
  const durMs = Number(durationMs);
  if (!Number.isFinite(bytes) || bytes <= 0 || !Number.isFinite(durMs) || durMs < 60000) return false;
  const effectiveBps = (bytes * 8) / (durMs / 1000);
  return bytes < 650000 && effectiveBps < 48000;
}

/** 从 Content-Range（bytes 0-0/4819949）或 Content-Length 解析总字节数 */
function parseTotalBytes(headers) {
  const cr = headers.get('content-range') || '';
  const m = cr.match(/\/(\d+)\s*$/);
  if (m) return Number(m[1]);
  const cl = headers.get('content-length');
  return cl ? Number(cl) : 0;
}

/**
 * 探测一首歌对普通访客是否真的有可完整播放的直链：
 * 返回 { ok: true, playable, trialOnly, reason, contentLength? }
 * 或网络/接口异常时返回 { ok: false, error }（由调用方保留上次有效状态）。
 */
export async function probePlayableDetailed(id, durationMs = 0, { fetchFn = globalThis.fetch, timeout = DEFAULT_TIMEOUT, verifyHead = true } = {}) {
  try {
    const r = await fetchWithRetry(outerUrl(id), { headers: HEADERS, redirect: 'manual' }, { fetchFn, tries: 3, baseDelay: 1000, timeout });
    if (r.status === 200) {
      const ct = r.headers.get('content-type') || '';
      if (!/audio|octet-stream/i.test(ct)) return { ok: true, playable: false, trialOnly: false, reason: 'non_audio' };
      const len = parseTotalBytes(r.headers);
      if (isLikelyTrialClip(len, durationMs)) return { ok: true, playable: false, trialOnly: true, reason: 'trial_only', contentLength: len };
      return { ok: true, playable: true, trialOnly: false, reason: 'ok', contentLength: len };
    }
    if (r.status >= 300 && r.status < 400) {
      const loc = r.headers.get('location') || '';
      if (!loc || /\/404(\?|$)/.test(loc)) {
        return { ok: true, playable: false, trialOnly: false, reason: 'outer_404' };
      }
      if (!verifyHead) return { ok: true, playable: true, trialOnly: false, reason: 'ok' };
      // 校验跳转后的 CDN 资源是否真的返回完整音频（非 403/404/HTML/30秒试听片段）
      try {
        let hr = await fetchWithRetry(loc, { method: 'HEAD', headers: HEADERS, redirect: 'follow' }, { fetchFn, tries: 2, baseDelay: 800, timeout });
        if (hr.status === 405) {
          hr = await fetchWithRetry(loc, { method: 'GET', headers: { ...HEADERS, Range: 'bytes=0-0' }, redirect: 'follow' }, { fetchFn, tries: 2, baseDelay: 800, timeout });
        }
        if (hr.status === 403 || hr.status === 404 || hr.status === 410) {
          return { ok: true, playable: false, trialOnly: false, reason: `cdn_${hr.status}` };
        }
        if (hr.status !== 200 && hr.status !== 206) {
          return { ok: false, error: `CDN HTTP ${hr.status}` };
        }
        const ct = hr.headers.get('content-type') || '';
        if (ct && !/audio|octet-stream/i.test(ct)) {
          return { ok: true, playable: false, trialOnly: false, reason: 'cdn_non_audio' };
        }
        const len = parseTotalBytes(hr.headers);
        if (isLikelyTrialClip(len, durationMs)) {
          return { ok: true, playable: false, trialOnly: true, reason: 'trial_only', contentLength: len };
        }
        return { ok: true, playable: true, trialOnly: false, reason: 'ok', contentLength: len };
      } catch (headErr) {
        return { ok: false, error: `CDN 校验失败: ${(headErr && headErr.message) || String(headErr)}` };
      }
    }
    if (r.status === 404 || r.status === 410) {
      return { ok: true, playable: false, trialOnly: false, reason: `outer_${r.status}` };
    }
    return { ok: false, error: `outer HTTP ${r.status}` };
  } catch (err) {
    return { ok: false, error: (err && err.message) || String(err) };
  }
}

/** 兼容旧签名：true / false / null */
export async function probePlayable(id, opts = {}) {
  const res = await probePlayableDetailed(id, 0, opts);
  return res.ok ? res.playable : null;
}

const detailUrl = (ids) => `https://music.163.com/api/song/detail/?ids=[${ids.join(',')}]`;

/** 每日任务仅允许已可播的外链曲目转为 VIP。未知、缺失和失败均不写入缓存。 */
export async function hideNewVipTracks({
  catalogFile = CATALOG_FILE, cacheFile = CACHE_FILE, fetchFn = globalThis.fetch,
  batchDelayMs = 750, timeout = DEFAULT_TIMEOUT, write = true,
} = {}) {
  if (process.env.NETEASE_SKIP) return [];
  const { neteaseIds } = await scanCatalogMusic({ catalogFile, remoteOnly: true });
  const cache = await readCache(cacheFile);
  const ids = neteaseIds.filter((id) => {
    const s = cache.songs[id];
    return s?.playable === true && !s.vip && !s.trialOnly && (s.fee === 0 || s.fee === 8);
  });
  const hidden = [];
  const now = new Date().toISOString();
  for (let i = 0; i < ids.length; i += 30) {
    if (i && batchDelayMs > 0) await sleep(batchDelayMs);
    const batch = ids.slice(i, i + 30);
    let data;
    try {
      const res = await fetchFn(detailUrl(batch), {
        headers: HEADERS, redirect: 'error', signal: AbortSignal.timeout(timeout),
      });
      if (res.status !== 200) continue;
      data = await res.json();
    } catch {
      continue;
    }
    if (data?.code !== 200 || !Array.isArray(data.songs)) continue;
    for (const id of batch) {
      const matches = data.songs.filter((s) =>
        s?.id === id || (Number.isSafeInteger(s?.id) && String(s.id) === id));
      if (matches.length !== 1 || matches[0].fee !== 1) continue;
      cache.songs[id] = {
        ...cache.songs[id], fee: 1, vip: true, playable: false, reason: 'vip',
        checkedAt: now, lastSuccessAt: now, lastError: '',
      };
      hidden.push(id);
    }
  }
  if (write && hidden.length) {
    cache.updatedAt = now;
    await writeFile(cacheFile, JSON.stringify(cache, null, 1) + '\n', 'utf8');
  }
  return hidden;
}

/** 批量拉取网易云公开歌曲详情（每次最多 batchSize 首），单批失败自动降级或记录失败 */
export async function fetchSongDetailsBatch(ids, { fetchFn = globalThis.fetch, batchSize = 30, batchDelayMs = 750, timeout = DEFAULT_TIMEOUT } = {}) {
  const songsById = new Map();
  const notFoundIds = new Set();
  const failedErrors = new Map();

  for (let i = 0; i < ids.length; i += batchSize) {
    if (i > 0 && batchDelayMs > 0) await sleep(batchDelayMs);
    const batch = ids.slice(i, i + batchSize);
    const url = detailUrl(batch);
    try {
      const res = await fetchWithRetry(url, { headers: HEADERS }, { fetchFn, tries: 3, baseDelay: 1500, timeout });
      if (!res.ok) throw new Error(`song/detail HTTP ${res.status}`);
      const text = await res.text();
      if (/操作频繁|"code"\s*:\s*40[56]/.test(text)) throw new Error('RATE_LIMIT');
      const data = JSON.parse(text);
      if (data && typeof data.code === 'number' && data.code !== 200) {
        throw new Error(`song/detail code ${data.code}`);
      }
      const returned = new Map();
      for (const s of (data && data.songs) || []) {
        if (s && s.id != null) returned.set(String(s.id), s);
      }
      for (const id of batch) {
        const s = returned.get(id);
        if (!s) {
          notFoundIds.add(id);
          continue;
        }
        const artists = (s.artists || s.ar || []).map((a) => a && a.name).filter(Boolean);
        songsById.set(id, {
          title: String(s.name || '').trim(),
          artist: artists.join(' / '),
          album: String((s.album && s.album.name) || (s.al && s.al.name) || ''),
          cover: String((s.album && s.album.picUrl) || (s.al && s.al.picUrl) || ''),
          durationMs: Number(s.duration ?? s.dt ?? 0) || 0,
          fee: Number(s.fee ?? -1),
          status: Number(s.status ?? 0),
          noCopyright: Boolean(s.noCopyrightRcmd),
        });
      }
    } catch (err) {
      const msg = (err && err.message) || String(err);
      for (const id of batch) failedErrors.set(id, msg);
    }
  }
  return { songsById, notFoundIds, failedErrors };
}

/** 抓取单首歌词（可选；失败返回 null，不阻断主流程） */
async function fetchLyric(id, { fetchFn = globalThis.fetch, timeout = DEFAULT_TIMEOUT } = {}) {
  try {
    const res = await fetchWithRetry(
      `https://music.163.com/api/song/lyric?id=${encodeURIComponent(id)}&lv=-1&kv=-1&tv=-1`,
      { headers: HEADERS },
      { fetchFn, tries: 2, baseDelay: 1000, timeout },
    );
    if (!res.ok) return null;
    const j = await res.json();
    return String((j && j.lrc && j.lrc.lyric) || '').slice(0, 40000);
  } catch {
    return null;
  }
}

/** 比较两份 cache.songs 是否有除检查时间戳之外的实质变化 */
function hasSubstantiveChanges(prevSongs, nextSongs) {
  const keysA = Object.keys(prevSongs).sort();
  const keysB = Object.keys(nextSongs).sort();
  if (keysA.length !== keysB.length) return true;
  const fields = ['title', 'artist', 'album', 'cover', 'durationMs', 'lrc', 'lrcFetched', 'fee', 'status', 'vip', 'trialOnly', 'playable', 'reason'];
  for (let i = 0; i < keysA.length; i++) {
    if (keysA[i] !== keysB[i]) return true;
    const a = prevSongs[keysA[i]] || {};
    const b = nextSongs[keysB[i]] || {};
    for (const f of fields) {
      if (a[f] !== b[f]) return true;
    }
  }
  return false;
}

/**
 * 同步并检测一组网易云曲目（每日工作流与构建期共用核心）：
 *   - refreshAll: true 时重检全部目标 ID；false 时仅抓取缓存中尚未记录或未检测过的 ID
 *   - 容错：单曲失败保留旧状态；超过 circuitBreakerRatio 失败则整批熔断不覆写
 */
export async function syncNeteaseIds(ids, {
  refreshAll = true,
  refreshLyrics = false,
  cacheFile = CACHE_FILE,
  titleById = new Map(),
  localStats = null,
  cloudOnlySkipped = 0,
  write = true,
  forceWrite = false,
  log = () => {},
  fetchFn = globalThis.fetch,
  batchSize = 30,
  batchDelayMs = 750,
  probeDelayMs = 260,
  lyricDelayMs = 300,
  timeout = DEFAULT_TIMEOUT,
  verifyHead = true,
  circuitBreakerRatio = 0.5,
} = {}) {
  const cache = await readCache(cacheFile);
  const prevSongs = JSON.parse(JSON.stringify(cache.songs || {}));
  const list = [...new Set((ids || []).map((v) => String(v).trim()).filter(isSongId))];
  const todo = refreshAll
    ? list
    : list.filter((id) => !cache.songs[id] || typeof cache.songs[id].playable !== 'boolean');

  const report = {
    checkedAt: new Date().toISOString(),
    totalRegisteredNetease: list.length,
    checkedTargetCount: todo.length,
    cloudOnlySkipped,
    localStats,
    beforePlayable: list.filter((id) => cache.songs[id] && cache.songs[id].playable === true).length,
    afterPlayable: 0,
    newlyPlayable: [],
    newlyUnavailable: [],
    statusChanged: [],
    failed: [],
    lyricsFetched: 0,
    abortedByCircuitBreaker: false,
    cacheUpdated: false,
  };

  if (!todo.length || process.env.NETEASE_SKIP) {
    if (todo.length && process.env.NETEASE_SKIP) {
      log(`☁️  网易云：NETEASE_SKIP=1，跳过联网检测（${todo.length} 首待检，沿用现有缓存）。`);
    }
    report.afterPlayable = list.filter((id) => cache.songs[id] && cache.songs[id].playable === true).length;
    const songs = new Map();
    for (const id of list) if (cache.songs[id]) songs.set(id, cache.songs[id]);
    return { songs, cache, report };
  }

  log(`☁️  网易云：开始检测 ${todo.length} 首曲目（批量详情 + 外链可用性探测）…`);
  const { songsById, notFoundIds, failedErrors } = await fetchSongDetailsBatch(todo, {
    fetchFn, batchSize, batchDelayMs, timeout,
  });

  const nextSongs = JSON.parse(JSON.stringify(prevSongs));
  const now = new Date().toISOString();
  const needProbe = [];

  for (const id of todo) {
    const prev = prevSongs[id] || null;
    if (failedErrors.has(id)) {
      const errMsg = failedErrors.get(id);
      report.failed.push({ id, title: titleById.get(id) || (prev && prev.title) || id, stage: 'detail', error: errMsg });
      if (prev) nextSongs[id] = { ...prev, lastError: errMsg };
      continue;
    }

    if (notFoundIds.has(id)) {
      nextSongs[id] = {
        ...(prev || {}),
        title: (prev && prev.title) || titleById.get(id) || '',
        artist: (prev && prev.artist) || '',
        album: (prev && prev.album) || '',
        cover: (prev && prev.cover) || '',
        durationMs: (prev && prev.durationMs) || 0,
        lrc: (prev && prev.lrc) || '',
        lrcFetched: Boolean(prev && prev.lrcFetched),
        fee: -1,
        status: -1,
        vip: false,
        trialOnly: false,
        playable: false,
        reason: 'not_found',
        checkedAt: now,
        lastSuccessAt: now,
        lastError: '',
      };
      continue;
    }

    const detail = songsById.get(id);
    const fee = detail.fee;
    const status = detail.status;
    const baseEntry = {
      ...(prev || {}),
      title: detail.title || (prev && prev.title) || titleById.get(id) || '',
      artist: detail.artist || (prev && prev.artist) || '',
      album: detail.album || (prev && prev.album) || '',
      cover: detail.cover || (prev && prev.cover) || '',
      durationMs: detail.durationMs || (prev && prev.durationMs) || 0,
      lrc: (prev && prev.lrc) || '',
      lrcFetched: Boolean(prev && prev.lrcFetched),
      fee,
      status,
      checkedAt: now,
      lastSuccessAt: now,
      lastError: '',
    };

    if (fee === 1) {
      nextSongs[id] = { ...baseEntry, vip: true, trialOnly: false, playable: false, reason: 'vip' };
    } else if (fee === 4) {
      nextSongs[id] = { ...baseEntry, vip: true, trialOnly: false, playable: false, reason: 'paid_album' };
    } else if (status < 0 || detail.noCopyright) {
      nextSongs[id] = { ...baseEntry, vip: false, trialOnly: false, playable: false, reason: 'no_copyright' };
    } else {
      // fee === 0 或 fee === 8 且有版权 → 进一步探测普通访客外链是否真的可完整播放
      nextSongs[id] = baseEntry;
      needProbe.push({ id, durationMs: baseEntry.durationMs });
    }
  }

  log(`   · 详情阶段完成：成功 ${todo.length - failedErrors.size}/${todo.length}，待探测直链 ${needProbe.length} 首`);

  for (let i = 0; i < needProbe.length; i++) {
    if (i > 0 && probeDelayMs > 0) await sleep(probeDelayMs);
    const { id, durationMs } = needProbe[i];
    const prev = prevSongs[id] || null;
    const probe = await probePlayableDetailed(id, durationMs, { fetchFn, timeout, verifyHead });
    if (!probe.ok) {
      report.failed.push({ id, title: titleById.get(id) || nextSongs[id].title || id, stage: 'probe', error: probe.error });
      // 保留上次有效可播放状态，绝不因网络故障误隐藏！
      if (prev && typeof prev.playable === 'boolean') {
        nextSongs[id] = {
          ...nextSongs[id],
          vip: Boolean(prev.vip),
          trialOnly: Boolean(prev.trialOnly),
          playable: prev.playable,
          reason: prev.reason || (prev.playable ? 'ok' : 'unknown'),
          lastSuccessAt: prev.lastSuccessAt || prev.fetchedAt || '',
          lastError: probe.error,
        };
      } else {
        nextSongs[id] = {
          ...nextSongs[id],
          vip: false,
          trialOnly: false,
          playable: null,
          reason: 'probe_failed',
          lastSuccessAt: '',
          lastError: probe.error,
        };
      }
      continue;
    }

    nextSongs[id] = {
      ...nextSongs[id],
      vip: false,
      trialOnly: Boolean(probe.trialOnly),
      playable: Boolean(probe.playable),
      reason: probe.reason,
      lastSuccessAt: now,
      lastError: '',
    };
  }

  // 全局熔断：当半数以上曲目检测失败（且至少测了 5 首），说明当前环境网络受阻/被限流，整批保留旧缓存
  if (todo.length >= 5 && report.failed.length / todo.length > circuitBreakerRatio) {
    report.abortedByCircuitBreaker = true;
    report.afterPlayable = report.beforePlayable;
    log(`⚠️  熔断保护触发：${report.failed.length}/${todo.length} 首检测失败，保留上次有效缓存不覆写。`);
    const songs = new Map();
    for (const id of list) if (cache.songs[id]) songs.set(id, cache.songs[id]);
    return { songs, cache, report };
  }

  // 对可播放且尚未抓过歌词的曲目补抓歌词
  const needLyrics = todo.filter((id) => {
    const s = nextSongs[id];
    return s && s.playable === true && (refreshLyrics || !s.lrcFetched);
  });
  if (needLyrics.length) {
    log(`   · 补抓歌词：${needLyrics.length} 首…`);
    for (let i = 0; i < needLyrics.length; i++) {
      if (i > 0 && lyricDelayMs > 0) await sleep(lyricDelayMs);
      const id = needLyrics[i];
      const lrc = await fetchLyric(id, { fetchFn, timeout });
      if (lrc !== null) {
        nextSongs[id].lrc = lrc;
        nextSongs[id].lrcFetched = true;
        report.lyricsFetched++;
      }
    }
  }

  // 统计变化明细
  const failedSet = new Set(report.failed.map((f) => f.id));
  for (const id of todo) {
    if (failedSet.has(id)) continue;
    const prev = prevSongs[id];
    const next = nextSongs[id];
    if (!next) continue;
    const title = titleById.get(id) || next.title || id;
    const prevPlay = prev ? prev.playable === true : false;
    const nextPlay = next.playable === true;
    const prevReason = (prev && prev.reason) || (prev ? (prev.vip ? 'vip' : (prev.playable ? 'ok' : 'unavailable')) : 'new');
    const nextReason = next.reason || (nextPlay ? 'ok' : 'unavailable');
    if (!prevPlay && nextPlay) {
      report.newlyPlayable.push({ id, title, from: prevReason, to: nextReason });
    } else if (prevPlay && !nextPlay) {
      report.newlyUnavailable.push({ id, title, from: prevReason, to: nextReason });
    }
    if (prev && (prev.playable !== next.playable || prev.vip !== next.vip || prevReason !== nextReason)) {
      report.statusChanged.push({ id, title, from: `${prevReason}(playable=${prev.playable})`, to: `${nextReason}(playable=${next.playable})` });
    }
  }

  report.afterPlayable = list.filter((id) => nextSongs[id] && nextSongs[id].playable === true).length;

  const changed = forceWrite || hasSubstantiveChanges(prevSongs, nextSongs);
  cache.songs = nextSongs;
  if (changed) {
    cache.updatedAt = now;
    if (refreshAll) cache.lastSyncAt = now;
    if (write) {
      await writeFile(cacheFile, JSON.stringify(cache, null, 1) + '\n', 'utf8');
      report.cacheUpdated = true;
    }
  }

  const songs = new Map();
  for (const id of list) if (cache.songs[id]) songs.set(id, cache.songs[id]);
  return { songs, cache, report };
}

/** 兼容构建期按需解析（只抓缓存里缺失的 ID） */
export async function resolveNetease(ids, { refresh = false, cacheFile = CACHE_FILE, log = () => {}, write = true, fetchFn = globalThis.fetch } = {}) {
  const { songs, cache, report } = await syncNeteaseIds(ids, {
    refreshAll: refresh,
    cacheFile,
    log,
    write,
    fetchFn,
  });
  return { songs, cache, report };
}

/** 格式化清晰运行日志（同时输出到 stdout 与 GitHub Actions Job Summary） */
export function formatReportMarkdown(report) {
  const lines = [
    '### 🎵 网易云曲目可用性检测日志',
    `- 检测时间：\`${report.checkedAt}\``,
    `- 注册网易云曲目：**${report.totalRegisteredNetease}** 首（本次检测 ${report.checkedTargetCount} 首；纯个人云盘跳过 ${report.cloudOnlySkipped} 首）`,
    `- 网易云可播放：**${report.beforePlayable} → ${report.afterPlayable}** 首`,
    `- 新增可播放：**${report.newlyPlayable.length}** 首 ｜ 新增失效/变VIP：**${report.newlyUnavailable.length}** 首 ｜ 状态变化：**${report.statusChanged.length}** 首 ｜ 检测失败（已保留旧状态）：**${report.failed.length}** 首`,
  ];
  if (report.localStats) {
    lines.push(`- 本地音频：共 **${report.localStats.total}** 首，可公开播放 **${report.localStats.available}** 首${report.localStats.privateHidden ? `，隐藏 ${report.localStats.privateHidden} 首` : ''}${report.localStats.missing.length ? `，⚠️ 缺失文件 ${report.localStats.missing.length} 首` : ''}`);
  }
  if (report.lyricsFetched) lines.push(`- 补抓歌词：**${report.lyricsFetched}** 首`);
  if (report.abortedByCircuitBreaker) lines.push(`- ⚠️ **熔断保护已触发**：失败比例过高，已保留上一次有效缓存。`);
  if (report.newlyPlayable.length) {
    lines.push('', '**新增可播放**：', ...report.newlyPlayable.map((x) => `- ✅ \`${x.id}\` ${x.title}（${x.from} → ${x.to}）`));
  }
  if (report.newlyUnavailable.length) {
    lines.push('', '**新增失效 / 变 VIP**：', ...report.newlyUnavailable.map((x) => `- ⛔ \`${x.id}\` ${x.title}（${x.from} → ${x.to}）`));
  }
  if (report.failed.length) {
    lines.push('', '**检测失败（已保留旧状态）**：', ...report.failed.slice(0, 20).map((x) => `- ⚠️ \`${x.id}\` ${x.title}（${x.stage}: ${x.error}）`));
    if (report.failed.length > 20) lines.push(`- …其余 ${report.failed.length - 20} 首省略`);
  }
  if (report.localStats && report.localStats.missing.length) {
    lines.push('', '**本地音频缺失告警**：', ...report.localStats.missing.map((x) => `- ⚠️ \`${x.id}\` ${x.title} → 找不到 \`${x.file}\``));
  }
  return lines.join('\n') + '\n';
}

/* ------------------------------------------------------------------ CLI */
const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
if (isMain && process.argv.includes('--vip-only')) {
  const dry = process.argv.includes('--dry');
  const hidden = await hideNewVipTracks({ write: !dry });
  if (dry) console.log('将隐藏的 VIP 曲目 ID', hidden);
} else if (isMain) {
  const argv = process.argv.slice(2);
  const flag = (n) => argv.includes(n);
  const opt = (n, d) => { const i = argv.indexOf(n); return i >= 0 ? argv[i + 1] : d; };

  const syncMode = flag('--sync') || flag('--all');
  const refresh = flag('--refresh') || flag('--sync');
  const refreshLyrics = flag('--refresh-lyrics');
  const dry = flag('--dry');
  const minIntervalHours = Number(opt('--min-interval', 0)) || 0;
  const reportFile = opt('--report', '');

  if (minIntervalHours > 0 && !flag('--force')) {
    const existing = await readCache(CACHE_FILE);
    if (existing.lastSyncAt) {
      const elapsedHrs = (Date.now() - Date.parse(existing.lastSyncAt)) / 3600000;
      if (Number.isFinite(elapsedHrs) && elapsedHrs < minIntervalHours) {
        console.log(`☁️  网易云：距上次全量同步仅 ${elapsedHrs.toFixed(1)} 小时（< ${minIntervalHours} 小时），跳过本次检测（加 --force 可强制执行）。`);
        process.exit(0);
      }
    }
  }

  let ids = argv.filter((a) => isSongId(a));
  let titleById = new Map();
  let localStats = null;
  let cloudOnlySkipped = 0;

  if (syncMode) {
    const scanned = await scanCatalogMusic();
    ids = [...new Set([...scanned.neteaseIds, ...ids])];
    titleById = scanned.titleById;
    localStats = scanned.localStats;
    cloudOnlySkipped = scanned.cloudOnlySkipped;
  }

  if (!ids.length) {
    console.log('用法：');
    console.log('  node tools/fetch-netease.mjs --sync [--dry] [--refresh-lyrics] [--min-interval 18] [--force]');
    console.log('  node tools/fetch-netease.mjs <歌曲ID...> [--refresh]');
    process.exit(1);
  }

  const { report } = await syncNeteaseIds(ids, {
    refreshAll: refresh,
    refreshLyrics,
    titleById,
    localStats,
    cloudOnlySkipped,
    write: !dry,
    log: (m) => console.log(m),
  });

  const md = formatReportMarkdown(report);
  console.log('\n' + md);

  if (reportFile) {
    await writeFile(path.resolve(reportFile), JSON.stringify(report, null, 2) + '\n', 'utf8');
  }
  if (process.env.GITHUB_STEP_SUMMARY) {
    await appendFile(process.env.GITHUB_STEP_SUMMARY, '\n' + md + '\n', 'utf8').catch(() => {});
  }
}
