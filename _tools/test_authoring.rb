# frozen_string_literal: true

require 'fileutils'
require 'open3'
require 'tmpdir'
require_relative 'catalog'

def run_cli(*args, ok: true)
  output, status = Open3.capture2e('./create_blog_post.sh', '--non-interactive', *args)
  raise "校验结果不符 #{args.inspect}\n#{output}" unless status.success? == ok
  output
end

def verify(condition, message)
  raise message unless condition
end

Dir.mktmpdir('blog-authoring-') do |dir|
  FileUtils.cp_r(%w[_tools create_blog_post.sh _posts _data topics series], dir)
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
    run_cli('--check')
    File.delete(path)
    run_cli('--check', ok: false)
  end
end
puts '建稿测试通过 · 中文标题、同义标签、安全写入、专题追加与错误检测'
