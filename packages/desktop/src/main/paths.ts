import { app } from "electron"
import { join } from "node:path"
import { fileURLToPath } from "node:url"

const here = fileURLToPath(new URL(".", import.meta.url))

export const userDataDir = () => app.getPath("userData")

export const globalFile = () => join(userDataDir(), "app.global.dat")

export const windowFile = (windowID: string) =>
  join(userDataDir(), `app.window.${windowID.replace(/[^a-zA-Z0-9._-]/g, "-")}.dat`)

export const windowStateFile = () => join(userDataDir(), "window-state.json")

/** 产物目录布局：out/main/… 与 out/preload、out/renderer 平级 */
export const preloadFile = () => join(here, "../preload/index.cjs")

export const rendererFile = () => join(here, "../renderer/index.html")
