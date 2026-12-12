# frozen_string_literal: true

require 'fileutils'
require 'open3'
require 'tmpdir'
require_relative 'catalog'
require_relative 'finance'

def run_cli(*args, ok: true)
  output, status = Open3.capture2e('./create_blog_post.sh', '--non-interactive', *args)
  raise "校验结果不符 #{args.inspect}\n#{output}" unless status.success? == ok
  output
end

def verify(condition, message)
  raise message unless condition
end

readme = File.read('README.md')
documented = readme.scan(/^\| (\d+) \| (\d+) \| L(\d+)–L(\d+) \|/).map { |fields| fields.map(&:to_i) }
configured = FinanceMap.new.stages.each_with_index.flat_map do |stage, index|
  stage['modules'].map { |unit| [index + 1, *unit.values_at('num', 'from', 'to')] }
end
verify(documented == configured, 'README 的课号区间与课程表不一致，请同步更新')

Dir.mktmpdir('blog-authoring-') do |dir|
  FileUtils.cp_r(%w[_tools create_blog_post.sh _posts _data topics series], dir)
  FileUtils.mkdir_p(File.join(dir, '_finance'))
  FileUtils.cp('_finance/l001.md', File.join(dir, '_finance'))
  Dir.chdir(dir) do
    before = Catalog.posts
    catalog_before = File.read(Catalog::FILE)
    run_cli('中文测试标题', '-d', '2026-02-30', ok: false)
    run_cli('无效短名', '--slug', '../escape', ok: false)
    run_cli('不存在的专题', '--series', 'unknown', ok: false)
    run_cli('未知主题', '--topic', 'unknown', ok: false)
    run_cli('目录冲突', '--slug', 'topics', ok: false)
    verify(Catalog.posts == before && File.read(Catalog::FILE) == catalog_before, '失败操作留下文件')
    run_cli('中文测试标题')
    chinese = (Catalog.posts - before).fetch(0)
    verify(Catalog::SLUG.match?(Catalog.new.route(chinese)), '纯中文标题导致短名为空')
    File.delete(chinese)

    title = 'Java "线程池" 与 YAML: #1'
    path = '_posts/2025-01-01-example-workflow.md'
    run_cli('-d', '2025-01-01', '--slug', 'example-workflow', '--tags', 'java，Java, IDE',
            '--topic', 'development', '--excerpt', '引号 " 与冒号: 都能保留', '--series', 'git', title)
    header, = Catalog.read(path)
    verify(header['title'] == title && header['tags'] == %w[Java IDE], '标题或同义标签处理异常')
    verify(Catalog.new.series.find { |s| s['slug'] == 'git' }['paths'].last == path, '专题未追加')
    run_cli('--check', path, ok: false)
    scaffold = File.read(path)
    File.write(path, scaffold + "\n正文\n\n## 一节\n\n```sh\n# 示例注释\n```\n")
    verify(run_cli('--check', path).include?('开发 1'), '手动主题没有优先')
    saved = File.read(path)
    run_cli('--slug', 'example-workflow', '-d', '2025-02-02', '同路径', ok: false)
    verify(File.read(path) == saved, '覆盖已有文章')
    ['# 重复标题', '![缺失图片](/images/missing-test-image.png)', '[本机](file:///tmp/test)'].each do |bad|
      File.write(path, saved + "\n#{bad}\n")
      run_cli('--check', path, ok: false)
    end
    File.write(path, saved)
    verify(run_cli('--check', path).include?('开发 → 专题 · Git 工作流'), '归类预览未显示专题')
    File.write(path, saved.sub("layout: \"post\"", "layout: finance\nlesson_no: 2"))
    verify(run_cli('--check', path, ok: false).include?('_finance'), '未识别错放在普通文章中的课程')
    File.write(path, saved)

    course = '_finance/l002.md'
    verify(run_cli('--list').include?('→ L002'), '未提示下一个可用课号')
    %w[0 105 -2 2.5 Lxyz ../3].each { |id| run_cli('--finance', id, '无效课号', ok: false) }
    run_cli('--finance', 'next', '--series', 'git', '误填专题', ok: false)
    run_cli('--topics', '现金流', '缺少课号', ok: false)
    run_cli('--finance', '2', '--minutes', '0', '阅读时间无效', ok: false)
    verify(FinanceMap.files == ['_finance/l001.md'], '失败操作留下课程文件')
    run_cli('--finance', 'next', '--summary', '引号 " 与冒号: 都能保留', '--minutes', '8',
            '--topics', '家庭预算、财商课，家庭预算,现金流', '中文课程 #2')
    fields, = Catalog.read(course)
    verify(fields.values_at('lesson_no', 'minutes', 'topics') == [2, 8, %w[财商课 家庭预算 现金流]], '课程头信息异常')
    verify((fields.keys & %w[stage module_no module_title lesson_key]).empty?, '出现重复归类字段')
    run_cli('--check', course, ok: false)
    File.open(course, 'a') { |io| io.puts "## 一节\n\n课程正文" }
    lesson = File.read(course)
    run_cli('--finance', 'L002', '不得覆盖', ok: false)
    verify(File.read(course) == lesson, '覆盖已有课程')
    verify(run_cli('--check', path, course).include?('模块 1 · 财务体检'), '课程和文章混合检查异常')
    ['tags: [股票]', 'stage: 2', 'module_no: 2', 'permalink: /other/', 'widget: missing',
     'shortcuts: [{id: "#bad", text: 错误}]'].each do |bad|
      File.write(course, lesson.sub("layout:", "#{bad}\nlayout:"))
      run_cli('--check', course, ok: false)
    end
    ['"2"', '1', '105'].each do |bad|
      File.write(course, lesson.sub('lesson_no: 2', "lesson_no: #{bad}"))
      run_cli('--check', ok: false)
    end
    File.write(course, lesson)
    { 8 => [1, 1], 9 => [1, 2], 17 => [2, 3], 45 => [3, 6], 69 => [4, 9], 104 => [4, 12] }.each do |n, expected|
      verify(FinanceMap.new.locate(n).values_at('stage', 'num') == expected, "L#{n} 的阶段或模块错误")
    end
    map = File.read(FinanceMap::FILE)
    [8, 10].each do |first|
      broken = JSON.parse(map)
      broken.first['modules'][1]['from'] = first
      File.write(FinanceMap::FILE, JSON.generate(broken))
      run_cli('--check', ok: false)
    end
    File.write(FinanceMap::FILE, map)
    run_cli('--check')
    File.delete(path)
    run_cli('--check', ok: false)
  end
end
puts '建稿测试通过 · 主题、标签、专题、财商课归类、区间边界与错误检测'
