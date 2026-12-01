import { contextBridge, ipcRenderer } from "electron"
import { RPC_PORT_CHANNEL, SNAPSHOT_CHANNEL } from "../shared/ipc-contract"
import type { AppBridge, WindowBootstrap } from "../shared/window-bootstrap"

const BOOTSTRAP_ARG = "--app-window="

function readBootstrap(): WindowBootstrap {
  const arg = process.argv.find((value) => value.startsWith(BOOTSTRAP_ARG))

  if (!arg) throw new Error("window bootstrap missing: main process did not pass --app-window")

  return JSON.parse(decodeURIComponent(arg.slice(BOOTSTRAP_ARG.length))) as WindowBootstrap
}

const bootstrap = readBootstrap()

// 端口只在页面加载后由主进程下发；这里原样转交给渲染层，不在 preload 里做路由。
ipcRenderer.on(RPC_PORT_CHANNEL, (event) => {
  const port = event.ports[0]

  if (!port) return
  window.postMessage(RPC_PORT_CHANNEL, "*", [port])
})

const bridge: AppBridge = {
  windowID: bootstrap.windowID,
  bootstrap,
  snapshot: ipcRenderer.invoke(SNAPSHOT_CHANNEL),
}

contextBridge.exposeInMainWorld("appBridge", bridge)
