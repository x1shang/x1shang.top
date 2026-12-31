# tools/ — 站点的工具与一次性脚本

这些脚本 2026-10-11 之前散落在工作区根目录的 `tools/` 里，**不在任何 git 仓库里**（坏了没法回退）。
现在工具随 `x1shang` 仓库维护。

> 说明：其中几个脚本操作的是**另一个仓库**（工作区里的导航页 `../site`，部署在独立域名）。
> 之所以放在这儿，是因为工作区只有一个"运维仓库"，而 x1shang 就是它；每个脚本的默认路径都写死在
> 脚本里（用 `import.meta.url` / `$PSScriptRoot` 推），在哪里 clone 都能跑，必要时用 `SITE_DIR` 覆盖。

## 常用（长期有效）

| 脚本 | 作用 | 跑法 |
| --- | --- | --- |
| `serve.mjs` | 本地预览个人站：监听 `content/` `inbox/photos/` `assets/music/`，拖文件进去即重建并刷新 | `npm run serve` |
| `build-content.mjs` | 生成内容包 `content.auto.js` + `feed.xml` + `atom.xml` | `npm run build` / `npm run text` |
| `build-photos.py` | 照片流水线（Pillow）：EXIF 摆正、剥元数据、缩到 2000px、转 WebP + 缩略图 | `npm run photos` |
| `check.mjs` | 个人站自检：语法 / 内容包 / 页面引用 / 订阅源 / 纯静态性 / OG / robots / sitemap / stats | `npm run check` |
| `fetch-stats.mjs` | 抓访客量写 `stats.json`（关于页最下方那张图的数据源） | `npm run stats`（需 `GOATCOUNTER_SITE`，见脚本头注释） |
| `fetch-repos.mjs` | 抓 GitHub 公开仓库数写 `github.json`（关于页计数卡片；数字不变时不动文件） | `npm run repos`（可选 `GITHUB_TOKEN` 提高 API 配额） |
| `fetch-netease.mjs` | 网易云可用性每日同步与缓存：读取 `content/music.json`，公开无登录批量检测 VIP / 版权 / 外链直链 / 试听截断，按需补抓歌词与封面并写入 `tools/netease-cache.json`（绝不修改 `content/music.json`）；网络异常或半数失败时保留旧状态 | `npm run netease`（全量同步）、`npm run music:check`（`--dry` 仅检查不落盘）、或 `node tools/fetch-netease.mjs <ID>` |
| `import-netease-list.mjs` | 批量导入：把一份 `- [x] 歌名 歌手` 的 markdown 歌单清单，逐行匹配网易云 → 探测有没有直链 → 生成 `assets/music/*.md`（先 `--dry` 看匹配结果）。**推荐配 `--playlist <歌单ID>`**：先拉歌单再本地比对，精确且不受限流；不带则退回逐行搜索（网易云限流很凶）。带断点缓存 | `node tools/import-netease-list.mjs "<清单.md>" --playlist 6804342424 --dry` |
| `check-site.mjs` | 导航站静态检查：全部 Git 可见页面、本地资源和脚本语法 | `npm run check:site`，或传 `--root <站点>` 与单页路径 |
| `check-layout.mjs` | 导航页磁贴排版校验（无重叠 / 不越界 / 铺满），支持 DOM 文件或标准输入 | `node tools/check-layout.mjs dump.html` |
| `shot.mjs` | 浏览器验收：亮暗主题各测桌面 1440 px、移动 390 px，检查整页溢出与本地资源失败；导航首页另查磁贴 | `npm run shot -- --site nav --out ../previews` |
| `build-index.mjs` | 扫目录生成导航页的 `site/all.html` 清单页（**不会**动手写的 `index.html`） | `npm run index` |
| `memorial.mjs` | 11.11 悼念模式开关：首页灰度 + hero 标语换成「谨致哀思，永怀不忘」，只往 `index.html` 插入/删除一段 `home-only` 区块（子页由 `build-content.mjs` 剔除，不受影响），幂等可重跑。线上由 `.github/workflows/memorial-1111.yml` 在北京时间 11.11 00:00 / 23:59 自动开关 | `npm run memorial`（按北京时间自动判断）/ `node tools/memorial.mjs --state on\|off` |
| `deploy-x1shang.ps1` | 个人站一键：重建 → 提交 → 推送（走本地代理 127.0.0.1:10809） | `npm run deploy` |
| `stat-worker/` | **自建统计的后端**（Phase 2）：一个 Cloudflare Worker（`/s.js` `/c` `/api/stats` `/api/export`）+ D1 表结构 + wrangler 配置。部署与验收步骤见它自己的 `README.md` | `cd tools/stat-worker; npx wrangler@latest deploy` |

## 一次性 / 应急（已用过，留着以备重来）

| 脚本 | 什么时候用 |
| --- | --- |
| `gh-pages-setup.cjs` | 通过 API 开 Pages / 绑自定义域名（`GH_TOKEN=... node tools/gh-pages-setup.cjs`） |
| `enable-https.cjs` | 轮询**某个** Pages 仓库的自定义域名证书、就绪后自动勾 Enforce HTTPS（`GH_TOKEN=... node tools/enable-https.cjs`；换目标：`$env:REPO='navigation-page'; $env:DOMAIN='navi.x1shang.top'; node tools/enable-https.cjs`）。**证书现在是 GitHub 自动签发 + 手动勾选，一般用不到它；真要它出手时它还在** |
| `recreate-pages.cjs` | **证书一直不签发的重锤**（health 全绿但 `https_certificate` 为 null 的卡死态）：用 API 删掉并重建 Pages 站点，逼 GitHub 重走「绑域名 → 申请证书」。⚠️ **站点会短暂下线 1~5 分钟**，所以按 ①`enable-https.cjs` 挂着等 ②去 Settings → Pages 点开一次 ③还不行再跑它 的顺序用。`$env:REPO='navigation-page'; $env:DOMAIN='navi.x1shang.top'; GH_TOKEN=…; node tools/recreate-pages.cjs`（2026-10-12 从工作区根目录那个不在版本管理里的 `tools/` 收编进来，顺手改成可换仓库） |
| `dns-overseas-check.cjs` | 从"境外视角"（走本地代理 + DoT）查 `x1shang.top` / `www` 的解析，排查"只有境内能解析"这类线路问题 |

## 约定

- `shot` 默认从本机启动 Edge，使用现有 Playwright 或 `../.qa/node_modules/playwright-core`。其他现有环境可设 `PLAYWRIGHT_MODULE`、`--channel` 或 `--browser`。默认截图写临时目录，外部资源被拦截，命令不触发内容构建。

- 新脚本丢进这个目录，并在上表登记；能挂到 `package.json` scripts 的就挂上。
- **不要**把一次性脚本、临时文件放回工作区根目录（根目录只留 `INDEX.md` / `todo.md` / `DEPLOY.md` 和站点目录）。
