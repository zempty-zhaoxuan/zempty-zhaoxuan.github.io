# zempty 笔记 · 发文与栏目维护

[博客首页](https://blog.zempty.sg/) · [财商系统课](https://blog.zempty.sg/finance/) · [普通文章写作指南](_tools/WRITING.md)

日常只要选对目录、填写文件顶部的 YAML 属性，再写 Markdown 正文。首页、目录、导航和书签由 Jekyll 生成。**发一篇文章或一节课，无需改 HTML、样式或手动维护链接。**

| 我要写什么 | 文件位置 | 决定展示位置的规则 |
| --- | --- | --- |
| 普通文章，如 Java 排错、投资随笔 | `_posts/YYYY-MM-DD-slug.md` | `layout: post`，用 `tags` 推断一个主题，`topic` 可覆盖 |
| Git 工作流、二分查找等有顺序的专题文章 | 仍放在 `_posts/` | 建稿时加 `--series git` 或 `--series binary-search`，保留原主题 |
| 财商系统课，如第 2 课 | `_finance/l002.md` | `layout: finance`，用整数 `lesson_no: 2` 找阶段和模块 |

举例说，给一篇普通投资随笔加 `投资` 标签，会进入「随笔」。要写财商系统课，请使用下面的课程命令。**文章的 `tags` 和课程的 `topics` 用途不同。**

## 1. 写财商课

在仓库根目录执行。第一行只查看，第二行创建课程。

```sh
./create_blog_post.sh --list
./create_blog_post.sh --finance 2 "家庭资产负债表"
```

按提示输入摘要、搜索词和阅读分钟数。课号支持 `2`、`L002`、`next` 三种写法。前两种指向同一份文件，重复创建会被拒绝。`next` 选择从 1 开始的第一个空位。按计划跳到某个模块写作时，请指定课号。

也可以用下面的非交互命令创建**同一份稿件**。两种方式选一种即可。

```sh
./create_blog_post.sh --finance L002 --non-interactive \
  --topics "家庭预算,资产负债表" --minutes 8 \
  --summary "用一张表区分可动用、可投资和受限的家庭资产。" \
  "家庭资产负债表"
```

脚本生成 `_finance/l002.md`，显示归类路径「阶段 1 → 模块 1 · 财务体检 → L002」。发布地址为 `/finance/l002/`。编辑已有课程时直接打开对应文件。**已发布的文件名和课号请保持不变**，这样读者原来的书签仍能使用。

### 可直接照写的课程文件

手写时，第一行必须是 `---`。把日期换成实际发布日期。使用小写字母 `l` 加三位数字命名文件，`lesson_no` 填不带引号、不补零的整数。

```markdown
---
layout: finance
lesson_no: 2
title: "家庭资产负债表"
date: "2026-12-12"
summary: "用一张表区分可动用、可投资和受限的家庭资产。"
topics: [财商课, 家庭预算, 资产负债表]
level: "入门"
kind: "概念课"
minutes: 8
practice: 5
---

这节课从一份家庭清单开始。

## 清单

先列出要记录的项目，再标注用途。

## 自测

哪些项目还需要补充说明？
```

| 课程属性 | 填写方式 | 用在哪里 |
| --- | --- | --- |
| `layout`、`lesson_no` | 必填，分别为 `finance` 和课程表内的整数 | 课程模板、所属模块、阅读顺序 |
| `title`、`date` | 必填，标题和 `YYYY-MM-DD` 日期 | 课程目录、搜索、稍后读 |
| `summary`、`topics` | 必填，一句话摘要和非空搜索词列表。脚本会自动加入「财商课」 | 搜索及摘要展示。搜索词不改变模块 |
| `level`、`kind` | 必填，脚本预填「入门」「概念课」，按实际内容调整 | 课程难度、课型 |
| `minutes`、`practice` | 阅读时间为正整数，默认 10。练习时间可省略，填 0 隐藏 | 阅读和动手所需分钟数 |
| `question` | 可选，一个开篇问题 | 填写后作为正文主标题，正式课名仍展示在下方 |
| `shortcuts` | 可选，章节链接列表，例如 `[{id: 清单, text: 看清单}]` | 顶部速览，`id` 要与渲染后的标题 ID 一致，不加 `#` |
| `next_preview` | 可选，下一课的文字预告 | 排在已发布课程末尾时显示。有后续课程时自动换成链接 |

**不需要写** `lesson_key`、`stage`、`module_no`、`module_title`、`slug` 或 `permalink`。脚本会拒绝这些重复字段。也不要复制普通文章的 `tags`、`topic`、`excerpt` 或 `series`。

### 选课号就能确定位置

下表是当前的课程规划，实际规则以 [课程表](_data/finance_map.json) 和 `./create_blog_post.sh --list` 为准。每个区间都包含两端。

| 阶段 | 模块 | 课号 | 内容 |
| --- | --- | --- | --- |
| 1 | 1 | L001–L008 | 财务体检 |
| 1 | 2 | L009–L016 | 安全垫与家庭保障 |
| 2 | 3 | L017–L022 | 投资核心概念 |
| 2 | 4 | L023–L034 | ETF 与 IBKR 实战 |
| 2 | 5 | L035–L044 | 资产配置与投资计划书 |
| 3 | 6 | L045–L052 | 财务自由阶段与提款 |
| 3 | 7 | L053–L060 | CPF、SRS 与新加坡税务 |
| 3 | 8 | L061–L068 | 债券、REITs 与收益资产 |
| 4 | 9 | L069–L078 | 跨境家庭与亚洲市场 |
| 4 | 10 | L079–L088 | 公司研究与估值 |
| 4 | 11 | L089–L096 | 量化验证与市场周期 |
| 4 | 12 | L097–L104 | 财务自由路线图与 IPS |

例如写 ETF 实战，可选模块 4 中未占用的课号。执行 `./create_blog_post.sh --finance 23 "认识 ETF 交易界面"` 会进入阶段 2、模块 4。即使改变标题或搜索词，位置也不会改变。

- **首页**的「财商系统课」入口更新已发布数量。课程独立于普通文章分页、归档、标签页和专题，不会占用普通文章的首页主打位。
- **课程目录**按课号排序。上一课和下一课会跨模块并跳过空位。「最新一课」指已发布的最大课号。单节课可以独立发布。
- **搜索和稍后读**自动接入。搜索使用课号、标题、摘要及搜索词，课程正文不进入全文索引。书签只存本机链接，不存试算数据。
- **正文**直接写 Markdown，模板提供标题、正文卡片和翻页。需要多个独立卡片时可参考 [第一课](_finance/l001.md) 的 `<section>` 结构。只有复用该课的双目标缺口表时，才同时写 `widget: gap` 和 `{% include finance/gap.html %}`。

## 2. 写普通文章和专题

```sh
./create_blog_post.sh "Java 线程池原理详解"
./create_blog_post.sh --series git "用 Git bisect 定位问题"
```

普通文章的最小完整示例，文件名可用 `_posts/2026-12-12-java-thread-pools.md`。

```markdown
---
layout: post
title: "Java 线程池原理详解"
date: "2026-12-12"
tags: [Java, 高并发]
excerpt: "从队列满载的例子看线程池如何处理新任务。"
toc: true
comments: true
author: zempty
---

先看一个队列满载的场景。

<!-- more -->

## 队列满载

这里写正文。
```

**归类优先级**为手动 `topic` → 规范化标签 → [分类配置](_data/catalog.yml) 中第一条命中的 `rules`。标签书写顺序不影响结果。每篇只进一个主题，可有多个标签。没有匹配时，检查会提示补填 `topic`。

| 主题 | 常用标签示例 | 明确指定 |
| --- | --- | --- |
| 算法 | LeetCode、二分查找、数据结构 | `topic: algorithm` |
| 开发 | Java、Spring、Docker | `topic: development` |
| 工具 | Git、IDE、Claude | `topic: tools` |
| 随笔 | 生活、学习、投资 | `topic: essays` |

例如 `tags: [Java, IDE]` 会命中「工具」。如果重点是后端排错，在文章头加 `topic: development` 即可。不要用 `category` 或 `categories` 代替。

首页按日期倒序，每页 13 篇，第一页首篇为主打。摘要来自 `excerpt`。封面可省略，也可填写 `cover_image: example.jpg` 并将图片放入 `images/`。摄影主打图可用 `illustration: landscape`。正文从 `##` 开始，开启 `toc` 且有至少两个二、三级标题时显示目录。

**专题需要明确阅读顺序。** `--series` 将源文件路径追加到 [分类配置](_data/catalog.yml) 的对应 `paths`。手动调整顺序只需移动该行。提交时把配置和文章一起提交。只写「Git」标签会进入主题及标签页，加入专题还需要这一步。

## 3. 写完先检查

```sh
# 查看一篇的实际归类，替换为刚写好的文件
./create_blog_post.sh --check _finance/l002.md

# 检查所有文章、课程及分类表
./create_blog_post.sh --check

# 在临时目录按 GitHub Pages 版本构建，并检查最终页面
./check_blog.sh
git status --short
```

单篇检查会输出目标主题、专题或「阶段 → 模块 → 课号」。仅建稿、尚未填正文或摘要时，检查会提示补齐。完整构建还检查目录顺序、章节锚点、前后课、搜索、稍后读以及站内链接。

| 遇到的问题 | 要改哪里 |
| --- | --- |
| 新课没有进入财商目录 | 核对 `_finance/l002.md`、`layout: finance` 和 `lesson_no: 2`。不要放到 `finance/` 或 `_posts/` |
| 课号已占用、越界或文件名不符 | 运行 `--list` 查看范围。编辑已有课就打开原文件；新课改用空位 |
| 普通文章进入错误主题 | 查看 `--check 文件路径` 的结果，补上明确的 `topic` |
| 速览点不到章节 | 核对 `shortcuts.id` 与章节 ID，运行 `./check_blog.sh` |
| 页面没有更新 | 确认文件已随 PR 合入 `master`，再看 GitHub Actions 和 Pages 构建状态 |

建稿脚本只写本地文件。未完成稿件留在工作分支。建议通过 PR 发布，先看 [自动检查](.github/workflows/content-check.yml) 结果再合并。推送到 `master` 也会触发检查，不能靠它拦住已经发生的发布。

## 4. 什么时候需要维护布局

| 变更 | 维护位置 |
| --- | --- |
| 只增加文章、课程 | 只写对应 Markdown。加入普通专题时额外提交专题配置 |
| 修改标签别名、匹配优先级 | [分类配置](_data/catalog.yml) 中的 `aliases` 和 `rules`。改完核对历史文章的归类 |
| 新增普通主题或专题 | 在分类配置中定义，再按相邻页面创建 `topics/<id>/index.html` 或 `series/<slug>/index.html` |
| 调整财商课规划 | [课程表](_data/finance_map.json) 的阶段顺序、模块编号 `num`、标题 `title` 和整数区间 `from`、`to`。模块和课号从 1 连续编号，不能重叠或留空，课号最多三位。优先追加新范围，避免改动旧课归属。同步更新上表 |
| 修改页面样式 | 维护 `_layouts/`、`_includes/`、`_sass/`。修改 Sass 后运行 `./compile_sass.sh`，一并提交 `style.css` |

建稿和单篇检查使用 Ruby，建议 Ruby 3.3。完整检查使用 Bundler 和独立的 GitHub Pages 依赖，首次运行会安装依赖。开发时可用 `bundle exec jekyll serve`。修改建稿或展示规则后运行 `ruby _tools/test_authoring.rb`，有 Node.js、Playwright Core 和 Chromium 时可再运行 `./check_blog.sh --browser`。详见[写作指南](_tools/WRITING.md)。
