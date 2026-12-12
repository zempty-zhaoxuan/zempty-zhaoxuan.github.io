# frozen_string_literal: true
# Generates a local review snapshot from a committed tree, without checking it out.
require 'cgi'
require 'fileutils'
require 'json'
require 'nokogiri'
require 'open3'
require 'tmpdir'
require 'uri'
require 'yaml'

ROOT = File.expand_path('..', __dir__)
SRC = File.join(__dir__, 'src')
BLOG = 'https://blog.zempty.sg'
CATALOG = YAML.safe_load_file(File.join(__dir__, 'catalog.yml'))

def check(condition, message)
  abort "检查失败 · #{message}" unless condition
end

def page(dir, path)
  file = File.join(dir, URI::DEFAULT_PARSER.unescape(path), 'index.html')
  Nokogiri::HTML5(File.read(file), nil, 'UTF-8')
end

def build(ref, src, dest)
  sha, status = Open3.capture2('git', '-C', ROOT, 'rev-parse', '--verify', '--end-of-options', "#{ref}^{commit}")
  check(status.success?, "无法解析 #{ref}")
  puts "基线 #{sha.strip} · Ruby #{RUBY_VERSION}"
  result = Open3.pipeline(['git', '-C', ROOT, 'archive', sha.strip], ['tar', '-x', '-C', src])
  check(result.all?(&:success?), '读取版本失败')
  FileUtils.cp(File.join(SRC, 'probe.json'), File.join(src, 'review-probe.json'))
  FileUtils.cp(File.join(__dir__, 'catalog.yml'), File.join(src, '_data/review_catalog.yml'))
  config = YAML.safe_load_file(File.join(src, '_config.yml'), permitted_classes: [Symbol])
  # Test proposed exclusions only in the disposable copy.
  extra = File.join(src, '_review.yml')
  File.write(extra, YAML.dump('exclude' => (config.fetch('exclude', []) + ['CLAUDE.md', '*.sh']).uniq))
  env = { 'PAGES_REPO_NWO' => 'zempty-zhaoxuan/zempty-zhaoxuan.github.io', 'JEKYLL_ENV' => 'production' }
  system(env, 'bundle', 'exec', 'jekyll', 'build', '--safe', '--config', '_config.yml,_review.yml',
         '--destination', dest, chdir: src, exception: true)
  %w[feed.xml sitemap.xml search.json finance/index.html finance/l001/index.html].each do |f|
    check(File.size?(File.join(dest, f)), "缺少 #{f}")
  end
  check(Dir.glob(File.join(dest, '{*.sh,CLAUDE.md,CLAUDE,_design}')).empty?, '维护文件进入发布目录')
  probe = JSON.parse(File.read(File.join(dest, 'review-probe.json')))
  posts = probe.fetch('posts')
  pages = posts.length.fdiv(config.fetch('paginate')).ceil
  minutes = {}
  urls = (1..pages).flat_map do |n|
    html = page(dest, n == 1 ? '/' : "/page#{n}/")
    html.css('article.featured-card, article.post-card').map do |card|
      url = card.at_css('a.featured-card__link, a.post-card__link')['href']
      minutes[url] = card.at_css('.featured-card__meta, .post-card__meta').text[/(\d+) 分钟阅读/, 1]
      url
    end
  end
  check(urls == posts.map { |p| p['url'] } && urls.uniq == urls, '分页文章缺失、重复或顺序错误')
  posts.each { |p| p['listing_minutes'] = minutes.fetch(p.fetch('url')) }
  check(page(dest, '/finance/l001/').at_css('#sheet'), '试算表锚点丢失')
  puts "分页 #{pages} 页，#{urls.length} 篇。订阅源、站点地图、财商课及临时排除规则通过。"
  probe
end

def topic(record, tags)
  rules = CATALOG.fetch('topics')
  id = record['topic'] || CATALOG['overrides'][record['path']] ||
       rules.find { |r| (r['tags'] & tags).any? }&.fetch('id')
  item = rules.find { |r| r['id'] == id }
  check(item, "需要指定主题 #{record['path']}")
  check(record['group'] == id, "Liquid 归类不一致 #{record['path']}")
  item.fetch('name')
end

def article(entry, url)
  # Keep old heading IDs. The display title already comes from the layout.
  entry.css('h1').each do |h|
    if h == entry.element_children.first
      h.name = 'span'
      h.content = ''
      h['aria-hidden'] = 'true'
      h['class'] = 'legacy-heading'
    else
      h.name = 'h2'
    end
  end
  entry.css('img').each do |img|
    src = img['src'].to_s.delete_suffix('][image-3')
    if src.start_with?('file:')
      img.replace('<span class="note">原图使用本机路径，暂时无法显示。</span>')
      next
    end
    img['src'] = URI.join(BLOG + url, src).to_s
    img['loading'] = 'lazy'
    img['referrerpolicy'] = 'no-referrer'
  end
  entry.css('a[href]').each do |a|
    if a['href'] == 'http://bootstrap.properties'
      a.replace('<code>bootstrap.properties</code>')
    else
      a['href'] = URI.join(BLOG + url, a['href']).to_s
    end
  end
  entry.css('script,iframe,object,embed,style,form').remove
  entry.css('*').each do |el|
    el.attribute_nodes.each do |attr|
      attr.remove if attr.name.start_with?('on') || (%w[href src].include?(attr.name) && !attr.value.start_with?('https://'))
    end
  end
  entry.inner_html
end

def collect(probe, dest)
  index = JSON.parse(File.read(File.join(dest, 'search.json')))
  by_url = index.to_h { |x| [x.fetch('url'), x] }
  records = probe['posts']
  source = records.map { |p| p.fetch('path') }
  check(by_url.size == records.size + probe['lessons'].size && by_url.size == index.size, '搜索索引条数不匹配')
  check(source.uniq == source, '重复文章路径')
  refs = CATALOG['series'].flat_map { |s| s['paths'] }
  check(refs.uniq == refs, '专题路径重复，请明确每篇文章的主线')
  missing = (refs + CATALOG['overrides'].keys + CATALOG['remove_tags'].keys) - source
  check(missing.empty?, "无效路径 #{missing.join(', ')}")
  bodies = []
  posts = records.map do |rec|
    path, url = rec.values_at('path', 'url')
    post = by_url.fetch(url).except('content')
    doc = page(dest, url)
    entry = doc.at_css('.posts .entry')
    anchors = entry.css('h2[id],h3[id]').map { |h| h['id'] }
    sections = rec.fetch('sections')
    check(anchors == sections.map(&:first).reject(&:empty?), "章节锚点不一致 #{path}")
    if url == '/iphone/'
      hit = sections.detect { |_, text| text.include?('提高单手拍摄效率') }
      check(hit && anchors.include?(hit.first) && !by_url.fetch(url)['content'].include?('提高单手拍摄效率'), '正文后段定位失败')
    end
    bodies << article(entry, url)
    minutes = doc.at_css('.post-meta').text.match(/(\d+) 分钟阅读/)[1].to_i
    check(minutes.to_s == rec['listing_minutes'], "首页和正文时长不一致 #{path}")
    tags = post['tags'] - CATALOG['remove_tags'].fetch(path, [])
    canonical = tags.map { |t| CATALOG['aliases'].fetch(t, t) }.uniq
    check(rec.fetch('labels') == canonical, "Liquid 标签不一致 #{path}")
    post.merge('tags' => tags, 'tags2' => canonical, 'minutes' => minutes, 'intro' => rec['intro'],
               'label' => post['title'], 'group' => topic(rec, tags))
  end
  routes = CATALOG['series'].map do |s|
    s.except('paths').merge('ids' => s['paths'].map { |path| source.index(path) })
  end
  resolved = routes.map { |s| s['ids'].map { |i| posts[i].fetch('url') } }
  check(probe.fetch('series') == resolved, 'Liquid 专题引用与源路径不一致')
  puts "Liquid 核对通过 · 主题、标签、专题顺序及 #{records.sum { |r| r['sections'].count { |id, _| !id.empty? } }} 个章节锚点"
  puts "主题 #{posts.map { |x| x['group'] }.tally}，专题 #{routes.map { |x| [x['name'], x['ids'].length] }.to_h}"
  probe['lessons'].each do |l|
    p = by_url.fetch(l['url'])
    posts << p.except('content').merge(l).merge('label' => l['question'], 'intro' => p['content'],
                                               'tags2' => p['tags'], 'group' => '财商课')
  end
  [posts, bodies, routes]
end

def fallback(posts, routes)
  links = ->(p) { %(<a class="compact" href="#{BLOG}#{CGI.escapeHTML(p['url'])}">#{CGI.escapeHTML(p['title'])}</a>) }
  groups = posts.group_by { |p| p['group'] }
  all = routes.map { |r| [r['name'], r['ids'].map { |i| posts.fetch(i) }] } + groups.to_a
  all.map do |title, entries|
    "<details><summary>#{CGI.escapeHTML(title)} · #{entries.length}</summary>#{entries.map(&links).join}</details>"
  end.join
end

Dir.mktmpdir('zempty-pages-') do |tmp|
  src = File.join(tmp, "src")
  Dir.mkdir(src)
  dest = File.join(tmp, 'out')
  probe = build(ARGV.fetch(0, 'origin/master'), src, dest)
  posts, bodies, routes = collect(probe, dest)
  data = { 'paginate' => probe.fetch('paginate'), 'aliases' => CATALOG.fetch('aliases'),
           'posts' => posts, 'body' => bodies, 'routes' => routes,
           'finance' => JSON.parse(File.read(File.join(src, '_data/finance_map.json'))) }
  pieces = data.transform_values { |v| JSON.generate(v).gsub('<') { '\u003c' } }
  pieces['tokens'] = File.read(File.join(__dir__, 'tokens.css'))
  pieces['fallback'] = fallback(posts, routes)
  %w[reader.css art.js app.js].each do |file|
    pieces[File.basename(file, '.*')] = File.read(File.join(SRC, file))
  end
  template = File.read(File.join(SRC, 'base.html'))
  output = template.gsub(/@@(\w+)@@/) { pieces.fetch(Regexp.last_match(1)) }
  File.write(File.join(__dir__, 'prototype.html'), output)
end
