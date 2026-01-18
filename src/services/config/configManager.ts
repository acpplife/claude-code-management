import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { existsSync } from 'node:fs'
import type { CcmConfig, Project } from './types.js'
import { DEFAULT_CONFIG } from './types.js'

const CONFIG_DIR = join(homedir(), '.ccm')
const CONFIG_FILE = join(CONFIG_DIR, 'config.json')

export class ConfigManager {
  private config: CcmConfig = { ...DEFAULT_CONFIG }

  // 加载配置文件
  async load(): Promise<CcmConfig> {
    try {
      if (!existsSync(CONFIG_FILE)) {
        return this.config
      }
      const content = await readFile(CONFIG_FILE, 'utf-8')
      const loaded = JSON.parse(content) as Partial<CcmConfig>
      // 合并默认配置和加载的配置
      this.config = {
        ...DEFAULT_CONFIG,
        ...loaded,
        windowDefaults: {
          ...DEFAULT_CONFIG.windowDefaults,
          ...loaded.windowDefaults,
        },
        layout: {
          ...DEFAULT_CONFIG.layout,
          ...loaded.layout,
        },
        projects: loaded.projects || [],
      }
      return this.config
    } catch {
      return this.config
    }
  }

  // 保存配置文件
  async save(config: CcmConfig): Promise<void> {
    try {
      // 确保目录存在
      if (!existsSync(CONFIG_DIR)) {
        await mkdir(CONFIG_DIR, { recursive: true })
      }
      await writeFile(CONFIG_FILE, JSON.stringify(config, null, 2), 'utf-8')
      this.config = config
    } catch {
      // 忽略保存失败
    }
  }

  // 获取默认显示器索引
  getDefaultDisplay(): number {
    return this.config.defaultDisplay
  }

  // 设置默认显示器
  async setDefaultDisplay(index: number): Promise<void> {
    this.config.defaultDisplay = index
    await this.save(this.config)
  }

  // 获取当前配置
  getConfig(): CcmConfig {
    return this.config
  }

  // 获取自动布局开关状态
  getAutoLayout(): boolean {
    return this.config.layout.autoLayout
  }

  // 设置自动布局开关
  async setAutoLayout(enabled: boolean): Promise<void> {
    this.config.layout.autoLayout = enabled
    await this.save(this.config)
  }

  // 获取布局间距
  getLayoutGap(): number {
    return this.config.layout.gap
  }

  // 获取布局配置
  getLayoutConfig(): { autoLayout: boolean; gap: number } {
    return this.config.layout
  }

  // ==================== 项目管理 ====================

  // 获取所有项目
  getProjects(): Project[] {
    return this.config.projects
  }

  // 根据名称获取项目
  getProject(name: string): Project | undefined {
    return this.config.projects.find(
      (p) => p.name.toLowerCase() === name.toLowerCase()
    )
  }

  // 添加项目
  async addProject(path: string, name?: string, command?: string): Promise<{ success: boolean; name?: string; error?: string }> {
    // 展开 ~ 为用户目录
    const expandedPath = path.startsWith('~')
      ? path.replace('~', homedir())
      : path

    // 检查路径是否存在
    if (!existsSync(expandedPath)) {
      return { success: false, error: `路径不存在: ${path}` }
    }

    // 获取目录名作为默认项目名
    const dirName = expandedPath.split('/').filter(Boolean).pop() || 'unnamed'
    const projectName = name || dirName

    // 检查是否已存在
    if (this.getProject(projectName)) {
      return { success: false, error: `项目 "${projectName}" 已存在` }
    }

    // 添加项目
    const project: Project = {
      name: projectName,
      path: expandedPath,
    }
    if (command) {
      project.command = command
    }

    this.config.projects.push(project)
    await this.save(this.config)

    return { success: true, name: projectName }
  }

  // 移除项目
  async removeProject(name: string): Promise<boolean> {
    const index = this.config.projects.findIndex(
      (p) => p.name.toLowerCase() === name.toLowerCase()
    )

    if (index === -1) {
      return false
    }

    this.config.projects.splice(index, 1)
    await this.save(this.config)
    return true
  }

  // 获取项目名称列表（用于补全）
  getProjectNames(): string[] {
    return this.config.projects.map((p) => p.name)
  }
}
