#!/usr/bin/env node
import { program } from 'commander'
import { render } from 'ink'
import App from './components/App.js'

program
  .name('ccm')
  .description('Claude Code Manager - iTerm2 窗口管理工具')
  .version('1.0.0')

program
  .command('list')
  .description('列出所有 iTerm2 窗口')
  .action(async () => {
    const { ITermClient } = await import('./services/iterm/client.js')
    const client = new ITermClient()
    const windows = await client.getAllWindows()
    console.log('iTerm2 窗口列表:')
    windows.forEach((w: { id: string; name: string }, i: number) => {
      console.log(`  [${i + 1}] ${w.name || 'Untitled'} (id: ${w.id})`)
    })
  })

program
  .command('create [count]')
  .description('批量创建 Claude 窗口')
  .option('-c, --command <cmd>', '自定义命令', 'claude')
  .action(async (count: string = '1', options: { command: string }) => {
    const { ITermClient } = await import('./services/iterm/client.js')
    const client = new ITermClient()
    const num = parseInt(count, 10) || 1
    console.log(`正在创建 ${num} 个窗口...`)
    for (let i = 0; i < num; i++) {
      await client.createWindow(options.command)
      console.log(`  ✓ 窗口 ${i + 1} 已创建`)
    }
    console.log('完成!')
  })

program
  .command('manage', { isDefault: true })
  .description('交互式窗口管理（默认）')
  .action(() => {
    render(<App />)
  })

program.parse()
