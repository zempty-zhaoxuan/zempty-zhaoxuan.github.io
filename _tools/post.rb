# frozen_string_literal: true

require_relative 'catalog'
require 'digest'
require 'json'
require 'open3'
require 'optparse'
require 'tempfile'

def slug_for(title)
  # Prefer ICU for transliteration. The hash fallback also works without Homebrew.
  text = title
  unless title.ascii_only?
    paths = ENV.fetch('PATH', '').split(File::PATH_SEPARATOR) +
            %w[/opt/homebrew/opt/icu4c/bin /usr/local/opt/icu4c/bin]
    icu = paths.map { |d| File.join(d, 'uconv') }.find { |f| File.executable?(f) }
    if icu
      output, status = Open3.capture2(icu, '-x', 'Han-Latin; Latin-ASCII', stdin_data: title)
      text = output if status.success?
    end
  end
  slug = text.downcase.gsub(/[^a-z0-9]+/, '-')[0, 80].gsub(/\A-|-+\z/, '')
  slug = [slug.empty? ? 'post' : slug, Digest::SHA256.hexdigest(title)[0, 10]].join('-') if slug.empty? || text.match?(/\p{Han}/)
  slug
end

def ask(label, default = '')
  print "#{label}#{default.empty? ? '' : " [#{default}]"} > "
  answer = $stdin.gets
  raise '已取消，未创建文件' unless answer
  answer.strip.empty? ? default : answer.strip
end

# Append to the YAML sequence without rewriting comments or unrelated entries.
def append_series(source, catalog, slug, path)
  entry = catalog.series.find { |s| s['slug'] == slug }
  raise "未知专题 #{slug}" unless entry
  paths = entry.fetch('paths')
  raise '请在配置里添加首篇文章' if paths.empty?
  lines = source.lines
  last = lines.index { |line| line.strip == "- #{paths.last}" }
  raise '专题路径应为逐行列出的文件名' unless last
  lines.insert(last + 1, lines[last][/^\s*/] + "- #{path}\n")
  updated = lines.join
  expected = YAML.safe_load(source)
  expected['series'].find { |s| s['slug'] == slug }['paths'] << path
  raise '更新专题时发现数据不一致' unless Catalog.new(updated).data == expected
  updated
end

def create_post(options, title, catalog)
  raise '请填写文章标题' if title.empty? || title.match?(/[\r\n]/)
  date = options.fetch(:date, Date.today.iso8601)
  raise '日期请使用 YYYY-MM-DD' unless date.match?(/\A\d{4}-\d{2}-\d{2}\z/) && Date.iso8601(date).iso8601 == date
  interactive = $stdin.tty? && !options[:batch]
  slug = options[:slug] || slug_for(title)
  slug = ask('文章短名，可填写简短英文', slug) if interactive && !options[:slug]
  raise '短名只能使用小写英文字母、数字和单个连字符' unless Catalog::SLUG.match?(slug)
  path = "_posts/#{date}-#{slug}.md"
  vocabulary = catalog.vocabulary
  if interactive && !options[:tags]
    puts "已有标签和推荐词\n#{vocabulary.join('、')}"
    hints = vocabulary.select { |tag| tag.size > 1 && title.downcase.include?(tag.downcase) }
    options[:tags] = ask('标签，用逗号分隔', hints.first(5).join(', '))
  end
  tags = options[:tags].to_s.split(/[,，、]/).map(&:strip).reject(&:empty?).map do |name|
    alias_key = catalog.aliases.keys.find { |key| key.casecmp?(name) }
    canonical = catalog.aliases.fetch(alias_key, name)
    vocabulary.find { |word| word.casecmp?(canonical) } || canonical
  end.uniq
  recommended = catalog.topic(tags)
  topic = options[:topic]
  if interactive && !topic
    puts catalog.topics.map { |key, label| "#{key} · #{label}" }.join('   ')
    choice = ask('主题，回车采用推荐', recommended.to_s)
    topic = choice unless choice == recommended || choice.empty?
  end
  raise "未知主题 #{topic}" if topic && !catalog.topics.key?(topic)
  series = options[:series]
  if interactive && !series
    puts catalog.series.map { |item| "#{item['slug']} · #{item['name']}" }.join('   ')
    series = ask('追加到专题，回车跳过')
  end
  excerpt = options[:excerpt] || (interactive ? ask('一句话摘要，可稍后填写') : '')
  fields = { 'layout' => 'post', 'title' => title, 'date' => date }
  fields['topic'] = topic if topic
  fields.merge!('tags' => tags, 'excerpt' => excerpt, 'toc' => true, 'comments' => true, 'author' => 'zempty')
  header = fields.map { |key, value| "#{key}: #{JSON.generate(value)}" }.join("\n")
  content = "---\n#{header}\n---\n\n<!-- 在这里写导言 -->\n\n<!-- more -->\n\n<!-- 用 ## 和 ### 组织正文 -->\n"
  updated = nil
  File.open(__FILE__) do |lock|
    lock.flock(File::LOCK_EX)
    conflict = Catalog.posts.find { |file| catalog.route(file) == slug }
    raise "网址 /#{slug}/ 已被 #{conflict} 使用，请用 --slug 指定其他短名" if conflict
    raise "网址 /#{slug}/ 与站点页面冲突" if File.directory?(slug) || slug.match?(/\Apage\d+\z/)
    source = File.read(Catalog::FILE)
    current = Catalog.new(source)
    updated = append_series(source, current, series, path) unless series.to_s.empty?
    created = false
    begin
      File.open(path, 'wx') { |io| created = true; io.write(content) }
      if updated
        Tempfile.create(['catalog', '.tmp'], '_data') do |file|
          file.write(updated)
          file.flush
          file.chmod(File.stat(Catalog::FILE).mode & 0o777)
          raise '配置已改变，请重试' unless File.read(Catalog::FILE) == source
          File.rename(file.path, Catalog::FILE)
        end
      end
    rescue StandardError
      File.delete(path) if created && File.exist?(path)
      raise
    end
  end
  puts "已创建 #{path}\n主题 · #{catalog.topics[topic || recommended] || '待补充 topic 或标签'}"
  puts "标签 · #{tags.join('、')}" unless tags.empty?
  puts "专题 · #{series}（已更新 #{Catalog::FILE}）" if updated
  puts '待填写 · 标签' if tags.empty?
  puts '待填写 · 摘要' if excerpt.strip.empty?
  puts "写完后检查  ./create_blog_post.sh --check #{path}"
end

if $PROGRAM_NAME == __FILE__
  begin
    options = {}
    parser = OptionParser.new do |p|
      p.banner = '用法  ./create_blog_post.sh [选项] "文章标题"'
      p.on('-d', '--date DATE', '指定日期 YYYY-MM-DD') { |v| options[:date] = v }
      p.on('--slug SLUG', '指定固定链接短名') { |v| options[:slug] = v }
      p.on('--tags LIST', '逗号分隔的标签') { |v| options[:tags] = v }
      p.on('--topic ID', '指定主题，默认根据标签推断') { |v| options[:topic] = v }
      p.on('--series SLUG', '追加到指定专题末尾') { |v| options[:series] = v }
      p.on('--excerpt TEXT', '一句话摘要') { |v| options[:excerpt] = v }
      p.on('--non-interactive', '不提问，直接生成模板') { options[:batch] = true }
      p.on('--list', '列出主题、专题和标签') { options[:list] = true }
      p.on('--check', '检查所有文章或后面指定的文章路径') { options[:check] = true }
      p.on('-h', '--help', '显示用法') { puts p; exit }
    end
    parser.parse!
    catalog = Catalog.new
    if options[:check]
      catalog.check(ARGV.map { |path| path.delete_prefix('./') })
    elsif options[:list]
      catalog.topics.each { |id, name| puts "#{name} · #{id}" }
      catalog.series.each { |s| puts "#{s['name']} · #{s['slug']} · #{s['paths'].length} 篇" }
      puts "标签 · #{catalog.vocabulary.join('、')}"
    else
      raise parser.to_s unless ARGV.size == 1
      create_post(options, ARGV.first.strip, catalog)
    end
  rescue StandardError => e
    warn "未完成 · #{e.message}"
    exit 1
  end
end
