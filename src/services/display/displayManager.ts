import { exec } from 'node:child_process'
import { promisify } from 'node:util'
import { runAppleScript } from 'run-applescript'
import type { Display } from './types.js'

const execAsync = promisify(exec)

// 存储高亮窗口 ID，用于关闭
const highlightWindows = new Map<number, string>()

export class DisplayManager {
  // 使用 Swift NSScreen API 获取显示器列表
  // 返回的坐标已转换为 Carbon 坐标系（AppleScript bounds 使用的坐标系）
  async getDisplays(): Promise<Display[]> {
    const swiftScript = `
import Cocoa

let screens = NSScreen.screens
let mainHeight = Int(NSScreen.main?.frame.height ?? 0)

for (i, screen) in screens.enumerated() {
    let frame = screen.visibleFrame
    let nsX = Int(frame.origin.x)
    let nsY = Int(frame.origin.y)
    let width = Int(frame.width)
    let height = Int(frame.height)
    // NSScreen 坐标系：原点在主屏左下角，Y 向上
    // Carbon 坐标系（AppleScript）：原点在主屏左上角，Y 向下
    let carbonY = mainHeight - nsY - height
    let isMain = screen == NSScreen.main
    print("\\(i)|\\(nsX)|\\(carbonY)|\\(width)|\\(height)|\\(isMain)")
}
`
    try {
      const { stdout } = await execAsync(`swift -e '${swiftScript}'`)
      const lines = stdout.trim().split('\n').filter((line) => line)
      return lines.map((line) => {
        const [index, x, y, width, height, isMain] = line.split('|')
        return {
          index: parseInt(index, 10),
          x: parseInt(x, 10),
          y: parseInt(y, 10),
          width: parseInt(width, 10),
          height: parseInt(height, 10),
          isMain: isMain === 'true',
        }
      })
    } catch {
      return []
    }
  }

  // 在指定显示器上创建高亮窗口
  async highlightDisplay(index: number): Promise<void> {
    // 如果已有高亮窗口，先关闭
    if (highlightWindows.has(index)) {
      await this.unhighlightDisplay(index)
    }

    const displays = await this.getDisplays()
    const display = displays.find((d) => d.index === index)
    if (!display) return

    // 坐标已经是 Carbon 坐标系（AppleScript bounds 使用的）
    // 直接计算窗口在显示器中央的位置
    const windowWidth = 400
    const windowHeight = 200
    const left = Math.round(display.x + (display.width - windowWidth) / 2)
    const top = Math.round(display.y + (display.height - windowHeight) / 2)
    const right = left + windowWidth
    const bottom = top + windowHeight

    const script = `
      tell application "iTerm2"
        set newWindow to (create window with default profile)
        set bounds of newWindow to {${left}, ${top}, ${right}, ${bottom}}
        tell current session of newWindow
          set background color to {0, 39321, 0}
          write text "echo '\\n\\n    ✓ 显示器 ${index}${display.isMain ? ' (主屏)' : ''}\\n\\n    ${display.width}x${display.height}\\n'"
        end tell
        return id of newWindow as text
      end tell
    `

    try {
      const windowId = await runAppleScript(script)
      highlightWindows.set(index, windowId)
    } catch {
      // 忽略创建失败
    }
  }

  // 关闭指定显示器的高亮窗口
  async unhighlightDisplay(index: number): Promise<void> {
    const windowId = highlightWindows.get(index)
    if (!windowId) return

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

    try {
      await runAppleScript(script)
      highlightWindows.delete(index)
    } catch {
      // 忽略关闭失败
    }
  }

  // 关闭所有高亮窗口
  async unhighlightAll(): Promise<void> {
    for (const index of highlightWindows.keys()) {
      await this.unhighlightDisplay(index)
    }
  }
}
