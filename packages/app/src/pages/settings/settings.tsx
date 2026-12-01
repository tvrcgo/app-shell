import { For, type JSX } from "solid-js"
import { usePlatform } from "@/runtime/platform/platform"
import { useAppearance, type TabLayout } from "@/shell/state"
import { useTheme, type ThemeMode } from "@app/ui/theme/context"

function Row(props: { label: string; hint?: string; children: JSX.Element }) {
  return (
    <div class="flex min-h-10 items-center gap-4 border-b border-v2-border-border-muted py-2 last:border-b-0">
      <div class="min-w-0 flex-1">
        <div class="text-[13px] text-v2-text-text-base">{props.label}</div>
        <div class="text-[11px] text-v2-text-text-faint">{props.hint}</div>
      </div>
      <div class="shrink-0">{props.children}</div>
    </div>
  )
}

function Segmented<Value extends string>(props: {
  value: Value
  options: readonly (readonly [Value, string])[]
  onChange: (value: Value) => void
}) {
  return (
    <div class="flex items-center gap-0.5 rounded-[6px] bg-v2-background-bg-layer-02 p-0.5">
      <For each={props.options}>
        {([value, label]) => (
          <button
            type="button"
            data-state={props.value === value ? "pressed" : undefined}
            class="h-6 rounded-[4px] px-2 text-[12px] text-v2-text-text-muted hover:text-v2-text-text-base data-[state=pressed]:bg-v2-background-bg-layer-01 data-[state=pressed]:text-v2-text-text-base data-[state=pressed]:shadow-[var(--v2-elevation-input)]"
            onClick={() => props.onChange(value)}
          >
            {label}
          </button>
        )}
      </For>
    </div>
  )
}

/** 设置页：外观与标签栏的全局偏好，落在 global 存储里。 */
export function Settings() {
  const platform = usePlatform()
  const theme = useTheme()
  const appearance = useAppearance()

  return (
    <div class="mx-auto flex h-full min-h-0 w-full max-w-[720px] flex-col overflow-y-auto px-6 py-6">
      <h1 class="text-[15px] font-semibold text-v2-text-text-base">设置</h1>
      <p class="mt-1 mb-6 text-[12px] text-v2-text-text-faint">全局偏好，保存在 app.global.dat，对所有窗口生效</p>

      <section class="mb-6">
        <h2 class="mb-1 text-[11px] font-semibold uppercase tracking-wide text-v2-text-text-faint">外观</h2>
        <Row label="主题" hint="跟随系统时使用操作系统的深浅色">
          <Segmented<ThemeMode>
            value={theme.mode()}
            options={[
              ["light", "浅色"],
              ["dark", "深色"],
              ["system", "跟随系统"],
            ]}
            onChange={(value) => theme.setMode(value)}
          />
        </Row>
        <Row label="标签栏位置" hint="侧栏式或顶部式，切换后标签集保持不变">
          <Segmented<TabLayout>
            value={appearance.tabLayout()}
            options={[
              ["vertical", "侧栏"],
              ["horizontal", "顶部"],
            ]}
            onChange={(value) => appearance.setTabLayout(value)}
          />
        </Row>
      </section>

      <section>
        <h2 class="mb-1 text-[11px] font-semibold uppercase tracking-wide text-v2-text-text-faint">关于</h2>
        <Row label="项目">
          <span class="text-[12px] text-v2-text-text-muted">app-shell</span>
        </Row>
        <Row label="版本">
          <span class="text-[12px] tabular-nums text-v2-text-text-muted">{platform.version ?? "0.0.0"}</span>
        </Row>
      </section>
    </div>
  )
}
