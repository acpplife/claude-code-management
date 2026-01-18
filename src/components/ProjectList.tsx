import { Box, Text, useInput } from 'ink'
import type { Project } from '../services/config/types.js'

interface ProjectListProps {
  projects: Project[]
  onExit: () => void
}

/**
 * 项目列表组件
 */
export default function ProjectList({ projects, onExit }: ProjectListProps) {
  useInput((input, key) => {
    // Esc 或 q 返回
    if (key.escape || input === 'q') {
      onExit()
    }
  })

  return (
    <Box flexDirection="column" padding={1}>
      {/* 标题 */}
      <Box marginBottom={1}>
        <Text bold color="cyan">项目列表</Text>
        <Text dimColor> ({projects.length} 个)</Text>
      </Box>

      {/* 项目列表 */}
      {projects.length === 0 ? (
        <Box flexDirection="column">
          <Text dimColor>暂无项目</Text>
          <Box marginTop={1}>
            <Text dimColor>添加项目: </Text>
            <Text color="yellow">/p add ~/path/to/project</Text>
          </Box>
        </Box>
      ) : (
        <Box flexDirection="column">
          {projects.map((project, index) => (
            <Box key={project.name}>
              <Box width={4}>
                <Text color="gray">{index + 1}.</Text>
              </Box>
              <Box width={16}>
                <Text color="green" bold>{project.name}</Text>
              </Box>
              <Text dimColor>{project.path}</Text>
              {project.command && project.command !== 'claude' && (
                <Text color="gray"> ({project.command})</Text>
              )}
            </Box>
          ))}
        </Box>
      )}

      {/* 使用说明 */}
      <Box marginTop={1} flexDirection="column">
        <Text dimColor>────────────────────────────────</Text>
        <Box>
          <Text dimColor>创建窗口: </Text>
          <Text>/p {'<名称>'} [数量]</Text>
        </Box>
        <Box>
          <Text dimColor>添加项目: </Text>
          <Text>/p add {'<路径>'}</Text>
        </Box>
        <Box>
          <Text dimColor>移除项目: </Text>
          <Text>/p rm {'<名称>'}</Text>
        </Box>
      </Box>

      {/* 返回提示 */}
      <Box marginTop={1}>
        <Text dimColor>按 Esc 或 q 返回...</Text>
      </Box>
    </Box>
  )
}
