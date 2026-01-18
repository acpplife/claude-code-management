import { Box, Text } from 'ink'

interface StatusBarProps {
  hasInput?: boolean
  hasSuggestions?: boolean
}

export default function StatusBar({ hasInput = false, hasSuggestions = false }: StatusBarProps) {
  const getHelpText = () => {
    if (hasSuggestions) {
      return '↑↓ 选择命令  Enter 确认  Esc 取消'
    }
    if (hasInput) {
      return 'Enter 执行  Esc 清空  Tab 补全'
    }
    return '↑↓ 选择  Enter 激活  /? 帮助'
  }

  return (
    <Box paddingX={1}>
      <Text dimColor>{getHelpText()}</Text>
    </Box>
  )
}
