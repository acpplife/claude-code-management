import { Box, Text } from 'ink'

interface HeaderProps {
  windowCount: number
}

export default function Header({ windowCount }: HeaderProps) {
  return (
    <Box borderStyle="single" borderColor="cyan" paddingX={1}>
      <Text color="cyan" bold>CCM</Text>
      <Text> - Claude Code Manager</Text>
      <Box flexGrow={1} />
      <Text dimColor>{windowCount} 个窗口</Text>
    </Box>
  )
}
