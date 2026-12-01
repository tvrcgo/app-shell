import assert from "node:assert/strict"
import { mkdtempSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { _electron as electron } from "@playwright/test"

const userData = mkdtempSync(join(tmpdir(), "app-shell-e2e-"))
const errors = []

const launch = async () => {
  const app = await electron.launch({ args: [".", `--user-data-dir=${userData}`], cwd: process.cwd() })
  const page = await app.firstWindow()

  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text())
  })
  page.on("pageerror", (error) => errors.push(String(error)))
  await page.waitForSelector('[data-slot="shell"]', { timeout: 30_000 })

  return { app, page }
}

const slots = (page) => page.locator("[data-titlebar-tab-slot]")
const tabKeys = (page) => slots(page).evaluateAll((nodes) => nodes.map((node) => node.dataset.key))
const mainText = (page) => page.locator('[data-slot="session-panel"]').innerText()
const gotoHome = (page) => page.click('[aria-label="首页"]')
const openRow = async (page, index) => {
  await gotoHome(page)
  await page.locator('[data-slot="item-row"]').nth(index).click()
  await page.waitForTimeout(300)
}

async function run() {
  let app
  let page

  try {
    ;({ app, page } = await launch())

    // 1. 全新启动
    assert.equal(await slots(page).count(), 0, "fresh start has no tabs")
    assert.equal(await page.locator('[data-slot="vertical-tabs-sidebar"]').count(), 1, "vertical tabs render a sidebar")

    // 2. 单击条目直接开一个标签页
    await openRow(page, 0)
    assert.deepEqual(await tabKeys(page), ["item:design-notes"], "click opens a tab")
    assert.ok((await mainText(page)).includes("桌面骨架设计笔记"), "tab header shows the item title")
    assert.equal(
      (await page.locator('[data-slot="tab-body"]').innerText()).trim(),
      "",
      "tab body is intentionally blank",
    )

    // 3. 再点另一条：不会被覆盖，而是追加
    await openRow(page, 1)
    assert.deepEqual(await tabKeys(page), ["item:design-notes", "item:tab-behavior"], "second click appends")

    // 4. 第三条同样追加
    await openRow(page, 2)
    assert.deepEqual(
      await tabKeys(page),
      ["item:design-notes", "item:tab-behavior", "item:release-checklist"],
      "third click appends",
    )

    // 5. 切换标签，选中态跟着走
    const activeKey = () => page.locator('[data-titlebar-tab-slot][data-active="true"]').getAttribute("data-key")

    await slots(page).nth(0).click()
    await page.waitForTimeout(250)
    assert.equal(await activeKey(), "item:design-notes", "first tab selected")
    await slots(page).nth(2).click()
    await page.waitForTimeout(250)
    assert.equal(await activeKey(), "item:release-checklist", "third tab selected")

    // 6. 拖拽排序：把第一个拖到最后
    const first = await slots(page).nth(0).boundingBox()
    const last = await slots(page).nth(2).boundingBox()
    if (!first || !last) throw new Error("tabs are not laid out")

    await page.mouse.move(first.x + 30, first.y + 12)
    await page.mouse.down()
    await page.mouse.move(first.x + 30, first.y + 24, { steps: 6 })
    await page.mouse.move(last.x + 30, last.y + 20, { steps: 12 })
    await page.mouse.up()
    await page.waitForTimeout(400)
    assert.deepEqual(
      await tabKeys(page),
      ["item:tab-behavior", "item:release-checklist", "item:design-notes"],
      "drag reorders the strip",
    )

    // 7. 新建草稿标签页
    await page.keyboard.press("Control+T")
    await page.waitForTimeout(350)
    assert.equal(await slots(page).count(), 4, "ctrl+t opens a draft tab")
    assert.equal(await page.locator('[data-slot="draft-title"]').count(), 1, "draft page rendered")

    // 8. 草稿提交后原位变成正式标签页
    await page.locator('[data-slot="draft-title"]').fill("E2E 条目")
    await page.click('button:has-text("创建并打开")')
    await page.waitForTimeout(450)
    const afterPromote = await tabKeys(page)
    assert.equal(afterPromote.length, 4, "promotion keeps the tab count")
    assert.ok(afterPromote.every((key) => !key.startsWith("draft:")), "no draft tab left")
    assert.ok(
      (await slots(page).allInnerTexts()).some((text) => text.includes("E2E 条目")),
      "promoted tab shows the created title",
    )

    // 9. 关闭与重开
    await page.keyboard.press("Control+W")
    await page.waitForTimeout(350)
    assert.equal(await slots(page).count(), 3, "ctrl+w closes the active tab")
    await page.keyboard.press("Control+Shift+T")
    await page.waitForTimeout(350)
    assert.equal(await slots(page).count(), 4, "ctrl+shift+t reopens the closed tab")

    // 10. 命令面板 + 主题
    await page.evaluate(() => {
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
    })
    await page.keyboard.press("Control+K")
    await page.waitForSelector('[data-component="dialog"]', { timeout: 5000 })
    await page.locator('input[placeholder="搜索命令…"]').fill("深色")
    await page.waitForTimeout(250)
    await page.keyboard.press("Enter")
    await page.waitForTimeout(500)
    assert.equal(await page.evaluate(() => document.documentElement.dataset.colorScheme), "dark", "theme switched to dark")

    // 11. 设置页（从菜单进入，独立页面）
    await page.click('[aria-label="应用菜单"]')
    await page.waitForTimeout(250)
    await page.locator('[data-component="menu"] button', { hasText: "设置" }).click()
    await page.waitForTimeout(450)
    assert.equal(await page.locator('[data-slot="session-panel"] h1').innerText(), "设置", "settings page opens")
    await gotoHome(page)
    await page.waitForTimeout(200)

    // 12. 布局切换：竖排 → 横排，标签集不变
    const before = await tabKeys(page)
    await page.click('[aria-label="应用菜单"]')
    await page.waitForTimeout(250)
    await page.locator('[data-component="menu"] button', { hasText: "标签栏放顶部" }).click()
    await page.waitForTimeout(450)
    assert.equal(await page.locator('[data-slot="vertical-tabs-sidebar"]').count(), 0, "sidebar is gone in horizontal mode")
    assert.deepEqual(await tabKeys(page), before, "tabs survive the layout switch")
    assert.equal(
      await page.locator('[data-slot="titlebar-v2"] [data-titlebar-tab]').count(),
      before.length,
      "tabs live in the titlebar",
    )

    await app.close()

    // 13. 重启还原：标签集、顺序、选中、主题
    ;({ app, page } = await launch())
    await page.waitForTimeout(700)
    assert.deepEqual(await tabKeys(page), before, "tabs restored after restart")
    assert.equal(
      await page.evaluate(() => document.documentElement.dataset.colorScheme),
      "dark",
      "theme persisted",
    )
    assert.equal(
      await page.locator('[data-titlebar-tab][data-active="true"]').count(),
      1,
      "exactly one tab is active after restart",
    )

    await app.close()

    const realErrors = errors.filter((message) => !message.includes("Autofill"))
    assert.deepEqual(realErrors, [], `console errors: ${realErrors.join(" | ")}`)

    console.log("E2E passed:", { tabs: before, userData })
  } finally {
    if (app) await app.close().catch(() => undefined)
  }
}

run().catch((error) => {
  console.error("E2E FAILED:", error)
  process.exitCode = 1
})
