import { useState, useEffect, useRef } from 'react'
import { Box, Text, useInput } from 'ink'
import { DisplayManager } from '../services/display/index.js'
import { ConfigManager } from '../services/config/index.js'
import type { Display } from '../services/display/types.js'

interface SettingsProps {
  onExit: () => void
  configManager: ConfigManager
}

const displayManager = new DisplayManager()

// 设置项类型
type SettingSection = 'display' | 'layout'

export default function Settings({ onExit, configManager }: SettingsProps) {
  const [displays, setDisplays] = useState<Display[]>([])
  const [selectedDisplayIndex, setSelectedDisplayIndex] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const [savedDisplay, setSavedDisplay] = useState(0)
  const highlightedRef = useRef<number | null>(null)
  // 当前设置区域
  const [currentSection, setCurrentSection] = useState<SettingSection>('display')
  // 自动布局状态
  const [autoLayout, setAutoLayout] = useState(true)
  const [savedAutoLayout, setSavedAutoLayout] = useState(true)

  // 加载显示器列表和配置
  useEffect(() => {
    const init = async () => {
      setIsLoading(true)
      const displayList = await displayManager.getDisplays()
      setDisplays(displayList)
      const currentDefault = configManager.getDefaultDisplay()
      setSavedDisplay(currentDefault)
      setSelectedDisplayIndex(currentDefault < displayList.length ? currentDefault : 0)
      // 加载自动布局配置
      const currentAutoLayout = configManager.getAutoLayout()
      setAutoLayout(currentAutoLayout)
      setSavedAutoLayout(currentAutoLayout)
      setIsLoading(false)
      // 初始高亮当前选中的显示器
      if (displayList.length > 0) {
        const idx = currentDefault < displayList.length ? currentDefault : 0
        await displayManager.highlightDisplay(idx)
        highlightedRef.current = idx
      }
    }
    init()

    // 退出时清理高亮
    return () => {
      displayManager.unhighlightAll()
    }
  }, [configManager])

  useInput(async (input, key) => {
    if (key.escape) {
      // 退出设置，取消所有高亮
      await displayManager.unhighlightAll()
      onExit()
      return
    }

    // Tab 键切换设置区域
    if (key.tab) {
      setCurrentSection((prev) => (prev === 'display' ? 'layout' : 'display'))
      return
    }

    // Enter 键：保存配置并退出
    if (key.return) {
      await configManager.setDefaultDisplay(selectedDisplayIndex)
      await configManager.setAutoLayout(autoLayout)
      await displayManager.unhighlightAll()
      onExit()
      return
    }

    // 在布局区域，空格键切换自动布局
    if (currentSection === 'layout' && input === ' ') {
      setAutoLayout((prev) => !prev)
      return
    }

    // 在显示器区域，上下键切换显示器
    if (currentSection === 'display') {
      if (key.upArrow && selectedDisplayIndex > 0) {
        const newIndex = selectedDisplayIndex - 1
        // 切换高亮
        if (highlightedRef.current !== null) {
          await displayManager.unhighlightDisplay(highlightedRef.current)
        }
        await displayManager.highlightDisplay(newIndex)
        highlightedRef.current = newIndex
        setSelectedDisplayIndex(newIndex)
        return
      }

      if (key.downArrow && selectedDisplayIndex < displays.length - 1) {
        const newIndex = selectedDisplayIndex + 1
        // 切换高亮
        if (highlightedRef.current !== null) {
          await displayManager.unhighlightDisplay(highlightedRef.current)
        }
        await displayManager.highlightDisplay(newIndex)
        highlightedRef.current = newIndex
        setSelectedDisplayIndex(newIndex)
        return
      }
    }
  })

  if (isLoading) {
    return (
      <Box flexDirection="column">
        <Box borderStyle="single" borderColor="yellow" paddingX={1}>
          <Text color="yellow" bold>
            Settings
          </Text>
        </Box>
        <Box paddingX={1} paddingY={1}>
          <Text dimColor>加载配置...</Text>
        </Box>
      </Box>
    )
  }

  return (
    <Box flexDirection="column">
      <Box borderStyle="single" borderColor="yellow" paddingX={1}>
        <Text color="yellow" bold>
          Settings
        </Text>
      </Box>

      {/* 显示器设置区域 */}
      <Box flexDirection="column" paddingX={1} paddingY={1}>
        <Box marginBottom={1}>
          <Text bold color={currentSection === 'display' ? 'cyan' : undefined}>
            {currentSection === 'display' ? '▶ ' : '  '}
            新窗口默认显示器:
          </Text>
        </Box>
        {displays.length === 0 ? (
          <Box paddingLeft={2}>
            <Text color="red">无法检测到显示器</Text>
          </Box>
        ) : (
          displays.map((display) => {
            const isSelected = display.index === selectedDisplayIndex
            const isSaved = display.index === savedDisplay
            const isActive = currentSection === 'display'
            return (
              <Box key={display.index} paddingLeft={2}>
                <Text color={isActive && isSelected ? 'green' : undefined}>
                  {isActive && isSelected ? '> ' : '  '}
                  显示器 {display.index}
                  {display.isMain ? ' (主屏)' : ''}
                  <Text dimColor>
                    {' '}
                    - {display.width}x{display.height}
                  </Text>
                  {isSaved && !isSelected && <Text color="gray"> [当前配置]</Text>}
                  {isSelected && isSaved && <Text color="green"> [当前配置]</Text>}
                  {isSelected && !isSaved && <Text color="yellow"> [已修改]</Text>}
                </Text>
              </Box>
            )
          })
        )}
      </Box>

      {/* 布局设置区域 */}
      <Box flexDirection="column" paddingX={1} paddingY={1}>
        <Box marginBottom={1}>
          <Text bold color={currentSection === 'layout' ? 'cyan' : undefined}>
            {currentSection === 'layout' ? '▶ ' : '  '}
            布局设置:
          </Text>
        </Box>
        <Box paddingLeft={2}>
          <Text color={currentSection === 'layout' ? 'green' : undefined}>
            {currentSection === 'layout' ? '> ' : '  '}
            自动布局: {autoLayout ? '开启' : '关闭'}
            {autoLayout !== savedAutoLayout && <Text color="yellow"> [已修改]</Text>}
            {currentSection === 'layout' && <Text dimColor> (空格切换)</Text>}
          </Text>
        </Box>
      </Box>

      <Box borderStyle="single" borderColor="gray" paddingX={1} marginTop={1}>
        <Text dimColor>Tab 切换区域 ↑↓ 切换选项 空格 切换开关 Enter 保存 Esc 取消</Text>
      </Box>
    </Box>
  )
}
