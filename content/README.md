# content/ —— 往里丢文件，页面自动加载

把文本文件拖进对应子目录，保存（本地服务运行时会自动重建并刷新页面），刷新后内容就出现在索引里。
文件名建议用 `YYYY-MM-DD-英文短名.md`，日期会被自动识别。

| 目录 | 板块 | 支持的扩展名 |
| --- | --- | --- |
| `content/articles/` | 文章 | `.md` `.markdown` `.html` `.htm` `.tex` `.latex` `.txt` |
| `content/assertions/` | 断言（一个文件一则短句） | 同上 |
| `content/papers/` | 学术（论文 / 研究记录） | 同上 |
| `content/friends/` | 友链（写文件即显示） | `.md` 为主 |
| `content/about.md` | 关于页正文 | `.md` |
| `content/music.json` | 统一音乐曲库、嵌套标签树与音乐万年历（详见根目录 `README.md`「音乐」一节） | `.json` |

## 文件头（可选，但很有用）

文件开头可以写一段 `---` 包起来的元信息，用来指定标题、日期、摘要、标签、"测试样例"标记和排序权重：

```md
---
title: 标题
date: 2026-10-11
summary: 列表页显示的一句话摘要
tags: [随笔, 逆向]
heat: 3           # 笔记的可选排序权重
test: true        # 打上"测试样例"角标，方便检查完删除
draft: true       # 写了这行就完全不显示
---
```

- 文章、断言和学术的 `heat` 由构建按访问量填写，手填值会被覆盖。[文字排序](../README.md#文字排序)会用第一个标签区分主题，建议把「随笔」「月报」等主要分类放在最前面。
- 没写 `title` 时用文件名（去掉日期前缀）；没写 `date` 时用文件名里的日期，再不行用文件修改时间。
- 学术条目还支持 `authors` `venue` `url` `abstract`。
- 友链条目用 `name` `url` `description`。
- 扩展名决定渲染方式：`.md` → Markdown（可混 HTML 与 `$公式$`）、`.html` → 原始 HTML、
  `.tex` → LaTeX（自动剥掉导言区）、`.txt` → 等宽纯文本。

## 断言状态与修订

每条断言一个文件。省略或留空 `status` 默认为 `PASS`。可用值为 `PASS`、`ONHOLD`、`EXPIRED`、`FAILED`、`PENDING`、`REVISED`。

```md
---
number: 10
title: 整个18岁都是夏天
date: 2026-12-13
status: REVISED
supersededBy: end-of-youth
---
整个18岁都是夏天。36岁前都是仰起青春。
```

- 建议给 `number` 填下一个未使用的正整数以固定编号。省略时会在最大编号后按日期补号，补录旧文时自动编号可能变化。
- 修订时保留旧文件，将其标为 `REVISED`，并将 `supersededBy` 填为新断言的 `id`（默认取文件名去掉日期前缀和扩展名，如 `2026-12-13-end-of-youth.md` 对应 `end-of-youth`）。新版可继续修订。列表按编号从大到小展示，旧版正文下方的链接指向新版。
- `time` 可选，格式为 `HH:mm`。需要红色标题时填写 `titleColor: red`。

## 临时测试样例

旧样例已清理。添加临时样例时设 `test: true`，验收后删除自己新增的样例并重建。
