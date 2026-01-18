// 命令执行器

import type { ParsedCommand, CommandResult, CommandAction } from './types.js'
import type { ITermClient } from '../iterm/client.js'
import type { ConfigManager } from '../config/configManager.js'
import type { DisplayManager } from '../display/displayManager.js'
import type { LayoutManager } from '../layout/layoutManager.js'
import type { WindowInfo } from '../iterm/types.js'
import type { WindowLayout } from '../layout/types.js'

// 执行器依赖
export interface ExecutorDeps {
  client: ITermClient
  configManager: ConfigManager
  displayManager: DisplayManager
  layoutManager: LayoutManager
}

// 执行上下文（当前状态）
export interface ExecutorContext {
  windows: WindowInfo[]
  selectedIndex: number
}

// 命令执行回调
export interface ExecutorCallbacks {
  onWindowsChange: (windows: WindowInfo[]) => void
  onSelectedIndexChange: (index: number) => void
  onMessage: (message: string) => void
}

/**
 * 命令执行器
 */
export class CommandExecutor {
  constructor(
    private deps: ExecutorDeps,
    private callbacks: ExecutorCallbacks,
  ) {}

  /**
   * 执行命令
   */
  async execute(command: ParsedCommand, context: ExecutorContext): Promise<CommandResult> {
    switch (command.name) {
      case 'create':
        return this.executeCreate(command.args, context)
      case 'delete':
        return this.executeDelete(command.args, context)
      case 'layout':
        return this.executeLayout(context)
      case 'refresh':
        return this.executeRefresh()
      case 'settings':
        return { success: true, action: { type: 'showSettings' } }
      case 'quit':
        return { success: true, action: { type: 'quit' } }
      case 'project':
        return this.executeProject(command.args)
      case 'help':
        return { success: true, action: { type: 'showHelp' } }
      default:
        return { success: false, message: '未知命令' }
    }
  }

  /**
   * 创建窗口 /c [n]
   */
  private async executeCreate(args: string[], context: ExecutorContext): Promise<CommandResult> {
    const count = args[0] ? parseInt(args[0], 10) : 1

    if (isNaN(count) || count < 1 || count > 10) {
      return { success: false, message: '窗口数量必须在 1-10 之间' }
    }

    const { client, configManager, displayManager, layoutManager } = this.deps

    // 获取目标显示器
    const displays = await displayManager.getDisplays()
    const defaultDisplayIndex = configManager.getDefaultDisplay()
    const targetDisplay = displays.find((d) => d.index === defaultDisplayIndex) || displays[0]

    // 创建窗口
    for (let i = 0; i < count; i++) {
      await client.createWindow('claude', targetDisplay)
    }

    // 刷新窗口列表
    const windowList = await client.getAllWindows()
    this.callbacks.onWindowsChange(windowList)

    // 自动布局
    if (configManager.getAutoLayout() && windowList.length > 0) {
      await this.applyLayout(windowList)
    }

    return {
      success: true,
      message: count === 1 ? '已创建 1 个窗口' : `已创建 ${count} 个窗口`,
      action: { type: 'none' },
    }
  }

  /**
   * 关闭窗口 /d [n]
   */
  private async executeDelete(args: string[], context: ExecutorContext): Promise<CommandResult> {
    if (context.windows.length === 0) {
      return { success: false, message: '没有可关闭的窗口' }
    }

    const { client, configManager } = this.deps

    // 确定要关闭的窗口索引
    let targetIndex: number
    if (args[0]) {
      targetIndex = parseInt(args[0], 10) - 1 // 用户输入是 1-based
      if (isNaN(targetIndex) || targetIndex < 0 || targetIndex >= context.windows.length) {
        return { success: false, message: `窗口序号 ${args[0]} 不存在` }
      }
    } else {
      targetIndex = context.selectedIndex
    }

    // 关闭窗口
    await client.closeWindow(context.windows[targetIndex].id)

    // 刷新窗口列表
    const windowList = await client.getAllWindows()
    this.callbacks.onWindowsChange(windowList)

    // 调整选中索引
    if (windowList.length > 0 && context.selectedIndex >= windowList.length) {
      this.callbacks.onSelectedIndexChange(windowList.length - 1)
    }

    // 自动布局
    if (configManager.getAutoLayout() && windowList.length > 0) {
      await this.applyLayout(windowList)
    }

    return {
      success: true,
      message: '窗口已关闭',
      action: { type: 'none' },
    }
  }

  /**
   * 重新布局 /l
   */
  private async executeLayout(context: ExecutorContext): Promise<CommandResult> {
    if (context.windows.length === 0) {
      return { success: false, message: '没有窗口需要布局' }
    }

    await this.applyLayout(context.windows)

    return {
      success: true,
      message: '布局已更新',
      action: { type: 'none' },
    }
  }

  /**
   * 刷新列表 /r
   */
  private async executeRefresh(): Promise<CommandResult> {
    const { client } = this.deps
    const windowList = await client.getAllWindows()
    this.callbacks.onWindowsChange(windowList)

    return {
      success: true,
      action: { type: 'refresh' },
    }
  }

  /**
   * 项目管理 /p [子命令]
   */
  private async executeProject(args: string[]): Promise<CommandResult> {
    const { configManager, client, displayManager } = this.deps

    // 无参数：显示项目列表
    if (args.length === 0) {
      return { success: true, action: { type: 'showProjects' } }
    }

    const subCommand = args[0]

    // /p add <路径>
    if (subCommand === 'add') {
      if (args.length < 2) {
        return { success: false, message: '用法: /p add <路径>' }
      }
      const path = args.slice(1).join(' ')
      const result = await configManager.addProject(path)
      if (!result.success) {
        return { success: false, message: result.error }
      }
      return { success: true, message: `项目 "${result.name}" 已添加` }
    }

    // /p rm <名称>
    if (subCommand === 'rm' || subCommand === 'remove') {
      if (args.length < 2) {
        return { success: false, message: '用法: /p rm <名称>' }
      }
      const name = args[1]
      const removed = await configManager.removeProject(name)
      if (!removed) {
        return { success: false, message: `项目 "${name}" 不存在` }
      }
      return { success: true, message: `项目 "${name}" 已移除` }
    }

    // /p <名称> [n] - 基于项目创建窗口
    const projectName = subCommand
    const project = configManager.getProject(projectName)
    if (!project) {
      return { success: false, message: `项目 "${projectName}" 不存在` }
    }

    const count = args[1] ? parseInt(args[1], 10) : 1
    if (isNaN(count) || count < 1 || count > 10) {
      return { success: false, message: '窗口数量必须在 1-10 之间' }
    }

    // 获取目标显示器
    const displays = await displayManager.getDisplays()
    const defaultDisplayIndex = configManager.getDefaultDisplay()
    const targetDisplay = displays.find((d) => d.index === defaultDisplayIndex) || displays[0]

    // 创建窗口并执行命令
    for (let i = 0; i < count; i++) {
      // 创建窗口时先 cd 到项目目录，再执行启动命令
      const startCommand = `cd "${project.path}" && ${project.command || 'claude'}`
      await client.createWindow(startCommand, targetDisplay)
    }

    // 刷新窗口列表
    const windowList = await client.getAllWindows()
    this.callbacks.onWindowsChange(windowList)

    // 自动布局
    if (configManager.getAutoLayout() && windowList.length > 0) {
      await this.applyLayout(windowList)
    }

    const msg = count === 1
      ? `已为项目 "${project.name}" 创建 1 个窗口`
      : `已为项目 "${project.name}" 创建 ${count} 个窗口`

    return { success: true, message: msg, action: { type: 'none' } }
  }

  /**
   * 应用布局
   */
  private async applyLayout(windows: WindowInfo[]): Promise<void> {
    const { configManager, displayManager, layoutManager, client } = this.deps

    // 获取默认显示器
    const displays = await displayManager.getDisplays()
    const defaultDisplayIndex = configManager.getDefaultDisplay()
    const targetDisplay = displays.find((d) => d.index === defaultDisplayIndex) || displays[0]
    if (!targetDisplay) return

    // 获取布局配置
    const layoutConfig = configManager.getLayoutConfig()

    // 计算布局
    const windowIds = windows.map((w) => w.id)
    const layouts: WindowLayout[] = layoutManager.calculateGridLayout(windowIds, targetDisplay, layoutConfig)

    // 应用布局
    await client.setMultipleWindowBounds(layouts)
  }
}
