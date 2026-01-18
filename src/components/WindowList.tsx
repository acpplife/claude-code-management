import { Box, Text } from 'ink'
import type { WindowInfo } from '../services/iterm/types.js'
import WindowItem from './WindowItem.js'

interface WindowListProps {
  windows: WindowInfo[]
  selectedIndex: number
}

export default function WindowList({ windows, selectedIndex }: WindowListProps) {
  if (windows.length === 0) {
    return (
      <Box paddingY={1}>
        <Text dimColor>没有找到 iTerm2 窗口。按 c 创建新窗口。</Text>
      </Box>
    )
  }

  return (
    <Box flexDirection="column" paddingY={1}>
      {windows.map((window, index) => (
        <WindowItem
          key={window.id}
          window={window}
          index={index}
          isSelected={index === selectedIndex}
        />
      ))}
    </Box>
  )
}
