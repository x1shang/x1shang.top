# x1shang

以雪山与云海为首页的个人空间。**纯静态**：HTML / CSS / JavaScript，没有后端、没有打包步骤、没有 npm 依赖（构建只用 Node 内置模块 + Python 的 Pillow）。

预览：[首页索引](preview-home.webp) · [简约阅读页（含 KaTeX 公式）](preview-reading.webp) · [底部命令行检索](preview-search.webp) · [摄影板块](preview-photography.webp)

下拉之后的正文区仿 [okmij.org/ftp](https://okmij.org/ftp/) 的 Index：按可用宽度自动切换 1–3 栏的均衡链接索引、字体仍是站内的 Manrope、超链接用首页照片晴空的天蓝色（`#2f6fb5`，hover `#4a90d9`）；页面底色是云的颜色（近白微灰 `#f4f5f7`，条目不再铺渐变蓝）。**呈现文本的页面（文章 / 断言 / 论文正文）走简约阅读版式**：单栏、无玻璃面板、`72ch` 行宽。

## 目录结构

```
index.html style.css app.js render.js content.js   前端（render.js = Markdown/LaTeX/HTML 渲染器）
content.auto.js    自动生成的内容包（window.AUTO），会被提交
feed.xml atom.xml  自动生成的 RSS / Atom
robots.txt sitemap.xml  给爬虫的（sitemap 由构建生成，列出首页 + 每篇文字的真实路径）
articles/ assertions/ academic/   预渲染产物：每篇文字一个真实路径的静态页（构建生成，别手改）
stats.json         访客快照：日序列（关于页那张图）+ 按页总量（文章热度）
github.json        GitHub 公开仓库数快照（关于页计数卡片；tools/fetch-repos.mjs 生成）
content/           文字投递箱：articles/ assertions/ papers/ friends/ + about.md + music.json（统一音乐曲库）
inbox/photos/      照片投递箱（gitignore，原始大图不进仓库，可建相册子目录）
assets/photos/     照片产物：压缩后的 WebP + manifest.json（提交）
assets/music/      音乐媒体资源：本地音频文件（.mp3 等）与可选同名 .lrc 歌词（曲库元数据统一维护在 content/music.json）
assets/og-cover.jpg  分享卡片封面（1200×630，别改比例）
.github/workflows/  stats.yml：每天定时刷新 stats.json、github.json 与网易云可用性缓存 tools/netease-cache.json
tools/             serve / build-content / build-photos / check / fetch-stats / fetch-repos + 运维脚本（详见 tools/README.md）
```

## 快速开始

底栏主题按钮旁的 `EN / 中` 可即时切换界面语言，选择会保存在当前浏览器。关于页分别编辑 `content/about.md` 与 `content/about.en.md`，修改后运行 `npm run text`。其他文章、标题、摘要、歌词和 `tips.json` 中的轮播文字始终保留原文；界面译文维护在 `translations.js`。

```sh
npm run serve        # 本地预览：http://127.0.0.1:8080/
                     # 监听 content/ · inbox/photos/ · assets/music/，拖文件进来即重建并自动刷新
npm run build        # 只重建：内容包 + 照片流水线
npm run check        # 自检：语法 / 内容包 / 页面引用 / 订阅源 / 纯静态性 / 分享卡片 / robots / sitemap / stats
npm run stats        # 抓访客量写 stats.json（--demo 可先看图表长什么样；需要 GOATCOUNTER_SITE）
npm run repos        # 抓 GitHub 公开仓库数写 github.json（关于页计数卡片）
npm run check:site   # 顺带给导航页仓库做上线前体检（工具全在 tools/，见 tools/README.md）
```

直接双击 `index.html` 也能看（链接与照片都走相对路径，`file://` 下正常）；想用别的静态服务器也行，`python -m http.server 8080`。

## 发布流程（完整流程就这三步）

```sh
# 1) 丢文件（工作区 → 仓库文件夹，拖进去就行）
#    content/articles|assertions|papers|friends/*.md|.html|.tex|.txt
#    inbox/photos/*.jpg        ← 原图不入库，压缩后的 WebP 进 assets/photos/
#    assets/music/*.mp3        ← 本地音频（可选同名 .lrc 当歌词），并在 content/music.json 登记
#    content/music.json        ← 统一曲库、标签树、红心、万年历、多乐章与个人思考（thoughts）
# 2) 重建
npm run build                  # = content.auto.js + feed/atom + sitemap + 预渲染页 + 照片流水线
# 3) 提交并推送（GitHub Pages 一分钟内自动刷新）
git add -A && git commit -m "更新内容" && git push
```

- 想边写边看：`npm run serve`（监听到丢文件会自动重建并刷新浏览器），它和 `npm run build` 做的事一样。
- 想一条命令走完：`npm run deploy`（= 完整重建 → 提交 → 推送到 `x1shang/x1shang.top`，走本地代理 `127.0.0.1:10809`）。
- **导航页（工作区里的另一个仓库 `site/`）不走这个流程**：手写单文件站，改完直接 `git add -A && git commit && git push`，没有构建步骤。
- **不用手动碰**这些构建产物：`content.auto.js`、`feed.xml`、`atom.xml`、`sitemap.xml`、`articles/`、`assertions/`、`academic/`、`assets/photos/`（手改会被下次 build 覆盖）。
- 访客数据（关于页的图 + 文章热度）是另一条线：`npm run stats`（或仓库 Secrets + `.github/workflows/stats.yml` 每天自动）→ 再 `npm run build` 才写进内容包。没配就是热度 0、图显示"数据还在积累"，不影响发布。

## 往里丢文件就行

| 目录 | 板块 | 扩展名 |
| --- | --- | --- |
| `content/articles/` | 文章 | `.md` `.html` `.tex` `.txt` |
| `content/assertions/` | 断言（一文件一则短句） | 同上 |
| `content/papers/` | 学术 | 同上 |
| `content/friends/` | 友链（写文件即显示） | `.md` |
| `content/about.md` | 关于页正文 | `.md` |
| `inbox/photos/` | 摄影 | jpg/png/webp/bmp/tif/avif… |
| `assets/music/` | 音乐 | mp3/wav/m4a/ogg/flac |

文件开头可写 `---` 元信息（`title` `date` `summary` `tags` `heat` `test` `draft` …），细节见 [content/README.md](content/README.md)；照片元数据见 [inbox/photos/README.md](inbox/photos/README.md)。

**排序**：先热度后时间。文章 / 断言 / 论文的热度 = **该页访客总量**（来自 `stats.json` 的 `pages` 表，构建期写进内容包的 `heat`，不联网）；照片 / 音乐 / 友链仍用 front matter 的 `heat`（照片是 sidecar 的 `heat`）。没有访客数据时热度一律 0，排序自然退化成按时间倒序。**`test: true` 的测试样例永远排在所有列表最后**（2026-10-12 起，不受热度影响）。`heat` 只用于排序，页面上不显示。

## 渲染

- `.md` → Markdown（GFM 子集：标题/列表/任务列表/表格/代码块/引用/图片/自动链接），可混写 HTML 与 `$公式$`
- `.html` → 原始 HTML（照原样渲染，但会清掉 `<script>`/`<iframe>`/`on*=` 等）
- `.tex` → LaTeX 文档：剥掉导言区，`\section`/`\textbf`/`itemize` 等转成 HTML 结构，公式交给 KaTeX
- `.txt` → 等宽纯文本，保留缩进
- 数学：KaTeX 按 **jsdelivr → unpkg → bootcdn** 依次懒加载（每个 3 秒超时，CSS 与 JS 同源），全部失败时原文仍然可见（`.math-fallback`），不会白屏

## 全站检索

底栏默认是普通搜索，灰色 `>`；直接输入关键词，↑↓ 选择、Enter 打开。检索覆盖标题、正文、摘要、标签、照片说明、音乐与友链，支持 `文章: 关键词`、`摄影: 山`、`track: 关键词` 等类型过滤，搜索地址可分享。

点击 `>` 或按 `/` 进入命令模式，此时图标变蓝。输入 `help` 查看完整帮助；`ls` / `dir` / `Get-ChildItem` 列出内容，`open 3` 按编号打开，`cd..` 返回上级，`g h` 回主页、`g a` 到文章，`find` / `grep` / `Select-String` 搜索正文。还支持 `j/k`、`gg/G`、`goto`、`random`、历史命令与 Tab 补全。Esc 依次关闭照片、收起输出、退出命令模式。

底栏的月亮 / 太阳按钮切换主题；`theme` 切换、`theme dark` / `theme light` 指定主题，`theme system` 跟随系统。主题会自动记忆。暗色首页使用 @STAR素材(CC0) 星空与低饱和蓝色雪山合成，来源见 [图片说明](assets/milky-way-source.md)。

## 音乐（统一曲库 + 每日可用性自动同步）

音乐系统采用**人工维护与自动状态分离**的纯静态架构：

- **人工维护入口（自动化永不覆写）**：`content/music.json`，统一保存曲目登记、分类标签树、红心标记、音乐万年历、多乐章结构、本地音频路径与个人思考（`thoughts`）。日常维护只需编辑该 JSON（以及向 `assets/music/` 放入本地音频/同名 `.lrc`），无需修改前端代码。
- **自动更新状态缓存**：`tools/netease-cache.json`，由 `tools/fetch-netease.mjs` 和每日工作流（`.github/workflows/stats.yml`）更新网易云 VIP 状态、外链可播放性、试听片段识别、封面与歌词快照。
- **构建产物**：运行 `npm run text` / `npm run build` 时，`tools/build-content.mjs` 合并 `content/music.json` 与 `tools/netease-cache.json` 生成 `content.auto.js`，仅向访客展示当前可完整播放的作品；VIP、无版权、失效、仅试听或未配本地文件的纯云盘曲目会自动隐藏，恢复免费后自动重新展示。

### 常见维护操作指南

#### 1. 添加一首歌曲
在 `content/music.json` 的 `tracks` 数组中新增一条记录（顺序即页面展示顺序）：

```json
{
  "id": "1809646618",
  "neteaseId": "1809646618",
  "title": "曲名",
  "artist": "歌手",
  "duration": "3:45",
  "sourceLists": ["我喜欢的音乐"],
  "heart": true,
  "tags": ["日文"],
  "localFile": null,
  "thoughts": ""
}
```

- **网易云曲目**：填好网易云歌曲 ID（链接 `song?id=` 后的数字）作为 `id` 与 `neteaseId`，`localFile` 填 `null`。保存后运行 `npm run text` 会自动抓元数据、歌词并探测是否可播（即使当前是 VIP 也可以先登记，未来转免会自动出现）。
- **本地音频**：把 `.mp3`（及可选同名 `.lrc` 歌词）放进 `assets/music/`，`localFile` 填文件名（如 `"my-song.mp3"`）。若是纯本地自传、没有网易云公开曲库条目，加 `"cloudOnly": true` 并把 `neteaseId` 设为 `null`（或保留云盘 ID）。如需临时隐藏某首本地音频，可加 `"localPublic": false` 或 `"excluded": true`。

#### 2. 添加或隐藏标签
编辑 `content/music.json` 顶部的 `tags` 数组：

```json
{ "name": "新标签", "parent": null, "visible": true }
```

- `visible: false` 会隐藏前端「分歌单」中的该标签入口，但**不会隐藏歌曲本身**。
- 当某标签下当前可播放曲目数为 0 时，前端也会自动隐藏该入口。
- 隐藏 `音乐万年历` 标签（`visible: false`）会隐藏整个「音乐万年历」页签。

#### 3. 建立嵌套歌单
通过标签对象的 `parent` 字段指定父标签名，支持任意层级嵌套：

```json
{ "name": "神椿", "parent": "日文", "visible": false },
{ "name": "花谱", "parent": "神椿", "visible": true }
```

- 点击父标签时，前端会自动汇总该标签及其全部后代标签下的歌曲并按作品 ID 去重。
- 若中间父标签设为 `visible: false`（如上例的 `神椿`），其可见子标签（`花谱`）会自动归到最近的可见祖先（`日文`）下方展示。
- 歌曲可同时挂多个标签（`"tags": ["日文", "原声带", "动画"]`），父标签也允许直接挂歌曲。

#### 4. 设置红心
将 `tracks` 中对应作品（含多乐章作品）的 `"heart"` 设为 `true`（取消则改为 `false`）。音乐页默认打开「♥ 红心歌单」。

#### 5. 添加音乐万年历条目
在 `content/music.json` 的 `calendar` 数组中追加一条引用（无需重复抄写歌手/音频信息）：

```json
{ "month": "2026-12", "id": "作品ID", "label": "展示名称（可选）" }
```

- `month` 使用 `YYYY-MM` 格式，前端按年月倒序展示并支持同月多首歌曲。
- `id` 必须对应 `tracks` 中的某个作品 ID；与其他歌单不同，万年历中因 VIP 或下架暂时不可播放的曲目不会消失，而是置灰且不可点击，顺序播放时自动跳过（其他歌单与全站搜索仍自动隐藏不可播曲目）。

#### 6. 添加个人评论（`thoughts`）
每首单曲、每个多乐章作品以及每个子乐章都预留了 `"thoughts": ""` 字段：
- 留空时页面不渲染任何额外区域；
- 填入文字（支持 `\n` 换行）后会以安全转义的纯文本展示在对应条目下方，长文本自动折叠并提供展开/收起按钮。

#### 7. 注册多乐章作品
在 `tracks` 中使用 `movements` 数组将同一演绎版本的多个乐章合并为一个作品条目：

```json
{
  "id": "dvorak-op95-karajan",
  "title": "德沃夏克第九交响曲《自新大陆》",
  "artist": "Herbert von Karajan / Berliner Philharmoniker",
  "duration": "41:54",
  "heart": true,
  "tags": ["古典、交响"],
  "thoughts": "",
  "movements": [
    { "movement": 1, "id": "33638483", "neteaseId": "33638483", "title": "I. Adagio - Allegro molto", "artist": "...", "duration": "9:21", "localFile": null, "thoughts": "" },
    { "movement": 2, "id": "33638484", "neteaseId": "33638484", "title": "II. Largo", "artist": "...", "duration": "13:10", "localFile": null, "thoughts": "" }
  ]
}
```

- `movement` 决定播放与展示顺序；不可播放的乐章会被自动跳过，时长显示为当前可播放乐章之和，全部乐章不可播时整部作品自动隐藏。
- 播放时（含随机播放与单曲循环）作品内部始终按乐章顺序连播。

#### 8. 手动运行歌曲可用性检测
```sh
npm run music:check     # 仅探测并打印新增可播放 / 失效 / 失败日志，不写缓存（--dry）
npm run netease         # 全量检测所有非云盘网易云曲目并更新 tools/netease-cache.json
npm run text            # 合并曲库与缓存重建 content.auto.js
npm run check           # 校验曲库结构、标签树、本地音频文件及全站完整性
```

离线重建（跳过所有网易云网络请求，只用现有缓存）：`NETEASE_SKIP=1 npm run text`。

#### 9. 排查自动更新失败
每日定时任务由 `.github/workflows/stats.yml` 在每天 `03:17 UTC`（及手动触发 `workflow_dispatch`）执行 `node tools/fetch-netease.mjs --sync` 与 `node tools/build-content.mjs`。排查步骤：
1. **查看 Actions 运行摘要（Job Summary）与日志**：重点看 `新增可播放`、`新增失效/变VIP`、`检测失败（已保留旧状态）` 及是否触发了**熔断保护**（超过 50% 曲目失败时脚本会自动放弃覆写缓存，避免海外 runner 遇网络故障导致大面积误隐藏）。
2. **海外机房连不上网易云或限流（HTTP 405/406/429 / 超时）**：可在本地电脑执行 `npm run netease && npm run text && npm run check` 后提交 `tools/netease-cache.json`、`content.auto.js` 与 `index.html`。
3. **单曲状态异常或试听误判**：运行 `node tools/fetch-netease.mjs <歌曲ID> --refresh` 单独查看该曲目的 `fee`、外链跳转及 `HEAD` 校验结果；确认无误后重跑 `npm run text`。
4. **工作流长时间未触发**：GitHub 会在仓库连续 60 天无新提交时暂停定时任务，在仓库 Actions 页面点击 Enable workflow 或推送一次提交即可恢复。

### 网易云接入机制说明

| 能力 | 机制 | 用途 |
| --- | --- | --- |
| 歌曲元数据与 VIP 判断 | 公开接口、无需登录：`music.163.com/api/song/detail/?ids=[...]`（批量拉取 `fee` / `status` / 封面 / 时长） | `tools/fetch-netease.mjs` |
| 歌词 | `music.163.com/api/song/lyric?id=<ID>&lv=-1&kv=-1&tv=-1`（仅对可播放且未缓存歌词的曲目按需抓取） | 同上 |
| 音频直链与试听校验 | `music.163.com/song/media/outer/url?id=<ID>.mp3`（302 到 CDN；构建期探测跳转与 CDN `HEAD` 长度，排除 404 与 30s 试听片段） | `<audio>` 直接播放，浏览器自动升级 https |

已知限制：网易云只对非 VIP / 非独家 / 有版权曲目签发完整直链；直链签名每次动态获取不缓存；海外访客或接口变动可能影响外链稳定性，若需长期稳定播放请将音频放入 `assets/music/` 并在 `content/music.json` 填写 `localFile`。

## 测试样例

测试样例已于 **2026-10-21** 全部清理，站上只剩真实内容：

- 文章 4 篇（Markdown+LaTeX+HTML 混排 / 纯 HTML / `.tex` / 纯文本）、学术 1 篇、照片 2 张已删
- `test: true` 机制保留：以后临时加样例时，仍会让该条目永远排在列表最后并显示「测试样例」角标

## 分享（国内社媒）

文章与论文的详情页**最下方**有一个「复制标题与链接」按钮：点一下把 `标题 + 换行 + 真实路径链接`
写进剪贴板（正文里那句提示写在按钮旁边），按钮短暂变成「已复制 ✓」。

- 为什么不做"分享到微博/微信"：国内平台基本不读 OG 卡片，硬跳分享页反而更麻烦；复制粘贴最通用。
- 链接用的是 `content.js` 里 `site.url` + 预渲染的真实路径（`/articles/<id>/`、`/academic/<id>/`），
  所以分享出去的是爬虫也认的地址，不是 `#` 哈希路由。
- 实现：`app.js` 的 `shareBar()` + `render()` 末尾挂载（**站内 SPA 与预渲染页都会出现**，因为预渲染页也被 `app.js` 接管）；
  复制优先用 `navigator.clipboard`（https/localhost 才有），失败退回 `textarea + execCommand`，`http` 与 `file://` 双击也能用。
- 断言（`assertions`）暂时没加，要的话在 `render()` 那一行的判断里加上 `currentPage === 'assertions'` 即可。

## 分享卡片 / 爬虫 / 访客统计（2026-10-11 加）

- **OG / Twitter Card**：写在 `index.html` 的静态 `<head>` 里（抓取方不执行 JS，靠 JS 注入没用），封面是 `assets/og-cover.jpg`（1200×630）。**每篇文章各自的卡片要等文章预渲染成真实路径** `/articles/<slug>/` 之后才能有 —— 哈希路由的 `#` 后面爬虫不看。
- **预渲染（每篇文字一个真实路径）**：每次 `npm run build` 都会重建 `articles/<id>/`、`assertions/<id>/`、`academic/<id>/` —— 拿 `index.html` 当模板，换掉 `<!-- build:head:* -->` 之间的头部（该页自己的标题 / description / canonical / OG）并把正文渲染进 `<main>`；相对引用自动补成 `../../`，所以 http 与本机双击 `file://` 都能打开。带着 JS 访问时 `app.js` 会接管同一个页面（URL 不跳转），没有 JS 或爬虫看到的则是静态正文。
- **`robots.txt` / `sitemap.xml`**：sitemap 由 `tools/build-content.mjs` 生成（首页 + 全部预渲染页），**别手改**。
- **关于页的访客统计图**：只读站内的 `stats.json`（访客的浏览器不会为这张图请求任何统计服务），数据由 `tools/fetch-stats.mjs` 从 GoatCounter 抓：

  ```sh
  $env:GOATCOUNTER_SITE='x1shang'; $env:GOATCOUNTER_TOKEN='...'; npm run stats
  node tools/fetch-stats.mjs --demo        # 没账号也想先看图表长什么样
  ```

  想长期自动刷新：把 `GOATCOUNTER_SITE` / `GOATCOUNTER_TOKEN` 加进仓库 Secrets，`.github/workflows/stats.yml` 每天跑一次并提交（GitHub 会在仓库连续 60 天无活动后暂停定时任务，随便 push 一次就恢复）。证书/token 这类要你亲自去后台做的事，记在根目录 `todo.md`。

  ⚠️ **国内网络注意**：GoatCounter 的静态资源在 `*.zgo.at` 上，而这个域在国内被 **DNS 污染**（`static.zgo.at` / `gc.zgo.at` 都解析不出来）。两个后果：
  1. 后台页面里 **Token 列的 `show` 按钮点了没反应**（那按钮靠 `static.zgo.at/backend.js`）——token 其实就写在 HTML 里：在该页按 `Ctrl+U` 查看源代码，搜 `data-show`，引号里那串就是。
  2. 官方文档给的计数脚本 `//gc.zgo.at/count.js` 在国内访客那里也加载不出来。所以本站 `index.html` 里用的是 **`//static.goatcounter.com/count.js`**（同一个脚本的可达镜像，2026-10-11 实测 200）；别再改回 `gc.zgo.at`。
- **Cloudflare Web Analytics：已删除（2026-10-12 决定）**。原来 `index.html` 末尾插着官方 beacon 但 token 一直是占位符，等于一个发无效请求的死脚本；既然 GoatCounter 已经同时管着「关于页访客图 + 文章热度」，就不再另养一套。将来想启用：CF 后台 → Web Analytics → Add a site（hostname 填 `x1shang.top`）→ 取 token，把官方 `<script src=".../beacon.min.js" data-cf-beacon='{"token":"…"}'>` 贴回 `</body>` 前即可。

- **关于页的 GitHub 仓库数**：读站内的 `github.json`（`tools/fetch-repos.mjs` 抓 GitHub 用户资料里的 `public_repos`）。`stats.yml` 每次跑完统计会顺带刷新它；数字没变就不改文件，因此不会每天白提交一次。卡片取不到数时显示「—」，不影响其他内容。
- **访客图怎么刷新**：`.github/workflows/stats.yml` 每天 03:17 UTC 用仓库 Secrets（`GOATCOUNTER_SITE` / `GOATCOUNTER_TOKEN`）跑一次
  `fetch-stats.mjs` → 重建 `content.auto.js` → 有变化才提交。**本地没 token 是刷不出来的**：
  2026-10-12 实测，不带 token 走公开计数端点会全部返回 0（还会把 `stats.json` 里已有的真实数据刷没）。
  所以 `fetch-stats.mjs` 现在有护栏：这种模式下若新数据全空而旧数据非空，**拒绝写入**并提示（真要清零加 `--force`）。

## 部署（GitHub Pages 等静态托管）

把仓库推上去即可，需要提交：`index.html` `style.css` `app.js` `render.js` `content.js` `content.auto.js` `feed.xml` `atom.xml` `robots.txt` `sitemap.xml` `stats.json` `github.json` `articles/` `assertions/` `academic/` `content/` `assets/`（含 `assets/photos/*.webp` 与 `assets/og-cover.jpg`）。`inbox/` 不提交（已在 `.gitignore`）。

- 推之前先 `npm run build`，让 `content.auto.js` 带上最新文字与照片
- 路由用 `#`，放域名根或子目录都行，不需要重写规则

## 已知边界

- 照片：GIF/多帧图只取首帧；`.heic` 需要 Pillow 带 libheif（本机无）；`.avif` 取决于 Pillow 版本；原始照片目录不进仓库，换机器要重新投递原图
- 照片的 `id` 只跟源文件路径走（稳定），产物文件名带内容哈希（缓存失效），重新编码不影响排序
- 音乐播放需要由访客点击开始；本地音频与网易云外链都是浏览器直接取，站点本身不代理任何流量。网易云只对**非 VIP / 非独家**曲目签发直链（构建期会探测并标注），且接口随时可能变
- KaTeX / Google Fonts 走 CDN，离线时分别回退到原始 TeX 文本与系统字体

### 首页与 tips

Index 各内容板块按原排序最多显示前 100 条，栏目页与全站搜索保留全部内容。动态保留最近三条。

底栏 Tips 来自根目录 `tips.json`。新增普通提示可写 `{"id":"hello","text":"你好"}`。改字或调整顺序时保留原有的唯一 `id`，浏览器按它在 `localStorage` 中记住进度。可用 `weight` 调整相对权重，`first: false` 排除首条，`format: "markdown"` 启用行内格式和公式。事件提示设置 `random: false`，规则在 `tips.js` 中处理。每 30 秒轮播，跳过最近 8 条，页面隐藏或照片弹窗打开时暂停轮播。`[]` 可暂停 Tips。修改后运行 `npm run text` 或 `npm run build`，预览服务也会监听。

音乐的同步歌词显示在当前播放歌曲下方，切歌后随之移动。
