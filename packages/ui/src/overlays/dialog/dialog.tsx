import { createContext, createSignal, onCleanup, Show, useContext, type Accessor, type JSX, type ParentProps } from "solid-js"

export type DialogApi = {
  show(render: () => JSX.Element): void
  close(): void
}

type DialogState = DialogApi & { current: Accessor<(() => JSX.Element) | undefined> }

const DialogContext = createContext<DialogState>()

export function useDialog() {
  const value = useContext(DialogContext)

  if (!value) throw new Error("Dialog context used outside its provider")

  return value
}

export function DialogProvider(props: ParentProps) {
  const [current, setCurrent] = createSignal<(() => JSX.Element) | undefined>()
  let previousFocus: HTMLElement | null = null

  const close = () => {
    setCurrent(undefined)
    previousFocus?.focus()
    previousFocus = null
  }

  const show = (render: () => JSX.Element) => {
    if (!current()) previousFocus = document.activeElement as HTMLElement | null
    setCurrent(() => render)
  }

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key !== "Escape" || !current()) return
    event.preventDefault()
    event.stopPropagation()
    close()
  }

  document.addEventListener("keydown", onKeyDown, true)
  onCleanup(() => document.removeEventListener("keydown", onKeyDown, true))

  return (
    <DialogContext.Provider value={{ current, show, close }}>
      {props.children}
      <Show when={current()} keyed>
        {(render) => (
          <div
            data-component="dialog-overlay"
            class="fixed inset-0 z-100 flex items-start justify-center bg-black/40 pt-[12vh] backdrop-blur-[2px]"
            onPointerDown={(event) => {
              if (event.target === event.currentTarget) close()
            }}
          >
            <div
              role="dialog"
              aria-modal="true"
              data-component="dialog"
              class="w-[min(560px,90vw)] overflow-hidden rounded-[10px] border border-v2-border-border-muted bg-v2-background-bg-base shadow-[var(--v2-elevation-floating)]"
            >
              {render()}
            </div>
          </div>
        )}
      </Show>
    </DialogContext.Provider>
  )
}

export function DialogHeader(props: ParentProps<{ title: string; description?: string }>) {
  return (
    <div class="flex flex-col gap-1 border-b border-v2-border-border-muted px-4 py-3">
      <div class="text-[13px] font-semibold text-v2-text-text-base">{props.title}</div>
      <Show when={props.description}>
        <div class="text-[12px] text-v2-text-text-muted">{props.description}</div>
      </Show>
      {props.children}
    </div>
  )
}

export function DialogFooter(props: ParentProps) {
  return <div class="flex items-center justify-end gap-2 border-t border-v2-border-border-muted px-4 py-2.5">{props.children}</div>
}
