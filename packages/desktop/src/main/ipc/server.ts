import type { MessagePortMain } from "electron"
import type { RpcEnvelope, RpcMethod, RpcMethods } from "../../shared/ipc-contract"

export type RpcHandlers = {
  [M in RpcMethod]: (params: RpcMethods[M]["params"]) => RpcMethods[M]["result"] | Promise<RpcMethods[M]["result"]>
}

/** 每个窗口一条端口：请求按 id 回包，异常统一转成 error 字段。 */
export function serveRpc(port: MessagePortMain, handlers: RpcHandlers) {
  port.on("message", (event) => {
    const message = event.data as RpcEnvelope | undefined

    if (!message || message.type !== "request") return

    const handler = handlers[message.method] as ((params: unknown) => unknown) | undefined
    const reply = (payload: RpcEnvelope) => port.postMessage(payload)

    if (!handler) {
      reply({ type: "response", id: message.id, error: `unknown rpc method: ${message.method}` })

      return
    }

    Promise.resolve()
      .then(() => handler(message.params))
      .then(
        (result) => reply({ type: "response", id: message.id, result: result ?? null }),
        (error: unknown) =>
          reply({ type: "response", id: message.id, error: error instanceof Error ? error.message : String(error) }),
      )
  })

  port.start()
}
