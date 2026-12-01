import { createSimpleContext } from "@app/ui/context"

/** 平台存储的最小读写面：桌面端落到主进程 .dat，Web/测试落到 localStorage 或内存。 */
export type StorageLike = {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
}

export type PlatformOS = "macos" | "windows" | "linux"

export type Platform = {
  kind: "desktop" | "web"
  os?: PlatformOS
  /** 稳定的窗口标识；存储按它分文件，刷新后不变 */
  windowID: string
  version?: string
  /** 是否打包运行：开发环境下「重启应用」不可用 */ 
  packaged: boolean
  storage: StorageLike
  openExternal(url: string): void
  reload(): void
  /** 打包后真正重启进程；开发环境退化为重载窗口 */
  restart(): void
  /** 把解析后的主题同步给宿主（桌面端用于原生标题栏配色） */
  applyTheme(mode: "light" | "dark"): void
}

export const { use: usePlatform, provider: PlatformProvider } = createSimpleContext<Platform, { value: Platform }>({
  name: "Platform",
  init: (props) => props.value,
})
