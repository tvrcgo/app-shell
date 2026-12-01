export type ParsedKeybind = {
  mod: boolean
  shift: boolean
  alt: boolean
  key: string
}

/** 一组键位用逗号分隔，例如 `mod+t,mod+n`。 */
export function parseKeybind(value: string): ParsedKeybind[] {
  return value
    .split(",")
    .map((part) => part.trim().toLowerCase())
    .filter(Boolean)
    .map((part) => {
      const tokens = part.split("+")
      const key = tokens.pop() ?? ""

      return {
        mod: tokens.includes("mod"),
        shift: tokens.includes("shift"),
        alt: tokens.includes("alt"),
        key,
      }
    })
}

const namedKeys: Record<string, string> = {
  up: "arrowup",
  down: "arrowdown",
  left: "arrowleft",
  right: "arrowright",
  esc: "escape",
  enter: "enter",
  space: " ",
  tab: "tab",
  backspace: "backspace",
  delete: "delete",
  home: "home",
  end: "end",
  pageup: "pageup",
  pagedown: "pagedown",
}

function keyMatches(bind: ParsedKeybind, event: KeyboardEvent): boolean {
  const key = event.key.toLowerCase()
  const expected = namedKeys[bind.key] ?? bind.key

  return key === expected || event.code.toLowerCase() === expected
}

export function matchesKeybind(bind: ParsedKeybind, event: KeyboardEvent, isMac: boolean): boolean {
  const mod = isMac ? event.metaKey : event.ctrlKey
  const other = isMac ? event.ctrlKey : event.metaKey

  if (bind.mod !== mod) return false
  if (bind.mod && other) return false
  if (bind.shift !== event.shiftKey) return false
  if (bind.alt !== event.altKey) return false

  return keyMatches(bind, event)
}

/** 展示用：mac 上 mod 显示为 ⌘，其余平台显示 Ctrl。 */
export function formatKeybind(value: string, isMac: boolean): string {
  const [first] = parseKeybind(value)

  if (!first) return ""

  const parts: string[] = []

  if (first.mod) parts.push(isMac ? "⌘" : "Ctrl")
  if (first.alt) parts.push(isMac ? "⌥" : "Alt")
  if (first.shift) parts.push(isMac ? "⇧" : "Shift")
  parts.push(first.key.length === 1 ? first.key.toUpperCase() : first.key.replace(/^arrow/, ""))

  return parts.join(isMac ? "" : "+")
}

export function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false

  return target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)
}
