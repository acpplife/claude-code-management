// 窗口位置和大小
export interface WindowBounds {
  left: number
  top: number
  right: number
  bottom: number
}

// 布局配置
export interface LayoutConfig {
  autoLayout: boolean // 是否启用自动布局
  gap: number // 窗口间距
}

// 带窗口 ID 的布局信息
export interface WindowLayout {
  windowId: string
  bounds: WindowBounds
}

// 默认布局配置
export const DEFAULT_LAYOUT_CONFIG: LayoutConfig = {
  autoLayout: true,
  gap: 10,
}
