# frozen_string_literal: true

require 'date'
require 'yaml'

# Keep the resolution order in sync with _includes/post-info.html.
class Catalog
  FILE = '_data/catalog.yml'
  SLUG = /\A[a-z0-9]+(?:-[a-z0-9]+)*\z/
  attr_reader :topics, :series, :aliases, :data

  def initialize(source = File.read(FILE))
    @data = YAML.safe_load(source)
    @topics, @aliases, @series, @rules = %w[topics aliases series rules].map { |key| data.fetch(key) }
    raise '标签别名不能嵌套或循环' unless (aliases.values & aliases.keys).empty?
    raise '主题标识无效' unless topics.keys.all? { |id| SLUG.match?(id) }
    raise '主题规则引用了无效主题' unless @rules.all? { |rule| topics.key?(rule['topic']) }
    slugs = series.map { |item| item.fetch('slug') }
    raise '专题 slug 重复或无效' unless slugs.uniq == slugs && slugs.all? { |s| SLUG.match?(s) }
    paths = series.flat_map { |item| item.fetch('paths') }
    raise '专题路径重复，每篇文章只能加入一个专题' unless paths.uniq == paths
  end

  def labels(tags)
    tags.map { |t| aliases.fetch(t, t) }
  end

  def topic(tags)
    canonical = labels(tags)
    @rules.find { |rule| (rule.fetch('tags') & canonical).any? }&.fetch('topic')
  end

  def self.posts
    Dir.glob('_posts/**/*.{md,markdown}').sort
  end

  def self.read(path)
    match = File.read(path).match(/\A---[ \t]*\r?\n(.*?)^---[ \t]*\r?\n(.*)\z/m)
    raise '缺少 YAML 文章头' unless match
    header = YAML.safe_load(match[1], permitted_classes: [Date, Time])
    raise '文章头应为键值对' unless header.is_a?(Hash)
    keys = Psych.parse(match[1]).root.children.each_slice(2).map { |key, _| key.value }
    raise '文章头字段重复' unless keys.uniq == keys
    [header, match[2]]
  end

  def vocabulary
    tags = Catalog.posts.flat_map do |file|
      Array(Catalog.read(file).first['tags']).select { |tag| tag.is_a?(String) }
    rescue StandardError => e
      raise "#{file}  #{e.message}"
    end
    (labels(tags) + @rules.flat_map { |rule| rule['tags'] } + aliases.values).uniq.sort
  end

  def route(path)
    File.basename(path, '.*').sub(/\A\d{4}-\d{2}-\d{2}-/, '').tr(' ', '-').downcase
  end

  def check(selected = [], show: false)
    errors = []
    paths = Catalog.posts
    missing = selected - paths
    raise "找不到文章 #{missing.join(', ')}" unless missing.empty?
    paths.group_by { |path| route(path) }.each do |slug, files|
      if slug.empty? || files.size > 1 || File.directory?(slug) || slug.match?(/\Apage\d+\z/)
        errors << "固定链接冲突 /#{slug}/  #{files.join('、')}"
      end
    end
    series.each do |item|
      slug = item.fetch('slug')
      series_page = "series/#{slug}/index.html"
      errors << "专题页缺失或标识不匹配 #{slug}" unless File.file?(series_page) &&
        Catalog.read(series_page).first['series_id'] == slug
      item.fetch('paths').each do |path|
        errors << "专题 #{slug} 引用无效 #{path}" unless paths.include?(path)
      end
    end
    topics.each_key do |id|
      topic_page = "topics/#{id}/index.html"
      errors << "主题页缺失或标识不匹配 #{id}" unless File.file?(topic_page) &&
        Catalog.read(topic_page).first['topic'] == id
    end
    files = selected.empty? ? paths : selected
    totals = Hash.new(0)
    files.each do |file|
      header, body = Catalog.read(file)
      if header['layout'] == 'finance' || header.key?('lesson_no') || header['topic'] == 'finance'
        raise '财商课请用 --finance 课号 创建在 _finance/，普通文章用 layout: post'
      end
      misplaced = header.keys & %w[category categories topics series series_id]
      raise "无法按 #{misplaced.join('、')} 归类，请用 tags、topic 或 --series" if misplaced.any?
      tags = header['tags']
      raise 'tags 请填写非空字符串列表' unless tags.is_a?(Array) && tags.any? &&
        tags.all? { |t| t.is_a?(String) && !t.strip.empty? && t == t.strip }
      raise '标签重复，请合并同义词' unless labels(tags).uniq.size == tags.size
      raise 'layout 应为 post' unless header['layout'] == 'post'
      %w[title excerpt author].each do |key|
        raise "请填写 #{key}" unless header[key].is_a?(String) && !header[key].strip.empty?
      end
      %w[toc comments].each { |key| raise "#{key} 应为布尔值" unless [true, false].include?(header[key]) }
      Date.iso8601(header.fetch('date').to_s[0, 10])
      id = header.fetch('topic') { topic(tags) }
      raise "请指定有效的 topic（#{topics.keys.join(' / ')}）" unless topics.key?(id)
      Catalog.check_body(body)
      totals[topics[id]] += 1
      if show
        book = series.find { |item| item['paths'].include?(file) }
        puts "#{file} → #{topics[id]}#{book ? " → 专题 · #{book['name']}" : ''}"
      end
    rescue StandardError => e
      errors << "#{file}  #{e.message}"
    end
    raise errors.join("\n") if errors.any?
    puts "检查通过 · #{files.size} 篇 · #{totals.map { |title, n| "#{title} #{n}" }.join(' / ')} · #{series.size} 个专题"
  end

  def self.check_body(body)
    fence = nil
    prose = body.lines.filter_map do |line|
      if fence
        fence = nil if line.match?(/\A {0,3}#{Regexp.escape(fence)}#{Regexp.escape(fence[0])}*\s*\z/)
        next
      end
      if (opening = line.match(/\A {0,3}(`{3,}|~{3,})/))
        fence = opening[1]
        next
      end
      line.gsub(/`[^`]*`/, '')
    end.join.gsub(/<!--.*?-->/m, '')
    raise '代码围栏未闭合' if fence
    raise '请填写正文' if prose.strip.empty? && !body.match?(/^(?:`{3,}|~{3,})/)
    raise '标题由模板生成，正文请从 ## 开始' if prose.match?(/^ {0,3}#\s+|<h1\b/i)
    raise '含本机链接或拼接错误的图片地址' if prose.match?(%r{file://|https?://[^\s]+?\]\[image-}i)
    raise '空链接或无效网址' if prose.match?(%r{\]\(\s*\)|\]\(https?://(?:\s|\))}i)
    prose.scan(%r{(?:\]\(|^\[[^\]]+\]:\s*)/?((?:images|assets)/[^\s)#?]+)}) do |match|
      raise "文件不存在 #{match.first}" unless File.file?(match.first)
    end
  end
end
