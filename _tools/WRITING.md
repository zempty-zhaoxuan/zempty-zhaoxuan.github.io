# zempty 笔记 · 日常发文指南

在仓库根目录打开终端。日常建稿用本机 Ruby，无需启动网站或安装 Jekyll。先看 [README 中的栏目规则与完整示例](../README.md)。

## 先选内容类型

普通文章和有阅读顺序的专题使用下面的「普通文章建稿」。**财商系统课**使用独立命令。

```sh
./create_blog_post.sh --list
./create_blog_post.sh --finance next "家庭资产负债表"
```

`next` 选择第一个空位，也可以写明确课号，如 `--finance 2`。文件放在 `_finance/l002.md`，保留 `layout: finance` 和整数 `lesson_no: 2`。阶段、模块和课号显示由[课程表](../_data/finance_map.json)与文件名确定。课程用 `summary` 和 `topics` 填写摘要与搜索词，按需修改难度、课型和时长。正文直接写 Markdown。写完运行 `./create_blog_post.sh --check _finance/l002.md` 查看归类，文件名替换成实际路径，然后执行第 4 节的检查。

## 1　普通文章建稿

```sh
./create_blog_post.sh "Java 线程池原理详解"
```

按提示选择文章短名、标签、主题、专题和一句话摘要。示例中短名可填 `java-thread-pools`，标签填 `Java, 高并发`，主题按回车采用推荐的“开发”，专题留空。输出路径类似 `_posts/2026-12-12-java-thread-pools.md`，发布地址为 `/java-thread-pools/`。

- 短名允许小写英文字母、数字和连字符。中文默认使用 ICU 拼音，系统未安装 `uconv` 时保留可用的 ASCII 片段并以短哈希补足。短名与日期无关，换日期也不能占用另一篇文章的地址。表情、引号和中文可保留在标题里。
- `./create_blog_post.sh --list` 查看主题、专题和常用标签。`--help` 查看全部选项。标签可以用中英文逗号或顿号分开。脚本会统一大小写和同义词，自动去重。
- 建稿只写入工作区。模板位于 `_posts`，未完成时不要把它推到发布分支。脚本不会提交、推送或发布。

如果已想好各字段，可以一次性创建。示例为一篇新稿，实际日期默认取运行当天。

```sh
./create_blog_post.sh --non-interactive \
  --slug git-bisect-guide --tags "Git,工作流" --series git \
  --excerpt "从一个能复现的错误出发，用 git bisect 找到引入问题的提交。" \
  "用 Git bisect 定位引入错误的提交"
```

可用 `-d 2026-12-12` 指定日期。非交互模式下省略的摘要和标签要在写作时填好。显式 `--topic development` 可以覆盖标签推断。

## 2　写文章

```yaml
---
layout: post
title: "Java 线程池原理详解"
date: "2026-12-12"
tags: [Java, 高并发]
excerpt: "通过一个阻塞队列已满的例子，说明线程池何时扩容、何时拒绝任务。"
toc: true
comments: true
author: zempty
---
```

写一段引言，随后保留 `<!-- more -->`。页面模板已经提供主标题。正文从 `##` 开始，`###` 写小节。开启目录且有至少两个二级或三级标题时会显示目录。代码围栏写明语言。图片用可公开的 HTTPS 地址或 `/images/…`，不要使用本机路径。发布后修改标题时，保留文件名和旧章节 ID，避免读者的书签、外部链接与评论失效。

## 3　安排展示位置

**首页、归档与搜索自动收录。** 首页按发布日期倒序分页，最新一篇作为主打。每篇文章只有一个主题，可用多个标签，专题按阅读顺序另排。

**封面可选。** 默认使用标题和摘要。想加照片时，把图片放进 `images/`，在文章头填写 `cover_image: example.jpg`，文件名换成你的图片。它会显示在正文顶部和首页主打区。也可在摄影文章头填写 `illustration: landscape`，这幅青绿山水只在该文成为首页主打时显示。两项都填时，首页优先显示插画，正文仍显示照片。之后发文无需手动撤下上一张封面。

| 想写什么 | 推荐标签 | 需要手动覆盖时填 |
| --- | --- | --- |
| 题解、数据结构 | LeetCode、二分查找、Java | `topic: algorithm` |
| Java、后端与排错 | Java、Spring、高并发 | `topic: development` |
| Git、编辑器与 AI 工具 | Git、IDE、Claude | `topic: tools` |
| 学习、生活与读书 | 随笔、学习、生活 | `topic: essays` |

建议使用 2–5 个具体标签。完整规则在 [分类配置](../_data/catalog.yml)。未指定 `topic` 时，先将旧标签转成标准名称，再按 `rules` 从上到下取第一个匹配项。例子中 `Java` 与 `IDE` 同时出现会推荐“工具”，如果内容讲的是单元测试失败原因，在文章头补上 `topic: development` 即可。没有匹配时检查会提示补填。财商系统课继续放在 `_finance`，不参加普通文章归类。

**专题按需加入。** `--series git` 或 `--series binary-search` 会把新文章路径追加到配置中对应的 `paths` 末尾。建稿后可在配置中移动该行来调整顺序，文章文件保持不动。旧文加入专题时手动添加完整源路径，每篇只能出现在一个专题中。标签“二分查找”可用于所有相关文章，专题只选适合连续阅读的内容。新建专题时还要复制一份 `series/git/index.html` 到新目录并修改 `series_id`、`title`。专题配置与文章一起提交。

## 4　发布前检查

```sh
./create_blog_post.sh --check
./check_blog.sh
git status --short
```

第一条检查文章和课程的元数据、正文、归类、文件名、课号区间及专题引用。也可在 `--check` 后加带引号的单篇路径查看实际归类。第二条在临时目录构建 Pages 版本，首次会安装独立依赖。它还会核对分页、阅读时长、书签、主题、旧标签、锚点、站内链接、图片、专题上下篇、全文索引、订阅、课程模块和前后课。外部网站的可用性需单独确认。

提交前只选本次文章、关联图片和变动的专题配置。仓库的 [自动检查](../.github/workflows/content-check.yml) 在拉取请求和推送到 master 时运行，不改变原有 Pages 部署方式。要在发布前确认，应先在本地运行完整检查或等拉取请求检查通过。

## 5　改版后可选的阅读测试

修改样式后先运行 `./compile_sass.sh`。本地有 Node.js、`playwright-core` 和 Chromium 时，可以运行 `./check_blog.sh --browser`。测试在临时构建上检查手机菜单、目录跳转、字号记忆、代码复制、搜索、书签增删以及禁用脚本或浏览器存储时的表现。可用 `CHROMIUM_PATH` 指向已有的浏览器可执行文件。日常写文章只需第 4 节的检查。
