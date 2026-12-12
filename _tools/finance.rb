# frozen_string_literal: true

require 'json'
require_relative 'catalog'

# The directory, lesson template and authoring tools share these inclusive ranges.
class FinanceMap
  FILE = '_data/finance_map.json'
  attr_reader :stages

  def initialize
    @stages = JSON.parse(File.read(FILE))
    @units = {}
    raise "#{FILE} 需要至少一个阶段" unless stages.is_a?(Array) && stages.any?
    next_no = 1
    stages.each_with_index do |stage, i|
      modules = stage.fetch('modules')
      raise "阶段 #{i + 1} 缺少标题或模块" if stage['title'].to_s.strip.empty? || !modules.is_a?(Array) || modules.empty?
      modules.each do |unit|
        num, first, last = unit.values_at('num', 'from', 'to')
        raise "模块编号应为 #{@units.size + 1}" unless num.is_a?(Integer) && num == @units.size + 1
        raise "模块 #{num} 缺少标题" if unit['title'].to_s.strip.empty?
        unless first.is_a?(Integer) && first == next_no && last.is_a?(Integer) && last.between?(first, 999)
          raise "#{FILE} 模块 #{num} 课号区间应从 #{next_no} 开始，不能重叠、跳号或超过 999"
        end
        @units[num] = unit.merge('stage' => i + 1)
        next_no = last + 1
      end
    end
  end

  def locate(number)
    raise 'lesson_no 请填写整数，例如 2' unless number.is_a?(Integer)
    unit = @units.values.find { |u| number.between?(u['from'], u['to']) }
    raise "课号 #{number} 超出课程表范围 1–#{total}" unless unit
    unit
  end

  def total
    @units.values.last.fetch('to')
  end

  def self.path(number)
    format('_finance/l%03d.md', number)
  end

  def next_number
    (1..total).find { |n| !File.exist?(FinanceMap.path(n)) }
  end

  def placement(number)
    unit = locate(number)
    stage = unit['stage']
    "阶段 #{stage} · #{stages[stage - 1]['title']} → 模块 #{unit['num']} · #{unit['title']} → #{format('L%03d', number)}"
  end

  def list
    stages.each_with_index do |stage, i|
      puts "阶段 #{i + 1} · #{stage['title']}"
      stage['modules'].each do |unit|
        puts format('  L%03d–L%03d  模块 %d · %s', *unit.values_at('from', 'to', 'num', 'title'))
      end
    end
    number = next_number
    puts number ? "首个空位 · #{placement(number)}" : '所有课号均已使用'
  end

  def self.files
    Dir.glob('_finance/**/*.{md,markdown,html}', File::FNM_CASEFOLD).sort
  end

  def check(files, show: false)
    errors = []
    files.each do |file|
      header, body = Catalog.read(file)
      number = header['lesson_no']
      raise '课程须使用 layout: finance，普通文章请放在 _posts/' unless header['layout'] == 'finance'
      locate(number)
      raise "文件名与课号不符，应为 #{FinanceMap.path(number)}" unless file == FinanceMap.path(number)
      redundant = header.keys & %w[lesson_key stage module_no module_title permalink slug]
      raise "请删除 #{redundant.join('、')}，课号、模块和网址自动生成" if redundant.any?
      misplaced = header.keys & %w[tags topic category categories series excerpt]
      raise "请删除 #{misplaced.join('、')}，课程用 topics 和 summary，按 lesson_no 归类" if misplaced.any?
      %w[title summary level kind].each do |key|
        raise "请填写 #{key}" unless header[key].is_a?(String) && !header[key].strip.empty?
      end
      date = header['date'].to_s
      raise 'date 应为有效的 YYYY-MM-DD' unless date.match?(/\A\d{4}-\d{2}-\d{2}\z/) && Date.valid_date?(*date.split('-').map(&:to_i))
      topics = header['topics']
      unless topics.is_a?(Array) && topics.any? && topics.all? { |s| s.is_a?(String) && s == s.strip && !s.empty? } && topics == topics.uniq
        raise 'topics 请填写不重复的搜索词列表'
      end
      raise 'minutes 应为正整数' unless header['minutes'].is_a?(Integer) && header['minutes'].positive?
      practice = header.fetch('practice', 0)
      raise 'practice 应为非负整数' unless practice.is_a?(Integer) && practice >= 0
      %w[question next_preview].each do |key|
        next unless header.key?(key)
        raise "#{key} 需要填写文字或删除该字段" unless header[key].is_a?(String) && !header[key].strip.empty?
      end
      links = header.fetch('shortcuts', [])
      unless links.is_a?(Array) && links.all? { |link| link.is_a?(Hash) && link['id'].is_a?(String) &&
          link['id'].match?(/\A[^#\s]+\z/) && link['text'].is_a?(String) && !link['text'].strip.empty? }
        raise 'shortcuts 每项应提供不带 # 的 id 和显示文字 text'
      end
      raise 'shortcuts 存在重复 id' unless links.uniq { |link| link['id'] }.size == links.size
      raise '目前只支持 widget: gap' if header.key?('widget') && header['widget'] != 'gap'
      Catalog.check_body(body)
      raise '请填写课程正文' if body.gsub(/<!--.*?-->|<\/?section\b[^>]*>/m, '').strip.empty?
      puts "#{file} → #{placement(number)}" if show
    rescue StandardError => e
      errors << "#{file}  #{e.message}"
    end
    raise errors.join("\n") if errors.any?
    puts "财商课检查通过 · #{files.size} 节 · #{stages.size} 阶段 · #{@units.size} 模块 · 规划 #{total} 课"
  end
end
