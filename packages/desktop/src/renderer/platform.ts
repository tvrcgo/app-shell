import type { Platform, PlatformOS, StorageLike } from "@app/app/desktop"
import type { DesktopSession } from "./ipc-client"

const writeDelay = 100

function toOS(platform: string): PlatformOS {
  if (platform === "darwin") return "macos"
  if (platform === "win32") return "windows"

  return "linux"
}

/**
 * 渲染层存储：启动时用主进程快照填满内存，读是同步的；写按 key 合并后走 RPC。
 * 上层（persisted）只看到 getItem/setItem，不关心数据最终落在哪个文件。
 */
function createStorage(session: DesktopSession): StorageLike {
  const memory = new Map<string, string>()

  for (const [key, value] of Object.entries(session.snapshot.global)) memory.set(`global:${key}`, value)
  for (const [key, value] of Object.entries(session.snapshot.window)) memory.set(`window:${key}`, value)

  const timers = new Map<string, ReturnType<typeof setTimeout>>()

  const flushKey = (key: string) => {
    const timer = timers.get(key)

    if (timer) clearTimeout(timer)
    timers.delete(key)

    const value = memory.get(key)

    if (value === undefined) return
    void session.rpc.request("storage.set", { key, value })
  }

  const flushAll = () => {
    for (const key of [...timers.keys()]) flushKey(key)
  }

  window.addEventListener("pagehide", flushAll)
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") flushAll()
  })

  return {
    getItem: (key) => memory.get(key) ?? null,
    setItem(key, value) {
      memory.set(key, value)

      const timer = timers.get(key)

      if (timer) clearTimeout(timer)
      timers.set(
        key,
        setTimeout(() => flushKey(key), writeDelay),
      )
    },
    removeItem(key) {
      memory.delete(key)
      void session.rpc.request("storage.remove", { key })
    },
  }
}

export function createDesktopPlatform(session: DesktopSession): Platform {
  return {
    kind: "desktop",
    os: toOS(session.platform),
    windowID: session.windowID,
    packaged: session.packaged,
    version: session.version,
    storage: createStorage(session),
    openExternal: (url) => void session.rpc.request("app.openExternal", { url }),
    reload: () => void session.rpc.request("window.reload", {}),
    restart: () => void session.rpc.request("app.restart", {}),
    applyTheme: (mode) => void session.rpc.request("theme.apply", { mode }),
  }
}
