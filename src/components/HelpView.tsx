import { Box, Text, useInput } from 'ink'
import { COMMAND_HELP } from '../services/command/types.js'

interface HelpViewProps {
  onExit: () => void
}

/**
 * 帮助界面组件
 */
export default function HelpView({ onExit }: HelpViewProps) {
  useInput((input, key) => {
    // 任意键返回
    if (input || key.escape || key.return) {
      onExit()
    }
  })

  return (
    <Box flexDirection="column" padding={1}>
      {/* 标题 */}
      <Box marginBottom={1}>
        <Text bold color="cyan">CCM 命令帮助</Text>
      </Box>

      {/* 命令列表 */}
      <Box flexDirection="column">
        {COMMAND_HELP.map((cmd) => (
          <Box key={cmd.name} marginBottom={0}>
            <Box width={12}>
              <Text color="yellow">{cmd.usage}</Text>
            </Box>
            <Text>{cmd.description}</Text>
          </Box>
        ))}
      </Box>

      {/* 操作说明 */}
      <Box marginTop={1} flexDirection="column">
        <Text dimColor>────────────────────────────────</Text>
        <Box marginTop={0}>
          <Text dimColor>交互方式: </Text>
          <Text>↑↓ 选择窗口  Enter 激活窗口</Text>
        </Box>
        <Box>
          <Text dimColor>命令格式: </Text>
          <Text>/命令 [参数]</Text>
        </Box>
      </Box>

      {/* 返回提示 */}
      <Box marginTop={1}>
        <Text dimColor>按任意键返回...</Text>
      </Box>
    </Box>
  )
}
