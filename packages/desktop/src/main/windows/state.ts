import { existsSync, readFileSync, writeFileSync } from "node:fs"
import { randomUUID } from "node:crypto"
import type { BrowserWindow } from "electron"
import { windowStateFile } from "../paths"

export type WindowState = {
  /** 窗口标识随状态一起持久化，重启后沿用，标签页数据才能接上 */
  windowID: string
  x?: number
  y?: number
  width: number
  height: number
  maximized: boolean
}

const DEFAULT_WIDTH = 1200

const DEFAULT_HEIGHT = 800

export function loadWindowState(): WindowState {
  const base: WindowState = { windowID: randomUUID(), width: DEFAULT_WIDTH, height: DEFAULT_HEIGHT, maximized: false }

  if (!existsSync(windowStateFile())) {
    writeWindowState(base)

    return base
  }

  try {
    const parsed = JSON.parse(readFileSync(windowStateFile(), "utf8")) as Partial<WindowState>
    const state: WindowState = {
      windowID: typeof parsed.windowID === "string" ? parsed.windowID : base.windowID,
      x: typeof parsed.x === "number" ? parsed.x : undefined,
      y: typeof parsed.y === "number" ? parsed.y : undefined,
      width: typeof parsed.width === "number" ? parsed.width : DEFAULT_WIDTH,
      height: typeof parsed.height === "number" ? parsed.height : DEFAULT_HEIGHT,
      maximized: parsed.maximized === true,
    }

    if (!parsed.windowID) writeWindowState(state)

    return state
  } catch {
    writeWindowState(base)

    return base
  }
}

export function writeWindowState(state: WindowState) {
  try {
    writeFileSync(windowStateFile(), JSON.stringify(state), "utf8")
  } catch (error) {
    console.warn("[window-state] failed to persist", error)
  }
}

/** 跟踪窗口几何：移动/缩放防抖 300ms，关闭时立即落盘。 */
export function trackWindow(win: BrowserWindow, initial: WindowState) {
  let state = initial
  let timer: ReturnType<typeof setTimeout> | undefined

  const capture = () => {
    if (win.isDestroyed()) return

    const maximized = win.isMaximized()

    if (maximized) {
      state = { ...state, maximized: true }
    } else {
      const bounds = win.getNormalBounds()

      state = { ...state, x: bounds.x, y: bounds.y, width: bounds.width, height: bounds.height, maximized: false }
    }

    clearTimeout(timer)
    timer = setTimeout(() => writeWindowState(state), 300)
  }

  win.on("resize", capture)
  win.on("move", capture)
  win.on("maximize", capture)
  win.on("unmaximize", capture)
  win.on("close", () => {
    clearTimeout(timer)
    capture()
    writeWindowState(state)
  })

}
