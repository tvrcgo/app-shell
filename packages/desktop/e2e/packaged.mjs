import assert from "node:assert/strict"
import { mkdtempSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { _electron as electron } from "@playwright/test"

const executablePath = join(process.cwd(), "dist", "win-unpacked", "App Shell.exe")
const userData = mkdtempSync(join(tmpdir(), "app-shell-packaged-"))
const app = await electron.launch({ executablePath, args: [`--user-data-dir=${userData}`] })
const page = await app.firstWindow()
const errors = []

page.on("pageerror", (error) => errors.push(String(error)))

await page.waitForSelector('[data-slot="shell"]', { timeout: 30_000 })
assert.equal(await page.locator('[data-titlebar-tab-slot]').count(), 0, "packaged app starts empty")

await page.locator('[data-slot="item-row"]').first().click()
await page.waitForTimeout(500)
assert.equal(await page.locator('[data-titlebar-tab-slot]').count(), 1, "packaged app opens a tab")

await app.close()

assert.deepEqual(errors, [], `page errors: ${errors.join(" | ")}`)
console.log("packaged smoke passed")
