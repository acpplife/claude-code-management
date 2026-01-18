// 显示器信息
export interface Display {
  index: number
  x: number // 左上角 X 坐标
  y: number // 左上角 Y 坐标（macOS 坐标系）
  width: number
  height: number
  isMain: boolean
}
