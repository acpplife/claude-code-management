import { Box, Text } from 'ink'

interface CommandSuggestionsProps {
  suggestions: string[]
  selectedIndex: number
  visible: boolean
}

/**
 * 命令建议下拉列表组件
 * 显示匹配的命令列表，当前选中项使用反色高亮
 */
export default function CommandSuggestions({
  suggestions,
  selectedIndex,
  visible,
}: CommandSuggestionsProps) {
  if (!visible || suggestions.length === 0) {
    return null
  }

  return (
    <Box flexDirection="column" marginLeft={3} marginTop={0}>
      {suggestions.map((cmd, index) => (
        <Box key={cmd}>
          {index === selectedIndex ? (
            <Text inverse>{cmd}</Text>
          ) : (
            <Text color="gray">{cmd}</Text>
          )}
        </Box>
      ))}
    </Box>
  )
}
