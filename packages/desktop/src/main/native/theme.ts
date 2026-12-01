import { nativeTheme, type BrowserWindow } from "electron"

/** 原生标题栏按钮与页面配色保持一致，避免右上角出现白条。 */
export function applyTheme(win: BrowserWindow, mode: "light" | "dark") {
  nativeTheme.themeSource = mode

  if (process.platform !== "win32" || win.isDestroyed()) return

  win.setTitleBarOverlay({
    color: mode === "dark" ? "#080808" : "#fafafa",
    symbolColor: mode === "dark" ? "#ffffff" : "#000000",
    height: 44,
  })
}

export function backgroundColor(mode: "light" | "dark") {
  return mode === "dark" ? "#080808" : "#fafafa"
}
