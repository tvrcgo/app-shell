import { app, BrowserWindow, ipcMain, nativeTheme } from "electron"
import { SNAPSHOT_CHANNEL } from "../shared/ipc-contract"
import { installMenu } from "./native/menu"
import { Storage } from "./storage/store"
import { createMainWindow, windowIDFor } from "./windows/create"

const storage = new Storage()

function bootstrap() {
  app.setAppUserModelId("ai.appshell.desktop")

  // 开发期可选开放 CDP，便于量取真实窗口里的布局（APP_SHELL_CDP=9222 pnpm dev）
  if (!app.isPackaged && process.env.APP_SHELL_CDP) {
    app.commandLine.appendSwitch("remote-debugging-port", process.env.APP_SHELL_CDP)
  }

  app.whenReady().then(() => {
    nativeTheme.themeSource = "system"
    installMenu()

    ipcMain.handle(SNAPSHOT_CHANNEL, (event) => {
      const windowID = windowIDFor(event.sender.id)

      return windowID ? storage.snapshot(windowID) : { global: {}, window: {} }
    })

    createMainWindow(storage)

    app.on("activate", () => {
      if (BrowserWindow.getAllWindows().length === 0) createMainWindow(storage)
    })
  })

  app.on("window-all-closed", () => {
    storage.flushAll()

    if (process.platform !== "darwin") app.quit()
  })

  app.on("before-quit", () => storage.flushAll())
}

// 单实例：第二次启动时聚焦已有窗口，避免两个进程抢同一份 .dat。
if (!app.requestSingleInstanceLock()) {
  app.quit()
} else {
  app.on("second-instance", () => {
    const [win] = BrowserWindow.getAllWindows()

    if (!win) return
    if (win.isMinimized()) win.restore()
    win.focus()
  })

  bootstrap()
}
