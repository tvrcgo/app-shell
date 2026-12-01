import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs"
import { dirname } from "node:path"
import type { StorageSnapshot } from "../../shared/ipc-contract"
import { globalFile, windowFile } from "../paths"

type FileData = { version: number; values: Record<string, string> }

const VERSION = 1

const empty = (): FileData => ({ version: VERSION, values: {} })

function load(path: string): FileData {
  if (!existsSync(path)) return empty()

  try {
    const parsed = JSON.parse(readFileSync(path, "utf8")) as Partial<FileData>

    if (typeof parsed.values !== "object" || parsed.values === null) throw new Error("bad shape")

    return { version: VERSION, values: parsed.values }
  } catch {
    // 损坏文件先备份再从空开始，绝不因为一个坏 JSON 让窗口起不来。
    try {
      renameSync(path, `${path}.bak`)
    } catch {
      // 备份失败也不影响继续启动
    }

    return empty()
  }
}

/** 先写临时文件再 rename，避免进程中途退出留下半个 JSON。 */
function write(path: string, data: FileData) {
  mkdirSync(dirname(path), { recursive: true })
  const temporary = `${path}.tmp`

  writeFileSync(temporary, JSON.stringify(data), "utf8")
  renameSync(temporary, path)
}

const GLOBAL = "global"

const WINDOW = "window"

function scopeOf(key: string): { scope: string; name: string } {
  if (key.startsWith(`${GLOBAL}:`)) return { scope: GLOBAL, name: key.slice(GLOBAL.length + 1) }

  return { scope: WINDOW, name: key.replace(/^window:/, "") }
}

/**
 * 按窗口分文件的键值存储：`global:*` 落 app.global.dat，其余落 app.window.<id>.dat。
 * 写入合并到 100ms 一次，退出前 flush。
 */
export class Storage {
  private readonly global = load(globalFile())
  private readonly windows = new Map<string, FileData>()
  private readonly timers = new Map<string, ReturnType<typeof setTimeout>>()

  private fileFor(windowID: string): FileData {
    const cached = this.windows.get(windowID)

    if (cached) return cached
    const created = load(windowFile(windowID))

    this.windows.set(windowID, created)

    return created
  }

  private pathFor(windowID: string, scope: string): string {
    return scope === GLOBAL ? globalFile() : windowFile(windowID)
  }

  private schedule(windowID: string, scope: string) {
    const id = scope === GLOBAL ? GLOBAL : windowID
    const timer = this.timers.get(id)

    if (timer) clearTimeout(timer)
    this.timers.set(
      id,
      setTimeout(() => this.flush(id), 100),
    )
  }

  snapshot(windowID: string): StorageSnapshot {
    return { global: { ...this.global.values }, window: { ...this.fileFor(windowID).values } }
  }

  get(windowID: string, key: string): string | null {
    const { scope, name } = scopeOf(key)
    const file = scope === GLOBAL ? this.global : this.fileFor(windowID)

    return file.values[name] ?? null
  }

  set(windowID: string, key: string, value: string) {
    const { scope, name } = scopeOf(key)
    const file = scope === GLOBAL ? this.global : this.fileFor(windowID)

    file.values[name] = value
    this.schedule(windowID, scope)
  }

  remove(windowID: string, key: string) {
    const { scope, name } = scopeOf(key)
    const file = scope === GLOBAL ? this.global : this.fileFor(windowID)

    delete file.values[name]
    this.schedule(windowID, scope)
  }

  flush(id: string) {
    const timer = this.timers.get(id)

    if (timer) clearTimeout(timer)
    this.timers.delete(id)

    if (id === GLOBAL) return write(globalFile(), this.global)

    const data = this.windows.get(id)

    if (data) write(windowFile(id), data)
  }

  flushAll() {
    this.flush(GLOBAL)

    for (const id of this.windows.keys()) this.flush(id)
  }
}
