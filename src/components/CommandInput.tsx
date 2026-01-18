import { Box, Text } from 'ink'

interface CommandInputProps {
  value: string
  message?: string
  messageType?: 'info' | 'error' | 'success'
}

/**
 * 命令输入框组件
 * 带边框的输入框样式
 */
export default function CommandInput({ value, message, messageType = 'info' }: CommandInputProps) {
  // 根据消息类型确定颜色
  const getMessageColor = () => {
    switch (messageType) {
      case 'error':
        return 'red'
      case 'success':
        return 'green'
      default:
        return 'gray'
    }
  }

  return (
    <Box flexDirection="column" marginTop={1}>
      {/* 消息显示 */}
      {message && (
        <Box marginBottom={0}>
          <Text color={getMessageColor()}>{message}</Text>
        </Box>
      )}

      {/* 输入框 */}
      <Box
        borderStyle="round"
        borderColor="gray"
        paddingX={1}
      >
        <Text color="green" bold>&gt; </Text>
        <Text>{value}</Text>
        <Text inverse> </Text>
      </Box>
    </Box>
  )
}
