import { useState, useEffect, useCallback, useRef, useMemo } from 'react'
import { Box, useApp, useInput } from 'ink'
import { ITermClient } from '../services/iterm/client.js'
import { ConfigManager } from '../services/config/index.js'
import { DisplayManager } from '../services/display/index.js'
import { LayoutManager } from '../services/layout/index.js'
import { parseCommand, CommandExecutor, getCommandSuggestions, getProjectSuggestions } from '../services/command/index.js'
import type { WindowInfo } from '../services/iterm/types.js'
import Header from './Header.js'
import WindowList from './WindowList.js'
import StatusBar from './StatusBar.js'
import CommandInput from './CommandInput.js'
import CommandSuggestions from './CommandSuggestions.js'
import Settings from './Settings.js'
import HelpView from './HelpView.js'
import ProjectList from './ProjectList.js'

// 服务实例
const client = new ITermClient()
const configManager = new ConfigManager()
const displayManager = new DisplayManager()
const layoutManager = new LayoutManager()

// 视图类型
type ViewType = 'main' | 'settings' | 'help' | 'projects'

export default function App() {
  const { exit } = useApp()

  // 窗口状态
  const [windows, setWindows] = useState<WindowInfo[]>([])
  const [selectedIndex, setSelectedIndex] = useState(0)
  const [isLoading, setIsLoading] = useState(true)

  // 输入状态
  const [inputValue, setInputValue] = useState('')
  const [message, setMessage] = useState<{ text: string; type: 'info' | 'error' | 'success' } | null>(null)
  const [suggestionIndex, setSuggestionIndex] = useState(0)

  // 命令建议（派生状态）
  const suggestions = useMemo(() => {
    if (!inputValue.startsWith('/') || inputValue.includes(' ')) {
      return []
    }
    return getCommandSuggestions(inputValue)
  }, [inputValue])

  const showSuggestions = suggestions.length > 0

  // 视图状态
  const [currentView, setCurrentView] = useState<ViewType>('main')

  // 高亮窗口记录
  const highlightedWindowRef = useRef<string | null>(null)

  // 命令执行器
  const executor = useMemo(() => {
    return new CommandExecutor(
      { client, configManager, displayManager, layoutManager },
      {
        onWindowsChange: setWindows,
        onSelectedIndexChange: setSelectedIndex,
        onMessage: (msg) => setMessage({ text: msg, type: 'info' }),
      }
    )
  }, [])

  // 加载窗口列表
  const loadWindows = useCallback(async () => {
    setIsLoading(true)
    const windowList = await client.getAllWindows()
    setWindows(windowList)
    setIsLoading(false)
    if (windowList.length > 0 && selectedIndex >= windowList.length) {
      setSelectedIndex(windowList.length - 1)
    }
  }, [selectedIndex])

  // 清理高亮
  const clearHighlight = useCallback(async () => {
    if (highlightedWindowRef.current) {
      await client.unhighlightWindow(highlightedWindowRef.current)
      highlightedWindowRef.current = null
    }
  }, [])

  // 显示消息（自动清除）
  const showMessage = useCallback((text: string, type: 'info' | 'error' | 'success' = 'info') => {
    setMessage({ text, type })
    setTimeout(() => setMessage(null), 3000)
  }, [])

  // 执行命令
  const executeCommand = useCallback(async (input: string) => {
    const parseResult = parseCommand(input)

    if (!parseResult.ok) {
      showMessage(parseResult.error, 'error')
      return
    }

    const result = await executor.execute(parseResult.command, {
      windows,
      selectedIndex,
    })

    // 处理执行结果
    if (!result.success && result.message) {
      showMessage(result.message, 'error')
    } else if (result.message) {
      showMessage(result.message, 'success')
    }

    // 处理 UI 行为
    if (result.action) {
      switch (result.action.type) {
        case 'quit':
          await clearHighlight()
          exit()
          break
        case 'showSettings':
          await clearHighlight()
          setCurrentView('settings')
          break
        case 'showHelp':
          setCurrentView('help')
          break
        case 'showProjects':
          setCurrentView('projects')
          break
      }
    }

    // 清空输入
    setInputValue('')
  }, [windows, selectedIndex, executor, showMessage, clearHighlight, exit])

  // Tab 补全
  const handleTabComplete = useCallback(() => {
    if (!inputValue.startsWith('/')) {
      return
    }

    // 解析当前输入
    const parts = inputValue.slice(1).split(/\s+/)

    if (parts.length <= 1) {
      // 补全命令名
      const suggestions = getCommandSuggestions(inputValue)
      if (suggestions.length === 1) {
        setInputValue(suggestions[0] + ' ')
      }
    } else if (parts[0] === 'p' && parts.length === 2) {
      // 补全项目名
      const projectNames = configManager.getProjectNames()
      const suggestions = getProjectSuggestions(parts[1], projectNames)
      if (suggestions.length === 1) {
        setInputValue(`/p ${suggestions[0]} `)
      }
    }
  }, [inputValue])

  // 初始化
  useEffect(() => {
    const init = async () => {
      await configManager.load()
      await loadWindows()
    }
    init()
  }, [])

  // 退出时清理
  useEffect(() => {
    return () => {
      if (highlightedWindowRef.current) {
        client.unhighlightWindow(highlightedWindowRef.current)
      }
    }
  }, [])

  // 处理键盘输入
  useInput(async (input, key) => {
    // 在主视图中处理输入
    if (currentView !== 'main') return

    // Esc 清空输入
    if (key.escape) {
      if (inputValue) {
        setInputValue('')
        setMessage(null)
      }
      return
    }

    // Enter 执行命令或激活窗口
    if (key.return) {
      if (showSuggestions) {
        // 有建议时填充选中项
        setInputValue(suggestions[suggestionIndex] + ' ')
        setSuggestionIndex(0)
      } else if (inputValue.trim()) {
        await executeCommand(inputValue.trim())
      } else if (windows[selectedIndex]) {
        // 空输入时激活选中的窗口
        await clearHighlight()
        await client.activateWindow(windows[selectedIndex].id)
      }
      return
    }

    // Tab 补全
    if (key.tab) {
      if (showSuggestions && suggestions.length === 1) {
        // 单项建议时直接填充
        setInputValue(suggestions[0] + ' ')
        setSuggestionIndex(0)
      } else {
        handleTabComplete()
      }
      return
    }

    // Backspace 删除字符
    if (key.backspace || key.delete) {
      setInputValue((prev) => prev.slice(0, -1))
      setSuggestionIndex(0)
      return
    }

    // 方向键处理
    if (key.upArrow) {
      if (showSuggestions) {
        // 有建议时在列表中向上移动（循环）
        setSuggestionIndex((prev) => (prev > 0 ? prev - 1 : suggestions.length - 1))
      } else if (!inputValue && selectedIndex > 0) {
        // 无输入时导航窗口
        const newIndex = selectedIndex - 1
        if (highlightedWindowRef.current) {
          await client.unhighlightWindow(highlightedWindowRef.current)
        }
        await client.highlightWindow(windows[newIndex].id)
        highlightedWindowRef.current = windows[newIndex].id
        setSelectedIndex(newIndex)

        const windowId = windows[newIndex].id
        setTimeout(async () => {
          if (highlightedWindowRef.current === windowId) {
            await client.unhighlightWindow(windowId)
            highlightedWindowRef.current = null
          }
        }, 800)
      }
      return
    }

    if (key.downArrow) {
      if (showSuggestions) {
        // 有建议时在列表中向下移动（循环）
        setSuggestionIndex((prev) => (prev < suggestions.length - 1 ? prev + 1 : 0))
      } else if (!inputValue && selectedIndex < windows.length - 1) {
        // 无输入时导航窗口
        const newIndex = selectedIndex + 1
        if (highlightedWindowRef.current) {
          await client.unhighlightWindow(highlightedWindowRef.current)
        }
        await client.highlightWindow(windows[newIndex].id)
        highlightedWindowRef.current = windows[newIndex].id
        setSelectedIndex(newIndex)

        const windowId = windows[newIndex].id
        setTimeout(async () => {
          if (highlightedWindowRef.current === windowId) {
            await client.unhighlightWindow(windowId)
            highlightedWindowRef.current = null
          }
        }, 800)
      }
      return
    }

    // 可打印字符：添加到输入
    if (input && input.length === 1 && !key.ctrl && !key.meta) {
      setInputValue((prev) => prev + input)
      setSuggestionIndex(0)
    }
  })

  // 渲染设置界面
  if (currentView === 'settings') {
    return (
      <Settings
        onExit={() => setCurrentView('main')}
        configManager={configManager}
      />
    )
  }

  // 渲染帮助界面
  if (currentView === 'help') {
    return <HelpView onExit={() => setCurrentView('main')} />
  }

  // 渲染项目列表
  if (currentView === 'projects') {
    return (
      <ProjectList
        projects={configManager.getProjects()}
        onExit={() => setCurrentView('main')}
      />
    )
  }

  // 渲染加载状态
  if (isLoading && windows.length === 0) {
    return (
      <Box>
        <Header windowCount={0} />
      </Box>
    )
  }

  // 渲染主界面
  return (
    <Box flexDirection="column">
      <Header windowCount={windows.length} />
      <WindowList windows={windows} selectedIndex={selectedIndex} />
      <CommandInput
        value={inputValue}
        message={message?.text}
        messageType={message?.type}
      />
      <CommandSuggestions
        suggestions={suggestions}
        selectedIndex={suggestionIndex}
        visible={showSuggestions}
      />
      <StatusBar hasInput={inputValue.length > 0} hasSuggestions={showSuggestions} />
    </Box>
  )
}
