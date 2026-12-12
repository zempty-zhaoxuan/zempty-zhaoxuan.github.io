# frozen_string_literal: true

require 'json'
require 'nokogiri'
require 'uri'
require_relative 'catalog'
require_relative 'finance'

ROOT = File.expand_path(ARGV.fetch(0))
CATALOG = Catalog.new

def assert(condition, message)
  abort "检查失败 · #{message}" unless condition
end

def file_for(url)
  path = URI::DEFAULT_PARSER.unescape(url)
  file = File.expand_path(path.sub(%r{\A/+}, ''), ROOT)
  assert(file.start_with?(ROOT + '/') || file == ROOT, "站点路径越界 #{url}")
  File.directory?(file) ? File.join(file, 'index.html') : file
end

def page(url)
  @pages ||= {}
  @pages[url] ||= Nokogiri::HTML5(File.read(file_for(url)), nil, 'UTF-8')
end

def check_link(url, target)
  return if target.start_with?('https:', 'http:', 'mailto:', 'tel:', '//', 'data:')
  link, anchor = target.split('#', 2)
  link = link.to_s.split('?').first.to_s
  path = if link.empty?
           url
         elsif link.start_with?('/')
           link
         else
           File.join(url, link)
         end
  assert(File.file?(file_for(path)), "#{url} 引用了不存在的 #{target}")
  return if anchor.to_s.empty?
  id = URI::DEFAULT_PARSER.unescape(anchor)
  assert(page(path).css('[id]').any? { |node| node['id'] == id }, "#{url} 引用了不存在的章节 #{target}")
end

%w[feed.xml sitemap.xml search.json search/sections.json saved/index.html finance/index.html finance/l001/index.html].each do |name|
  assert(File.size?(File.join(ROOT, name)), "未生成 #{name}")
end
assert(Dir.glob(File.join(ROOT, '{*.sh,CLAUDE.md,CLAUDE,README.md,README,_tools,_design}')).empty?, '发布目录含维护文件')
assert(page('/finance/l001/').at_css('#sheet'), '财商课缺少试算入口')
index = JSON.parse(File.read(file_for('/search.json')))
sections = JSON.parse(File.read(file_for('/search/sections.json')))
lessons, posts = index.partition { |p| p['url'].start_with?('/finance/') }
assert(lessons.any? && lessons.all? { |l| File.file?(file_for(l['url'])) }, '课程索引异常')
urls = posts.map { |p| p['url'] }
assert(urls == urls.uniq && urls.sort == sections.keys.sort, '搜索结果重复、缺失或包含课程正文')
saved = page('/saved/')
assert(saved.at_css('meta[name="robots"]')&.[]('content').to_s.include?('noindex'), '书签页缺少 noindex')
assert(!File.read(file_for('/sitemap.xml')).include?('/saved/</loc>'), '书签页出现在站点地图')
lesson_urls = lessons.map { |l| l['url'] }
library = saved.at_css('template#post-library')
assert(library.css('[data-save-post]').map { |b| b['data-save-post'] } == urls + lesson_urls, '稍后读与文章、课程索引不一致')
assert(library.css('.post-card__link').map { |a| a['href'] } == urls + lesson_urls, '稍后读跳转地址错误')
assert(library.css('[data-lesson] .post-card__link').map { |a| a['href'] } == lesson_urls, '稍后读课程标识异常')
finance = FinanceMap.new
directory = page('/finance/').css('.fc-lesson-row')
ordered_lessons = lesson_urls.sort
expected_lessons = FinanceMap.files.filter_map do |path|
  header = Catalog.read(path).first
  "/finance/#{File.basename(path, '.md')}/" unless header['published'] == false
end
assert(ordered_lessons == expected_lessons, '财商课源文件与搜索索引不一致，请核对课号、发布日期和发布状态')
assert(ordered_lessons.uniq == ordered_lessons, '财商课索引有重复地址')
assert(directory.map { |row| row.at_css('.fc-line')['href'] } == ordered_lessons, '财商课目录顺序或课程索引不一致')
assert(page('/finance/').at_css('.fc-map-title span').text.include?("#{directory.size} / #{finance.total} 课"), '财商课目录计数错误')
directory.each_with_index do |row, i|
  url = row.at_css('.fc-line')['href']
  key = File.basename(url)
  header = Catalog.read("_finance/#{key}.md").first
  unit = finance.locate(header.fetch('lesson_no'))
  doc = page(url)
  entry = lessons.find { |lesson| lesson['url'] == url }
  assert(entry['title'] == "#{key.upcase}｜#{header['title']}" && entry['tags'] == header['topics'] &&
         entry['content'] == header['summary'], "课程搜索元数据错误 #{url}")
  assert(row.ancestors('.fc-stage').first['data-stage'].to_i == unit['stage'], "课程阶段错误 #{url}")
  assert(row.ancestors('.fc-unit').first['data-module'].to_i == unit['num'], "课程模块错误 #{url}")
  assert(doc.at_css('.finance-course')['data-module'].to_i == unit['num'], "正文模块错误 #{url}")
  assert(doc.at_css('.finance-course')['data-lesson'] == key.upcase && row.at_css('b').text == key.upcase, "课号错误 #{url}")
  assert(doc.css('main h1').size == 1, "课程主标题数量异常 #{url}")
  assert(doc.at_css('.fc-end [rel="prev"]')&.[]('href') == (i.positive? ? ordered_lessons[i - 1] : nil), "上一课错误 #{url}")
  assert(doc.at_css('.fc-end [rel="next"]')&.[]('href') == ordered_lessons[i + 1], "下一课错误 #{url}")
  assert(doc.css('.fc-lesson-head nav a').size == header.fetch('shortcuts', []).size, "课程速览链接缺失 #{url}")
  doc.css('.finance-course a[href], .finance-course img[src]').each { |el| check_link(url, el['href'] || el['src']) }
  has_gap = header['widget'] == 'gap'
  assert(doc.css('[data-gap]').size == (has_gap ? 1 : 0) && !!doc.at_css('script[src="/js/finance-gap.js"]') == has_gap, "请同时配置 widget: gap 和计算器组件 #{url}")
  assert(row.at_css('[data-save-post]')&.[]('data-save-post') == url, "课程目录书签指向错误 #{url}")
  assert(doc.at_css('.fc-lesson-head [data-save-post]')&.[]('data-save-post') == url, "课程正文书签指向错误 #{url}")
end
['/saved/', '/finance/', *lesson_urls].each do |url|
  doc = page(url)
  assert(doc.at_css('script[src="/js/bookmarks.js"]') && doc.at_css('#reading-notice'), "#{url} 缺少书签脚本或反馈提示")
  assert(doc.css('script[src*="analytics"],script[src^="http"],link[rel="preconnect"]').empty?, "#{url} 加载了统计或第三方脚本")
  doc.css('script[src], link[rel="icon"]').each { |el| check_link(url, el['src'] || el['href']) }
end
home = page('/')
assert(home.at_css('.desktop-links a') && home.at_css('.nav-menu nav a'), '主导航缺失')
home.css('.site-mast a[href], .site-footer a[href], .reading-rail a[href], .topic-nav a[href]').each do |link|
  check_link('/', link['href'])
end
per_page = YAML.safe_load_file('_config.yml', permitted_classes: [Symbol]).fetch('paginate')
pages = urls.length.fdiv(per_page).ceil
ordered = (1..pages).flat_map do |number|
  doc = page(number == 1 ? '/' : "/page#{number}/")
  links = doc.css('a.featured-card__link, a.post-card__link').map { |a| a['href'] }
  assert(doc.css('main [data-save-post]').map { |b| b['data-save-post'] } == links, "第 #{number} 页书签与文章不对应")
  doc.css('article.featured-card, article.post-card').each do |card|
    url = card.at_css('[data-save-post]')['data-save-post']
    minutes = card.at_css('.duration, .post-card__meta span').text[/\d+ 分钟/]
    assert(minutes && page(url).at_css('.post-meta').text[/\d+ 分钟/] == minutes, "阅读时间不一致 #{url}")
  end
  links
end
assert(ordered == urls, '首页分页顺序错误或文章缺失')
archive = page('/archive/').css('main .archive-entry__link').map { |a| a['href'] }
assert(archive.sort == urls.sort, '归档页文章重复或缺失')
classified = CATALOG.topics.flat_map do |key, name|
  expected = posts.select { |p| p['topic'] == name }.map { |p| p['url'] }
  entries = page("/topics/#{key}/").css('.catalog-list a').map { |a| a['href'] }
  assert(entries == expected, "主题页与搜索不一致 #{key}")
  entries
end
assert(classified.sort == urls.sort, '文章未归类或在多个主题重复')
tag_page = page('/tags/')
counts = Hash.new { |hash, label| hash[label] = [] }
headings = 0
posts.each do |post|
  url = post['url']
  doc = page(url)
  assert(doc.css('main h1').size == 1, "主标题数量异常 #{url}")
  assert(doc.at_css('.post-header [data-save-post]')&.[]('data-save-post') == url, "正文书签指向错误 #{url}")
  assert(doc.css('.size-picker [data-size]').map { |b| b['data-size'] } == %w[small standard large], "阅读字号选项缺失 #{url}")
  assert(doc.css('.post-tags a').map(&:text) == post['tags'], "正文标签与索引不同 #{url}")
  assert(doc.at_css('.post-header .topic-link')&.text == post['topic'], "主题不一致 #{url}")
  post['tags'].each { |label| counts[label] << url }
  doc.css('.entry a[href], .entry img[src], .post-header a[href], .post-cover-image img[src], .post-toc a[href]').each do |a|
    check_link(url, a['href'] || a['src'])
  end
  ids = doc.css('.entry h2[id],.entry h3[id]').map { |h| h['id'] }
  assert(sections.fetch(url).map(&:first).reject(&:empty?) == ids, "全文索引章节不一致 #{url}")
  headings += ids.length
end

groups = tag_page.css('section.tag-section').to_h { |element| [element['id'], element] }
assert(groups.keys.sort == counts.keys.sort, '规范标签集合不一致')
counts.each do |label, expected|
  group = groups.fetch(label)
  assert(group.css('.tag-section__item a').map { |a| a['href'] }.sort == expected.sort, "标签归档不一致 #{label}")
  CATALOG.aliases.each do |old, canonical|
    next unless canonical == label
    assert(group.css('.legacy-anchor').any? { |a| a['id'] == old }, "旧标签失效 #{old}")
  end
end
CATALOG.series.each do |item|
  route = "/series/#{item.fetch('slug')}/"
  steps = page(route).css('.catalog-list a')
  titles = item['paths'].map { |path| Catalog.read(path).first.fetch('title') }
  assert(steps.map(&:text) == titles, "专题顺序不符 #{route}")
  steps.each_with_index do |link, i|
    doc = page(link['href'])
    assert(doc.at_css('.post-header .series-back')&.[]('href') == route, "专题出口缺失 #{link['href']}")
    prev_url = i.positive? ? steps[i - 1]['href'] : nil
    next_url = steps[i + 1]&.[]('href')
    assert(doc.at_css('.series-pagination [rel="prev"]')&.[]('href') == prev_url, '专题上一篇错误')
    assert(doc.at_css('.series-pagination [rel="next"]')&.[]('href') == next_url, '专题下一篇错误')
  end
end
puts "构建检查通过 · #{pages} 页 · #{urls.size} 篇 · #{groups.size} 个标签 · #{headings} 个章节 · #{lessons.size} 节课"
