import { RPC_PORT_CHANNEL } from "../shared/ipc-contract"
import { createRpcClient, type RpcClient } from "../shared/ipc-transport"
import type { StorageSnapshot } from "../shared/ipc-contract"

const bridge = window.appBridge

function waitForPort(timeoutMs = 15_000): Promise<MessagePort> {
  if (!bridge) return Promise.reject(new Error("appBridge missing: preload did not run"))

  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      window.removeEventListener("message", onMessage)
      reject(new Error("rpc port not delivered"))
    }, timeoutMs)

    function onMessage(event: MessageEvent) {
      if (event.data !== RPC_PORT_CHANNEL) return
      const port = event.ports[0]

      if (!port) return
      clearTimeout(timer)
      window.removeEventListener("message", onMessage)
      resolve(port)
    }

    window.addEventListener("message", onMessage)
  })
}

export type DesktopSession = {
  windowID: string
  packaged: boolean
  version: string
  platform: string
  snapshot: StorageSnapshot
  rpc: RpcClient
}

/** 启动时一次性握手：拿到存储快照与 RPC 端口，之后渲染层才挂载。 */
export async function connectDesktop(): Promise<DesktopSession> {
  const [port, snapshot] = await Promise.all([waitForPort(), bridge.snapshot])

  return {
    windowID: bridge.windowID,
    packaged: bridge.bootstrap.packaged,
    version: bridge.bootstrap.version,
    platform: bridge.bootstrap.platform,
    snapshot,
    rpc: createRpcClient(port),
  }
}
