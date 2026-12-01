import type { ParentProps } from "solid-js"
import { Shell } from "@/shell/shell"

/** 所有页面共用这一层外壳，路由切换时外壳不重挂。 */
export function AppLayout(props: ParentProps) {
  return <Shell>{props.children}</Shell>
}
