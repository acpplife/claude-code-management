// 项目定义
export interface Project {
  name: string       // 项目名（默认取目录名）
  path: string       // 目录路径
  command?: string   // 启动命令，默认 "claude"
}

// 配置文件结构
export interface CcmConfig {
  version: string
  defaultDisplay: number
  windowDefaults: {
    width: number
    height: number
  }
  layout: {
    autoLayout: boolean // 是否启用自动布局
    gap: number // 窗口间距
  }
  projects: Project[] // 项目列表
}

// 默认配置
export const DEFAULT_CONFIG: CcmConfig = {
  version: '1.0.0',
  defaultDisplay: 0,
  windowDefaults: {
    width: 900,
    height: 700,
  },
  layout: {
    autoLayout: true,
    gap: 0,
  },
  projects: [],
}
