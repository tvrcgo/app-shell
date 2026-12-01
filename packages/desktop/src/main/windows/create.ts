import { BrowserWindow, MessageChannelMain, app, screen, shell } from "electron"
import { RPC_PORT_CHANNEL } from "../../shared/ipc-contract"
import type { WindowBootstrap } from "../../shared/window-bootstrap"
import { serveRpc, type RpcHandlers } from "../ipc/server"
import { applyTheme, backgroundColor } from "../native/theme"
import { preloadFile, rendererFile } from "../paths"
import type { Storage } from "../storage/store"
import { loadWindowState, trackWindow, type WindowState } from "./state"

const MIN_WIDTH = 900

const MIN_HEIGHT = 600

const windowIDs = new Map<number, string>()

export const windowIDFor = (webContentsId: number) => windowIDs.get(webContentsId)

function titleBarOptions() {
  if (process.platform === "darwin") {
    return { titleBarStyle: "hidden" as const, trafficLightPosition: { x: 14, y: 14 } }
  }

  if (process.platform === "win32") {
    return {
      frame: false,
      titleBarStyle: "hidden" as const,
      titleBarOverlay: { color: "#fafafa", symbolColor: "#000000", height: 44 },
    }
  }

  return {}
}

/** 显示器拔插后旧坐标可能落在屏幕外，越界就居中。 */
function ensureOnScreen(state: WindowState) {
  if (state.x === undefined || state.y === undefined) return { x: undefined, y: undefined }

  const visible = screen.getAllDisplays().some((display) => {
    const area = display.workArea

    return (
      state.x! >= area.x &&
      state.y! >= area.y &&
      state.x! < area.x + area.width &&
      state.y! < area.y + area.height
    )
  })

  return visible ? { x: state.x, y: state.y } : { x: undefined, y: undefined }
}

function readTheme(storage: Storage, windowID: string): WindowBootstrap["theme"] {
  const stored = storage.get(windowID, "global:theme")

  return stored === "light" || stored === "dark" ? stored : "system"
}

function handlers(storage: Storage, win: BrowserWindow, windowID: string): RpcHandlers {
  return {
    "storage.get": ({ key }) => storage.get(windowID, key),
    "storage.set": ({ key, value }) => {
      storage.set(windowID, key, value)

      return null
    },
    "storage.remove": ({ key }) => {
      storage.remove(windowID, key)

      return null
    },
    "theme.apply": ({ mode }) => {
      applyTheme(win, mode)

      return null
    },
    "window.minimize": () => {
      win.minimize()

      return null
    },
    "window.toggleMaximize": () => {
      if (win.isMaximized()) win.unmaximize()
      else win.maximize()

      return null
    },
    "window.close": () => {
      win.close()

      return null
    },
    "window.reload": () => {
      win.webContents.reload()

      return null
    },
    "app.restart": () => {
      // dev 下重启进程会连带杀掉 electron-vite 的 dev server（新进程连不上就白屏），退化为重载窗口
      if (!app.isPackaged) {
        win.webContents.reload()

        return null
      }

      app.relaunch()
      app.exit(0)

      return null
    },
    "app.openExternal": ({ url }) => {
      // 只放行 http(s)，避免渲染层（或注入的内容）用 file:// 等协议把系统应用当跳板。
      const protocol = new URL(url).protocol

      if (protocol !== "https:" && protocol !== "http:") throw new Error(`blocked external url: ${protocol}`)

      void shell.openExternal(url)

      return null
    },
  }
}

export function createMainWindow(storage: Storage): BrowserWindow {
  const state = loadWindowState()
  const theme = readTheme(storage, state.windowID)
  const dark = theme === "dark"
  const position = ensureOnScreen(state)

  const bootstrap: WindowBootstrap = {
    windowID: state.windowID,
    version: app.getVersion(),
    theme,
    platform: process.platform as WindowBootstrap["platform"],
    packaged: app.isPackaged,
  }

  const win = new BrowserWindow({
    x: position.x,
    y: position.y,
    width: state.width,
    height: state.height,
    minWidth: MIN_WIDTH,
    minHeight: MIN_HEIGHT,
    show: false,
    title: "App Shell",
    autoHideMenuBar: true,
    backgroundColor: backgroundColor(dark ? "dark" : "light"),
    ...titleBarOptions(),
    webPreferences: {
      preload: preloadFile(),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      additionalArguments: [`--app-window=${encodeURIComponent(JSON.stringify(bootstrap))}`],
    },
  })

  if (state.maximized) win.maximize()

  windowIDs.set(win.webContents.id, state.windowID)
  const webContentsId = win.webContents.id

  // 端口必须在页面加载完成后下发，preload 的监听那时才一定就绪。
  win.webContents.on("did-finish-load", () => {
    const channel = new MessageChannelMain()

    win.webContents.postMessage(RPC_PORT_CHANNEL, null, [channel.port2])
    serveRpc(channel.port1, handlers(storage, win, state.windowID))
  })

  win.once("ready-to-show", () => win.show())
  win.on("closed", () => windowIDs.delete(webContentsId))

  const devUrl = process.env.ELECTRON_RENDERER_URL

  if (devUrl) void win.loadURL(devUrl)
  else void win.loadFile(rendererFile())

  trackWindow(win, state)

  return win
}
