import type { StorageSnapshot } from "./ipc-contract"

export type WindowBootstrap = {
  windowID: string
  version: string
  /** 上次持久化的主题模式，用于首屏内联脚本消除闪烁 */
  theme: "light" | "dark" | "system"
  platform: "win32" | "darwin" | "linux"
  /** 是否打包运行 */
  packaged: boolean
}

export type AppBridge = {
  windowID: string
  bootstrap: WindowBootstrap
  snapshot: Promise<StorageSnapshot>
}
