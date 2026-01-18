// 命令解析器

import type { ParsedCommand, CommandName } from './types.js'
import { COMMAND_ALIASES } from './types.js'

// 解析结果
export type ParseResult =
  | { ok: true; command: ParsedCommand }
  | { ok: false; error: string }

/**
 * 解析斜杠命令
 * 支持格式：/c, /c 3, /p add ~/path, /p myapp 2
 */
export function parseCommand(input: string): ParseResult {
  const trimmed = input.trim()

  // 必须以 / 开头
  if (!trimmed.startsWith('/')) {
    return { ok: false, error: '命令必须以 / 开头' }
  }

  // 去掉开头的 /
  const content = trimmed.slice(1)

  if (!content) {
    return { ok: false, error: '命令不能为空' }
  }

  // 分割命令和参数
  const parts = content.split(/\s+/)
  const cmdPart = parts[0].toLowerCase()
  const args = parts.slice(1)

  // 查找命令名
  const commandName = resolveCommandName(cmdPart)

  if (!commandName) {
    return { ok: false, error: `未知命令: /${cmdPart}` }
  }

  return {
    ok: true,
    command: {
      name: commandName,
      args,
      raw: trimmed,
    },
  }
}

/**
 * 解析命令名称（支持别名和全名）
 */
function resolveCommandName(input: string): CommandName | null {
  // 先检查是否是别名
  if (input in COMMAND_ALIASES) {
    return COMMAND_ALIASES[input]
  }

  // 再检查是否是全名
  const fullNames: CommandName[] = [
    'create', 'delete', 'layout', 'refresh',
    'settings', 'quit', 'project', 'help',
  ]

  if (fullNames.includes(input as CommandName)) {
    return input as CommandName
  }

  return null
}

/**
 * 获取命令补全建议
 */
export function getCommandSuggestions(partial: string): string[] {
  if (!partial.startsWith('/')) {
    return []
  }

  const input = partial.slice(1).toLowerCase()

  // 所有可用命令
  const allCommands = [
    '/create', '/delete', '/layout', '/refresh',
    '/settings', '/quit', '/project', '/help',
  ]

  if (!input) {
    return allCommands
  }

  return allCommands.filter((cmd) => cmd.startsWith('/' + input))
}

/**
 * 获取项目名补全建议
 */
export function getProjectSuggestions(partial: string, projectNames: string[]): string[] {
  if (!partial) {
    return projectNames
  }

  const lower = partial.toLowerCase()
  return projectNames.filter((name) => name.toLowerCase().startsWith(lower))
}
