import { createEffect, onCleanup, type Accessor } from "solid-js"
import { createStore, type SetStoreFunction, type Store } from "solid-js/store"
import type { StorageLike } from "@/runtime/platform/platform"

export type PersistSpec<T> = {
  storage: StorageLike
  /** 完整键名，例如 `window:tabs`、`global:appearance` */
  key: string
  defaults: T
  /** 从已解析的 JSON 还原；返回 undefined 表示结构不符，回落到 defaults */
  decode?: (raw: unknown) => T | undefined
  debounceMs?: number
}

export type Persisted<T> = [Store<T>, SetStoreFunction<T>, Accessor<boolean>]

function read<T>(spec: PersistSpec<T>): T {
  const raw = spec.storage.getItem(spec.key)

  if (raw === null) return spec.defaults

  try {
    const parsed: unknown = JSON.parse(raw)
    const decoded = spec.decode ? spec.decode(parsed) : (parsed as T)

    return decoded ?? spec.defaults
  } catch {
    // 损坏的数据不应该挡住启动：保留旧文件由存储层备份，这里回落默认值。
    console.warn(`[persist] failed to decode "${spec.key}", falling back to defaults`)

    return spec.defaults
  }
}

/**
 * 带持久化的 store。读取是同步的（桌面端在窗口创建时就把快照发下来了），
 * 写入合并到一次防抖里，页面隐藏或卸载时强制落盘。
 */
export function persisted<T extends object>(spec: PersistSpec<T>): Persisted<T> {
  const [store, setStore] = createStore<T>(read(spec))
  const ready = () => true

  let timer: ReturnType<typeof setTimeout> | undefined
  let pending: string | undefined

  const flush = () => {
    clearTimeout(timer)
    timer = undefined

    if (pending === undefined) return
    spec.storage.setItem(spec.key, pending)
    pending = undefined
  }

  const schedule = (payload: string) => {
    pending = payload
    clearTimeout(timer)
    timer = setTimeout(flush, spec.debounceMs ?? 250)
  }

  createEffect(() => {
    // JSON.stringify 会读遍整棵 store，因此任一字段变化都会重新触发。
    schedule(JSON.stringify(store))
  })

  const onHide = () => {
    if (document.visibilityState === "hidden") flush()
  }

  window.addEventListener("pagehide", flush)
  document.addEventListener("visibilitychange", onHide)
  onCleanup(() => {
    flush()
    window.removeEventListener("pagehide", flush)
    document.removeEventListener("visibilitychange", onHide)
  })

  return [store, setStore, ready]
}
