// 导航站上线前检查。单页模式支持 node tools/check-site.mjs --root <站点> <页面>。
import { execFileSync, spawnSync } from 'node:child_process';
import { readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { fileURLToPath } from 'node:url';
import { Script } from 'node:vm';
import { htmlTags } from './html-tags.mjs';

const defaultSite = fileURLToPath(new URL('../../site/', import.meta.url));
const origin = 'https://navi.x1shang.top';
const scriptTypes = /^(?:application|text)\/(?:java|ecma)script$/i;

function git(directory, ...args) {
  return execFileSync('git', ['-C', directory, ...args], {
    encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'],
  });
}

function fileExists(file) {
  try { return statSync(file, { throwIfNoEntry: false })?.isFile() ?? false; }
  catch (error) {
    if (error.code === 'ENOTDIR') return false;
    throw error;
  }
}

function srcsetUrls(value) {
  const urls = [];
  const candidates = /[^\s,][^\s]*/g;
  for (let candidate; (candidate = candidates.exec(value));) {
    urls.push(candidate[0].replace(/,+$/, ''));
    if (!candidate[0].endsWith(',')) {
      const comma = value.indexOf(',', candidates.lastIndex);
      candidates.lastIndex = comma === -1 ? value.length : comma + 1;
    }
  }
  return urls;
}

function checkScript(source, type) {
  if (type === 'module') {
    const result = spawnSync(process.execPath, ['--check', '--input-type=module'], {
      input: source, encoding: 'utf8',
    });
    if (result.error) return result.error.message;
    if (result.status !== 0) {
      return result.stderr.match(/^SyntaxError: .+$/m)?.[0] ?? '模块语法检查失败';
    }
    return '';
  }
  try {
    new Script(source);
    return '';
  } catch (error) {
    return error.message;
  }
}

function checkSite(site, pages) {
  let problems = 0;
  let linkCount = 0;
  let scriptCount = 0;
  const compiled = new Set();
  const report = (page, message) => {
    problems++;
    console.error('  ✗ ' + page + ' · ' + message);
  };
  for (const page of pages) {
    const file = path.resolve(site, page);
    if (!fileExists(file)) {
      report(page, '找不到页面');
      continue;
    }
    const html = readFileSync(file, 'utf8');
    const urlPath = page.split(/[/\\]/).map(encodeURIComponent).join('/');
    const pageUrl = new URL('/' + urlPath, origin);
    const refs = new Set();
    let inline = 0;

    function resolveReference(ref) {
      if (!ref.trim() || ref.trimStart().startsWith('#')) return;
      try {
        const url = new URL(ref, pageUrl);
        if (!['https:', 'http:'].includes(url.protocol) || url.host !== pageUrl.host) return;
        const pathname = decodeURIComponent(url.pathname);
        const target = path.resolve(site, '.' + pathname);
        const relative = path.relative(site, target);
        const inside = relative !== '..' && !relative.startsWith('..' + path.sep) && !path.isAbsolute(relative);
        const index = path.join(target, 'index.html');
        let found;
        if (inside) {
          if (!pathname.endsWith('/') && fileExists(target)) found = target;
          else if (fileExists(index)) found = index;
        }
        if (!refs.has(ref)) {
          refs.add(ref);
          linkCount++;
          if (!found) report(page, '找不到本地引用 ' + ref);
        }
        return found;
      } catch {
        if (!refs.has(ref)) {
          refs.add(ref);
          report(page, '路径格式错误 ' + ref);
        }
      }
    }

    for (const tag of htmlTags(html)) {
      const { name, attrs, closed, contentStart, contentEnd } = tag;
      for (const attribute of ['href', 'src', 'poster']) {
        if (attrs.has(attribute)) resolveReference(attrs.get(attribute));
      }
      for (const url of srcsetUrls(attrs.get('srcset') ?? '')) resolveReference(url);
      if (name !== 'script') continue;
      if (!closed) {
        report(page, '缺少 </script>');
        continue;
      }
      const type = (attrs.get('type') ?? '').split(';')[0].trim().toLowerCase();
      if (type && type !== 'module' && !scriptTypes.test(type)) continue;
      if (attrs.has('src')) {
        const source = resolveReference(attrs.get('src'));
        if (!source) continue;
        const key = type + ' ' + source;
        if (compiled.has(key)) continue;
        compiled.add(key);
        const error = checkScript(readFileSync(source, 'utf8'), type);
        scriptCount++;
        if (error) report(page, attrs.get('src') + ' · ' + error);
      } else {
        inline++;
        const error = checkScript(html.slice(contentStart, contentEnd), type);
        scriptCount++;
        if (error) report(page, '内联脚本 ' + inline + ' · ' + error);
      }
    }
  }
  console.log('导航站 · ' + pages.length + ' 页 · ' + linkCount + ' 个本地引用 · ' + scriptCount + ' 个脚本');
  console.log(problems ? '检查失败，共 ' + problems + ' 处问题' : '检查通过');
  return problems ? 1 : 0;
}

function main() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: { root: { type: 'string' }, help: { type: 'boolean', short: 'h' } },
  });
  if (values.help) {
    console.log('用法：node tools/check-site.mjs [--root <站点根目录>] [页面]');
    return 0;
  }
  if (positionals.length > 1) throw new Error('单页模式只接受一个页面');
  const page = positionals.length ? path.resolve(positionals[0]) : null;
  let site = values.root ?? process.env.SITE_DIR;
  if (!site && page) {
    try { site = git(path.dirname(page), 'rev-parse', '--show-toplevel').trim(); }
    catch { site = path.dirname(page); }
  }
  site = path.resolve(site ?? defaultSite);
  const relative = page && path.relative(site, page);
  if (relative && (relative === '..' || relative.startsWith('..' + path.sep) || path.isAbsolute(relative))) {
    throw new Error('页面不在指定站点根目录内');
  }
  const pages = page ? [relative] : [...new Set(git(site, 'ls-files', '-z', '--cached', '--others',
    '--exclude-standard', '--', ':(icase)*.html', ':(icase)*.htm').split('\0').filter(Boolean))];
  if (!pages.length) throw new Error('没有可检查的 HTML 文件');
  return checkSite(site, pages);
}

try {
  process.exitCode = main();
} catch (error) {
  console.error('检查失败：' + (error.stderr?.trim() || error.message));
  process.exitCode = 1;
}
