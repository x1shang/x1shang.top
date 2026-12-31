# x1shang 博客

这里是博客仓库。工作区里的 `../site/` 是独立的导航站仓库。

## 编辑入口

| 内容 | 从这里开始 |
| --- | --- |
| 文章、断言、学术、友链、关于页 | `content/`，字段见 [内容指南](content/README.md) |
| 摄影 | `inbox/photos/` 原图及 sidecar，见 [摄影指南](inbox/photos/README.md) |
| 音乐 | `content/music.json` 曲库配置与 `assets/music/` 音频/歌词（自动状态缓存在 `tools/netease-cache.json`） |
| 界面 | `index.html`、`style.css`、`app.js`、`render.js`、`translations.js` |
| 构建和验收 | `tools/`，入口见 [工具指南](tools/README.md) |

## 生成区与保护路径

- 通过构建更新 `content.auto.js`、`articles/`、`assertions/`、`academic/`、`notes/`、订阅源和 sitemap。
- 通过摄影流水线更新 `assets/photos/`。原图留在 `inbox/photos/`，凭据留在仓库外。
- `CNAME`、`.nojekyll` 和预渲染页的公开 URL 属于发布约定，修改时核对 Pages 和旧链接。
- 超过 500 行或 20 KiB 的文本先用 `rg -n -o` 定位，再做行数和字节数均有限的切片。生成数据和媒体默认搜索跳过，按需用明确路径和 `rg --no-ignore`。

## 按任务阅读

- 写内容和本地构建见 [README](README.md) 与 [内容指南](content/README.md)。
- 视觉变更见 [DESIGN.md](DESIGN.md)。使用实际受影响的页面验收亮暗和窄屏。
- 内容发布收尾见 [blog-release](.agents/skills/blog-release/SKILL.md)，跨站界面验收见 [site-ui-qa](.agents/skills/site-ui-qa/SKILL.md)。
- 文字或样式正常通过 `npm run text` 重建。照片变更先看目录说明，再用照片流水线。完成后运行 `npm run check`，复核差异再进入提交或发布。
