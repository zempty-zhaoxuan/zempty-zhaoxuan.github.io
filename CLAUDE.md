# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Repository Overview

Personal Chinese-language Jekyll blog ("zempty 笔记") hosted on GitHub Pages at `https://blog.zempty.sg`. Production uses GitHub Pages' Jekyll 3.10; the local `Gemfile` uses Jekyll 4.3. The site has a custom theme and covers technical writing, LeetCode solutions, tools, and personal essays.

## Key Commands

### Blog Development
- Create a post with `./create_blog_post.sh "中文标题"`. For unattended writing use `./create_blog_post.sh --non-interactive --slug short-english-slug --tags "Java,高并发" --excerpt "一句话摘要" "中文标题"`. See [the author guide](_tools/WRITING.md).
- List topics, tags, series and lesson ranges with `./create_blog_post.sh --list`. Check a file's placement with `./create_blog_post.sh --check <path>`, then run `./check_blog.sh` for a temporary Pages build.
- Create a finance lesson with `./create_blog_post.sh --finance 2 "标题"` or use `next` for the first free slot. See [the routing rules](README.md). Use the generated `_finance/lNNN.md` filename and numeric `lesson_no`. The template derives the stage and module from `_data/finance_map.json`. Use `topics` and `summary` for search.
- **Compile SASS**: `./compile_sass.sh` (compiles `style.scss` to `style.css`; uses `sass` on PATH, falls back to `npx sass`)
- **Local development**: `bundle exec jekyll serve` / `bundle exec jekyll build`

### Build & Deploy Notes
- The content-check workflow validates pull requests and pushes to master. GitHub Pages still builds the site with **Jekyll 3.10** (the `github-pages` gem). The local `Gemfile` pins Jekyll 4.3, so local 4.x builds can pass while Pages fails. Keep templates Jekyll 3.10-compatible and use only Pages-whitelisted plugins (`jekyll-paginate`, `jekyll-sitemap`, `jekyll-feed`).
- `style.scss` has no front matter, so Jekyll does not compile it. The committed `style.css` is what ships: always run `./compile_sass.sh` after editing anything in `_sass/` and commit the regenerated `style.css`.
- The CSP in `_includes/head.html` includes `upgrade-insecure-requests`, so a plain `http://127.0.0.1` preview of `_site` loads no CSS/JS in some browsers; `jekyll serve` on localhost is unaffected in most browsers, otherwise strip that directive in a throwaway copy.
- `sw.js` is a kill switch that clears caches and unregisters the old service worker. Do not reintroduce a caching worker.

### Other Utilities
- **Security check**: `./security-check.sh`

Run `ruby _tools/test_authoring.rb` for isolated CLI tests and `./check_blog.sh` to validate rendered navigation, search, anchors and course links. Use `./check_blog.sh --browser` for optional offline reading tests with Node.js, `playwright-core` and Chromium. Set `CHROMIUM_PATH` to use an existing executable.

## Architecture & Structure

### Content Organization
- **Posts**: All blog posts are in `_posts/` with naming convention `YYYY-MM-DD-title-in-lowercase.md`
- `_data/catalog.yml` controls ordered topic rules, tag aliases and reading sequences. Start with 2–5 canonical tags. An optional `topic` overrides inference. Allowed values are `algorithm`, `development`, `tools` and `essays`.
- Use `--series git` or `--series binary-search` only for a curated sequence. Review the appended source path in `_data/catalog.yml` and keep the change with the post. The finance collection lives in `_finance`.

### Theme Structure
- Layouts in `_layouts/` cover standard pages, posts, topics, series and finance lessons. Components in `_includes/` handle navigation, reading tools and post lists.
- `style.scss` imports the SCSS partials. Shared palette and typography variables live in `_sass/_tokens.scss`. Breakpoint mixins live in `_sass/_variables.scss`.
- `js/appearance.js` restores the theme and font size before first paint. Other scripts load with `defer`. Keep the course CSP and avoid analytics on course and saved pages.

### Key Features
- The search palette loads `search.json` and requests `search/sections.json` for article text and section links.
- The sticky header uses a native mobile menu. The most recent post gets the home feature. It accepts an optional `cover_image` filename under `images/` or `illustration: landscape` for a static illustration.
- Posts with `toc: true` and at least two h2/h3 headings get a linked outline. At 993px and above the outline opens beside the text. Keep the CSS breakpoint in sync with the reading scripts.
- `theme` and `zempty-font-size` store reader preferences. `js/bookmarks.js` stores only post and lesson URLs in `zempty-saved-posts-v1`. The `/saved/` page renders rows from `site.posts` and `site.finance`. Preserve existing URLs and keep exercise inputs out of storage.
- Giscus commenting system
- Google Analytics integration

### Site Config
- Permalinks use `/:title/` and pagination uses 13 posts per page at `/page:num/`.
- `excerpt_separator: <!-- more -->` marks the end of a post introduction.
- Kramdown uses GFM and Rouge highlighting, with line numbers disabled.
- `tags/index.html` and `archive/index.html` provide the tag and archive pages.

### Front Matter for ordinary posts
Use this template for files in `_posts/`. Finance lessons have a separate [template](README.md).
```yaml
---
layout: post
title: "文章标题"
date: "YYYY-MM-DD"
toc: true
excerpt: "简要摘要"
tags: [Java, 高并发]
comments: true
author: zempty
---
```

## Content Guidelines

### Blog Post Creation
- Use the `create_blog_post.sh` script to ensure proper naming and front matter
- Filename format: `_posts/YYYY-MM-DD-lowercase-english-slug.md`; avoid Chinese characters in the filename
- Confirm the excerpt and canonical tags, then put `<!-- more -->` after the introduction
- Keep generated YAML quoting intact. Preserve the filename when updating an existing article
- Reuse existing tags with consistent casing before adding new ones
- Technical posts should have detailed code examples with syntax highlighting

### LeetCode Posts
- Follow the pattern established in `.cursor/rules/leetcode.mdc`
- Provide multiple solution approaches (minimum 3)
- Include complexity analysis and execution examples
- Use Java as the primary language for implementations
- Explain the requirements, algorithm choice, and step-by-step execution; compare the solutions' time and space costs

### Styling
- Code blocks should specify language for syntax highlighting
- Use tables for step-by-step algorithm execution
- Structure: introduction → main content → conclusion
- Start main sections with level 2 headings (##)

## Development Notes

- Site uses Jekyll pagination (13 posts per page)
- JetBrains Mono for code; system sans-serif fonts for prose
- Responsive breakpoints and layout rules are in `_sass/_variables.scss` and `_sass/_layout.scss`
- Search uses `search.json` for metadata and `search/sections.json` for on-demand full text. The latter excludes finance lessons
- Analytics and commenting systems are configured in `_config.yml`
- `.claude/agents/blog-reviewer.md` provides a proofreading agent for posts
