import { createMemoryHistory, MemoryRouter, type BaseRouterProps } from "@solidjs/router"

/**
 * 桌面端用内存路由：每个窗口一条独立历史，不碰真实 URL；Web 版换成 BrowserRouter 即可。
 * `initial` 由宿主从上次会话恢复（骨架里就是 "/"）。
 */
export function DesktopMemoryRouter(props: BaseRouterProps & { initial?: string }) {
  const history = createMemoryHistory()
  const initial = props.initial ?? "/"

  if (initial !== "/") history.set({ value: initial, replace: true, scroll: false })

  return <MemoryRouter {...props} history={history} />
}
