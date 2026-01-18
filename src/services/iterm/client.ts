import { runAppleScript } from 'run-applescript'
import type { WindowInfo } from './types.js'
import type { Display } from '../display/types.js'
import type { WindowBounds, WindowLayout } from '../layout/types.js'

export class ITermClient {
  async isITermRunning(): Promise<boolean> {
    const script = `
      tell application "System Events"
        return (name of processes) contains "iTerm2"
      end tell
    `
    try {
      const result = await runAppleScript(script)
      return result === 'true'
    } catch {
      return false
    }
  }

  async getAllWindows(): Promise<WindowInfo[]> {
    const script = `
      tell application "iTerm2"
        set windowList to {}
        repeat with w in windows
          set windowInfo to (id of w as text) & "|||" & (name of w)
          set end of windowList to windowInfo
        end repeat
        return windowList
      end tell
    `
    try {
      const result = await runAppleScript(script)
      if (!result || result === '') return []

      const items = result.split(', ')
      return items.map((item: string) => {
        const [id, name] = item.split('|||')
        return { id: id || '', name: name || 'Untitled' }
      })
    } catch {
      return []
    }
  }

  async createWindow(command?: string, display?: Display): Promise<string> {
    const cmd = command || 'claude'

    // 如果指定了显示器，计算窗口位置（坐标已经是 Carbon 坐标系）
    let boundsScript = ''
    if (display) {
      const windowWidth = 900
      const windowHeight = 700
      const left = Math.round(display.x + (display.width - windowWidth) / 2)
      const top = Math.round(display.y + (display.height - windowHeight) / 2)
      const right = left + windowWidth
      const bottom = top + windowHeight
      boundsScript = `set bounds of newWindow to {${left}, ${top}, ${right}, ${bottom}}`
    }

    const script = `
      tell application "iTerm2"
        set newWindow to (create window with default profile)
        ${boundsScript}
        tell current session of newWindow
          write text "${cmd}"
        end tell
        return id of newWindow as text
      end tell
    `
    const result = await runAppleScript(script)
    return result
  }

  async activateWindow(windowId: string): Promise<boolean> {
    const script = `
      tell application "iTerm2"
        repeat with w in windows
          if (id of w as text) is "${windowId}" then
            select w
            activate
            return "true"
          end if
        end repeat
        return "false"
      end tell
    `
    const result = await runAppleScript(script)
    return result === 'true'
  }

  async closeWindow(windowId: string): Promise<boolean> {
    const script = `
      tell application "iTerm2"
        repeat with w in windows
          if (id of w as text) is "${windowId}" then
            close w
            return "true"
          end if
        end repeat
        return "false"
      end tell
    `
    const result = await runAppleScript(script)
    return result === 'true'
  }

  // 高亮窗口（改变背景色为深绿）- 不改变焦点，直接设置属性
  async highlightWindow(windowId: string): Promise<boolean> {
    // RGB 范围 0-65535，深绿色 #003300 = {0, 13107, 0}
    const script = `
      tell application "iTerm2"
        repeat with w in windows
          if (id of w as text) is "${windowId}" then
            tell current session of w
              set background color to {0, 13107, 0}
            end tell
            return "true"
          end if
        end repeat
        return "false"
      end tell
    `
    try {
      const result = await runAppleScript(script)
      return result === 'true'
    } catch {
      return false
    }
  }

  // 取消高亮（恢复黑色背景）- 直接设置属性
  async unhighlightWindow(windowId: string): Promise<boolean> {
    // RGB 范围 0-65535，黑色 = {0, 0, 0}
    const script = `
      tell application "iTerm2"
        repeat with w in windows
          if (id of w as text) is "${windowId}" then
            tell current session of w
              set background color to {0, 0, 0}
            end tell
            return "true"
          end if
        end repeat
        return "false"
      end tell
    `
    try {
      const result = await runAppleScript(script)
      return result === 'true'
    } catch {
      return false
    }
  }

  // 设置单个窗口的位置和大小
  async setWindowBounds(windowId: string, bounds: WindowBounds): Promise<boolean> {
    const { left, top, right, bottom } = bounds
    const script = `
      tell application "iTerm2"
        repeat with w in windows
          if (id of w as text) is "${windowId}" then
            set bounds of w to {${left}, ${top}, ${right}, ${bottom}}
            return "true"
          end if
        end repeat
        return "false"
      end tell
    `
    try {
      const result = await runAppleScript(script)
      return result === 'true'
    } catch {
      return false
    }
  }

  // 批量设置多个窗口的位置和大小（性能优化）
  async setMultipleWindowBounds(layouts: WindowLayout[]): Promise<boolean> {
    if (layouts.length === 0) return true

    // 构建批量设置的 AppleScript
    const setBoundsStatements = layouts
      .map(({ windowId, bounds }) => {
        const { left, top, right, bottom } = bounds
        return `
          if (id of w as text) is "${windowId}" then
            set bounds of w to {${left}, ${top}, ${right}, ${bottom}}
          end if
        `
      })
      .join('\n')

    const script = `
      tell application "iTerm2"
        repeat with w in windows
          ${setBoundsStatements}
        end repeat
        return "true"
      end tell
    `
    try {
      const result = await runAppleScript(script)
      return result === 'true'
    } catch {
      return false
    }
  }
}
