import type { Display } from "../display/types.js";
import type { LayoutConfig, WindowLayout } from "./types.js";

export class LayoutManager {
  // 计算网格布局
  // 根据窗口数量计算最佳行列数：cols = ceil(sqrt(count)), rows = ceil(count / cols)
  calculateGridLayout(
    windowIds: string[],
    display: Display,
    config: LayoutConfig,
  ): WindowLayout[] {
    const count = windowIds.length;
    if (count === 0) return [];

    const { gap } = config;

    // 计算行列数
    const cols = Math.ceil(Math.sqrt(count));
    const rows = Math.ceil(count / cols);

    // 计算可用区域（考虑间距）
    const availableWidth = display.width - gap * (cols + 1);
    // macOS 可能会将第一行窗口向下调整
    // 在第一行与后续行之间增加额外间距来吸收这个偏移
    const extraRowGap = rows > 1 ? 30 : 0;
    const availableHeight = display.height - gap * (rows + 1) - extraRowGap;

    // 计算每个窗口的宽高
    const cellWidth = Math.floor(availableWidth / cols);
    const cellHeight = Math.floor(availableHeight / rows);

    const layouts: WindowLayout[] = [];

    for (let i = 0; i < count; i++) {
      const row = Math.floor(i / cols);
      const col = i % cols;

      // 计算窗口位置（基于显示器坐标）
      const left = display.x + gap * (col + 1) + cellWidth * col;
      // 第二行及以后需要额外往下移 extraRowGap，以吸收第一行可能被系统调整的偏移
      const top =
        display.y +
        gap * (row + 1) +
        cellHeight * row +
        (row > 0 ? extraRowGap : 0);
      const right = left + cellWidth;
      const bottom = top + cellHeight;

      layouts.push({
        windowId: windowIds[i],
        bounds: { left, top, right, bottom },
      });
    }

    return layouts;
  }
}
