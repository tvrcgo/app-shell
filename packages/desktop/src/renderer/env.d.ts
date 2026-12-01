import type { AppBridge } from "../shared/window-bootstrap"

declare global {
  interface Window {
    appBridge: AppBridge
  }
}

export {}
