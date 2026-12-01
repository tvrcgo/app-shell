/** 主进程 ↔ 渲染进程的唯一契约：新增能力时先在这里加方法，缺实现会编译报错。 */
export type RpcMethods = {
  "storage.get": { params: { key: string }; result: string | null }
  "storage.set": { params: { key: string; value: string }; result: null }
  "storage.remove": { params: { key: string }; result: null }
  "theme.apply": { params: { mode: "light" | "dark" }; result: null }
  "window.minimize": { params: Record<string, never>; result: null }
  "window.toggleMaximize": { params: Record<string, never>; result: null }
  "window.close": { params: Record<string, never>; result: null }
  "window.reload": { params: Record<string, never>; result: null }
  "app.restart": { params: Record<string, never>; result: null }
  "app.openExternal": { params: { url: string }; result: null }
}

export type RpcMethod = keyof RpcMethods

export type RpcRequest = {
  type: "request"
  id: number
  method: RpcMethod
  params: unknown
}

export type RpcResponse =
  | { type: "response"; id: number; result: unknown }
  | { type: "response"; id: number; error: string }

export type RpcEvent = { type: "event"; event: string; data?: unknown }

export type RpcEnvelope = RpcRequest | RpcResponse | RpcEvent

/** 端口通道名：preload 收到后原样转发给渲染层，两边必须一致。 */
export const RPC_PORT_CHANNEL = "app:rpc-port"

/** 窗口快照的一次性 invoke 通道。 */
export const SNAPSHOT_CHANNEL = "app:snapshot"

export type StorageSnapshot = {
  global: Record<string, string>
  window: Record<string, string>
}
