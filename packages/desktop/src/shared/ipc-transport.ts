import type { RpcEnvelope, RpcMethod, RpcMethods } from "./ipc-contract"

/**
 * 两端共用的传输层：请求带自增 id，响应按 id 归位；事件是单向广播。
 * 30s 没有响应就 reject，避免悬挂的 Promise 把界面卡在 loading。
 */
export function createRpcClient(port: MessagePort) {
  const pending = new Map<number, { resolve: (value: unknown) => void; reject: (error: Error) => void; timer: ReturnType<typeof setTimeout> }>()
  const listeners = new Map<string, Set<(data: unknown) => void>>()
  let nextId = 1

  port.addEventListener("message", (event: MessageEvent<RpcEnvelope>) => {
    const data = event.data

    if (data.type === "response") {
      const entry = pending.get(data.id)

      if (!entry) return
      clearTimeout(entry.timer)
      pending.delete(data.id)

      if ("error" in data) entry.reject(new Error(data.error))
      else entry.resolve(data.result)

      return
    }

    if (data.type === "event") {
      listeners.get(data.event)?.forEach((listener) => listener(data.data))
    }
  })

  port.start()

  return {
    request<M extends RpcMethod>(method: M, params: RpcMethods[M]["params"]): Promise<RpcMethods[M]["result"]> {
      const id = nextId++

      return new Promise((resolve, reject) => {
        const timer = setTimeout(() => {
          pending.delete(id)
          reject(new Error(`rpc timeout: ${method}`))
        }, 30_000)

        pending.set(id, { resolve: resolve as (value: unknown) => void, reject, timer })
        port.postMessage({ type: "request", id, method, params } satisfies RpcEnvelope)
      })
    },
    on(event: string, listener: (data: unknown) => void) {
      const set = listeners.get(event) ?? new Set()
      set.add(listener)
      listeners.set(event, set)

      return () => set.delete(listener)
    },
  }
}

export type RpcClient = ReturnType<typeof createRpcClient>
