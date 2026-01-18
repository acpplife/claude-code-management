import { Box, Text } from 'ink'
import type { WindowInfo } from '../services/iterm/types.js'

interface WindowItemProps {
  window: WindowInfo
  index: number
  isSelected: boolean
}

export default function WindowItem({ window, index, isSelected }: WindowItemProps) {
  return (
    <Box>
      <Text color={isSelected ? 'blue' : 'gray'}>
        {isSelected ? '❯ ' : '  '}
      </Text>
      <Text color="cyan">[{index + 1}]</Text>
      <Text> </Text>
      <Text bold={isSelected} color={isSelected ? 'white' : undefined}>
        {window.name || 'Untitled'}
      </Text>
      <Text dimColor> (id: {window.id})</Text>
    </Box>
  )
}
