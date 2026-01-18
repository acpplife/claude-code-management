// 命令类型定义

// 命令名称枚举
export type CommandName =
  | 'create'    // /c - 创建窗口
  | 'delete'    // /d - 关闭窗口
  | 'layout'    // /l - 重新布局
  | 'refresh'   // /r - 刷新列表
  | 'settings'  // /s - 设置
  | 'quit'      // /q - 退出
  | 'project'   // /p - 项目管理
  | 'help'      // /? - 帮助

// 解析后的命令
export interface ParsedCommand {
  name: CommandName
  args: string[]
  raw: string
}

// 命令执行结果
export interface CommandResult {
  success: boolean
  message?: string
  // 用于控制 UI 状态
  action?: CommandAction
}

// 命令触发的 UI 行为
export type CommandAction =
  | { type: 'quit' }
  | { type: 'showSettings' }
  | { type: 'showProjects' }
  | { type: 'showHelp' }
  | { type: 'refresh' }
  | { type: 'none' }

// 命令别名映射（已弃用，保留空对象以保持兼容性）
export const COMMAND_ALIASES: Record<string, CommandName> = {}

// 命令帮助信息
export interface CommandHelp {
  name: CommandName
  alias: string
  usage: string
  description: string
  examples?: string[]
}

export const COMMAND_HELP: CommandHelp[] = [
  {
    name: 'create',
    alias: 'c',
    usage: '/create [n]',
    description: '创建窗口',
    examples: ['/create', '/create 3'],
  },
  {
    name: 'delete',
    alias: 'd',
    usage: '/delete [n]',
    description: '关闭窗口',
    examples: ['/delete', '/delete 2'],
  },
  {
    name: 'layout',
    alias: 'l',
    usage: '/layout',
    description: '重新布局所有窗口',
  },
  {
    name: 'refresh',
    alias: 'r',
    usage: '/refresh',
    description: '刷新窗口列表',
  },
  {
    name: 'settings',
    alias: 's',
    usage: '/settings',
    description: '打开设置',
  },
  {
    name: 'project',
    alias: 'p',
    usage: '/project [子命令]',
    description: '项目管理',
    examples: ['/project', '/project add ~/projects/myapp', '/project rm myapp', '/project myapp 2'],
  },
  {
    name: 'help',
    alias: '?',
    usage: '/help',
    description: '显示帮助',
  },
  {
    name: 'quit',
    alias: 'q',
    usage: '/quit',
    description: '退出程序',
  },
]
