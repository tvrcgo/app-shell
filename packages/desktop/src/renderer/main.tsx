import "@app/app/index.css"
import { render } from "solid-js/web"
import { DesktopApp } from "./desktop-app"
import { connectDesktop } from "./ipc-client"

const root = document.getElementById("root")

if (!root) throw new Error("#root is missing in index.html")

async function start() {
  // 先握手：没有存储快照与 RPC 端口，界面渲染出来也只能是空壳。
  const session = await connectDesktop()

  render(() => <DesktopApp session={session} />, root!)
}

void start().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error)

  console.error("[boot]", error)
  root!.innerHTML = ""
  const panel = document.createElement("div")
  panel.style.cssText = "padding:24px;font:13px/1.6 system-ui;color:#a33"
  panel.textContent = `启动失败：${message}`
  root!.appendChild(panel)
})
