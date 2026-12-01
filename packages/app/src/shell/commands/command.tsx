import { createMemo, createSignal, onCleanup, type Accessor } from "solid-js"
import { createSimpleContext } from "@app/ui/context"
import { usePlatform } from "@/runtime/platform/platform"
import { formatKeybind, isEditableTarget, matchesKeybind, parseKeybind } from "./keymap"

export type Command = {
  id: string
  title: string
  keybind?: string
  category?: string
  hidden?: boolean
  run(): void
}

export type CommandValue = {
  all: Accessor<Command[]>
  visible: Accessor<Command[]>
  register(key: string, source: () => Command[]): void
  trigger(id: string): void
  keybindParts(id: string): string
  format(keybind: string): string
}

const { use, provider } = createSimpleContext<CommandValue>({
  name: "Command",
  init: () => {
    const platform = usePlatform()
    const sources = new Map<string, () => Command[]>()
    const [revision, setRevision] = createSignal(0)

    const all = createMemo(() => {
      revision()

      return [...sources.values()].flatMap((source) => source())
    })

    const visible = createMemo(() => all().filter((command) => !command.hidden))

    const register = (key: string, source: () => Command[]) => {
      sources.set(key, source)
      setRevision((value) => value + 1)
    }

    const trigger = (id: string) => all().find((command) => command.id === id)?.run()

    const isMac = platform.os === "macos"

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented) return
      const editable = isEditableTarget(event.target)

      for (const command of all()) {
        if (!command.keybind) continue

        for (const bind of parseKeybind(command.keybind)) {
          if (!matchesKeybind(bind, event, isMac)) continue
          // 输入状态下只放行带修饰键的快捷键，避免吞掉正常输入。
          if (editable && !bind.mod && !bind.alt) continue
          event.preventDefault()
          command.run()

          return
        }
      }
    }

    window.addEventListener("keydown", onKeyDown)
    onCleanup(() => window.removeEventListener("keydown", onKeyDown))

    return {
      all,
      visible,
      register,
      trigger,
      keybindParts: (id) => {
        const command = all().find((item) => item.id === id)

        return command?.keybind ? formatKeybind(command.keybind, isMac) : ""
      },
      format: (keybind) => formatKeybind(keybind, isMac),
    }
  },
})

export const useCommand = use

export const CommandProvider = provider
