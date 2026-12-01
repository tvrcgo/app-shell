import { createEffect, createMemo, createSignal, onCleanup, type Accessor, type ParentProps } from "solid-js"
import { createSimpleContext } from "../context"

export type ThemeMode = "light" | "dark" | "system"

export type ThemeValue = {
  mode: Accessor<ThemeMode>
  resolved: Accessor<"light" | "dark">
  setMode(mode: ThemeMode): void
}

const { use, provider } = createSimpleContext<ThemeValue, {
  initial?: ThemeMode
  onChange?: (mode: ThemeMode, resolved: "light" | "dark") => void
}>({
  name: "Theme",
  init: (props) => {
    const media = window.matchMedia("(prefers-color-scheme: dark)")
    const [mode, setMode] = createSignal<ThemeMode>(props.initial ?? "system")
    const [systemDark, setSystemDark] = createSignal(media.matches)

    const onSystemChange = (event: MediaQueryListEvent) => setSystemDark(event.matches)

    media.addEventListener("change", onSystemChange)
    onCleanup(() => media.removeEventListener("change", onSystemChange))

    const resolved = createMemo<"light" | "dark">(() =>
      mode() === "system" ? (systemDark() ? "dark" : "light") : mode() === "dark" ? "dark" : "light",
    )

    createEffect(() => {
      const value = resolved()

      document.documentElement.dataset.colorScheme = value
      props.onChange?.(mode(), value)
    })

    return { mode, resolved, setMode }
  },
})

export const useTheme = use

export function ThemeProvider(
  props: ParentProps<{ initial?: ThemeMode; onChange?: (mode: ThemeMode, resolved: "light" | "dark") => void }>,
) {
  return provider(props)
}
