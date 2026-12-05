import { execFileSync } from 'node:child_process';
import { mkdir, mkdtemp, readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const blog = fileURLToPath(new URL('../', import.meta.url));
const workspace = path.dirname(path.resolve(blog));
const previewOrigin = 'https://preview.invalid';
const contentTypes = {
  '.html': 'text/html; charset=utf-8', '.htm': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json',
  '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.webp': 'image/webp',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.pdf': 'application/pdf',
  '.avif': 'image/avif', '.xml': 'application/xml', '.glb': 'model/gltf-binary',
};

function loadChromium() {
  const override = process.env.PLAYWRIGHT_MODULE;
  const candidates = override ? [path.resolve(override)] : [
    'playwright', 'playwright-core', path.join(workspace, '.qa', 'node_modules', 'playwright-core'),
  ];
  for (const candidate of candidates) {
    let resolved;
    try { resolved = require.resolve(candidate); }
    catch (error) {
      if (error.code !== 'MODULE_NOT_FOUND') throw error;
      continue;
    }
    const { chromium } = require(resolved);
    if (chromium) return chromium;
  }
  throw new Error('找不到 Playwright。已有模块可通过 PLAYWRIGHT_MODULE 指定。');
}

function workspaceFiles(root) {
  return new Set(execFileSync('git', ['-C', root, 'ls-files', '-z', '--cached', '--others', '--exclude-standard'],
    { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).split('\0').filter(Boolean));
}

async function servePreview(route, root, files) {
  const request = route.request();
  const url = new URL(request.url());
  if (url.origin !== previewOrigin || !['GET', 'HEAD'].includes(request.method())) return route.abort();

  let file = decodeURIComponent(url.pathname).slice(1);
  if (!file || file.endsWith('/')) file += 'index.html';
  if (!files.has(file) && files.has(file + '/index.html')) {
    url.pathname += '/';
    return route.fulfill({ status: 301, headers: { location: url.href } });
  }
  const type = contentTypes[path.extname(file).toLowerCase()] ?? 'application/octet-stream';
  if (!files.has(file)) return route.fulfill({ status: 404, body: 'Missing preview file' });
  try {
    const body = await readFile(path.join(root, file));
    return route.fulfill({ status: 200, contentType: type, body: request.method() === 'HEAD' ? undefined : body });
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    return route.fulfill({ status: 404, body: 'Missing preview file' });
  }
}

async function capture(browser, { root, files, site, url, out, theme, viewport, noJs }) {
  const mobile = viewport.width === 390;
  const context = await browser.newContext({
    viewport, isMobile: mobile, hasTouch: mobile, colorScheme: theme,
    reducedMotion: 'reduce', javaScriptEnabled: !noJs, serviceWorkers: 'block',
  });
  const errors = [];
  try {
    await context.route('**/*', (route) => servePreview(route, root, files));
    const page = await context.newPage();
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('response', (response) => {
      const target = new URL(response.url());
      if (target.origin === previewOrigin && response.status() >= 400) {
        errors.push(response.status() + ' ' + target.pathname);
      }
    });
    await page.goto(url.href, { waitUntil: 'load', timeout: 15000 });
    const file = path.join(out, site + '-' + theme + '-' + viewport.width + '.png');
    await page.screenshot({ path: file, animations: 'disabled', timeout: 10000 });
    const { client, scroll } = await page.evaluate(() => ({
      client: document.documentElement.clientWidth,
      scroll: document.documentElement.scrollWidth,
    }));
    console.log(theme + ' ' + viewport.width + 'px · ' + scroll + '/' + client + 'px · ' + file);
    if (scroll > viewport.width + 1) errors.push('整页横向溢出至 ' + scroll + 'px');
    if (site === 'nav' && url.pathname === '/' && !noJs) {
      try {
        const report = execFileSync(process.execPath, [fileURLToPath(new URL('check-layout.mjs', import.meta.url))], {
          encoding: 'utf8', input: await page.content(), stdio: ['pipe', 'pipe', 'pipe'],
        });
        console.log(report.split('\n').filter((line) => /自报网格|无重叠/.test(line)).join('\n'));
      } catch (error) {
        errors.push((error.stdout || error.message).trim());
      }
    }
    for (const error of errors) console.error('  ✗ ' + error);
    return errors.length === 0;
  } finally {
    await context.close();
  }
}

async function main() {
  const { values } = parseArgs({
    options: {
      help: { type: 'boolean', short: 'h' }, site: { type: 'string', default: 'blog' },
      route: { type: 'string', default: '/' }, root: { type: 'string' }, out: { type: 'string' },
      theme: { type: 'string', default: 'both' }, channel: { type: 'string', default: 'msedge' },
      browser: { type: 'string' }, 'no-js': { type: 'boolean' },
    },
  });
  if (values.help) {
    console.log([
      'npm run shot -- [--site blog|nav] [--route /路径/#锚点]',
      '  [--theme both|light|dark] [--out <目录>] [--root <站点根目录>]',
      '  [--channel msedge|chrome] [--browser <可执行文件>] [--no-js]',
      '截图包含 1440px 与 390px。默认使用已安装的 Edge，屏蔽外部请求，输出到临时目录。',
    ].join('\n'));
    return 0;
  }
  const { site, theme } = values;
  if (!['blog', 'nav'].includes(site)) throw new Error('--site 只接受 blog 或 nav');
  if (!['both', 'light', 'dark'].includes(theme)) throw new Error('--theme 只接受 both、light 或 dark');
  const url = new URL(values.route, previewOrigin);
  if (url.origin !== previewOrigin) throw new Error('--route 只接受站内路径');
  const root = path.resolve(values.root ?? (site === 'blog' ? blog : path.join(workspace, 'site')));
  const files = workspaceFiles(root);
  const parent = path.resolve(values.out ?? tmpdir());
  await mkdir(parent, { recursive: true });
  const out = await mkdtemp(path.join(parent, site + '-shot-'));
  const browser = await loadChromium().launch({
    headless: true, chromiumSandbox: true,
    ...(values.browser ? { executablePath: path.resolve(values.browser) } : { channel: values.channel }),
  });
  try {
    let passed = true;
    for (const colorScheme of theme === 'both' ? ['light', 'dark'] : [theme]) {
      for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
        const result = await capture(browser, { root, files, site, url, out, theme: colorScheme, viewport, noJs: values['no-js'] });
        if (!result) passed = false;
      }
    }
    return passed ? 0 : 1;
  } finally {
    await browser.close();
  }
}

try {
  process.exitCode = await main();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
