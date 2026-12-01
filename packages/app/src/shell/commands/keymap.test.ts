import { describe, expect, it } from "vitest"
import { formatKeybind, isEditableTarget, matchesKeybind, parseKeybind } from "./keymap"

const key = (init: KeyboardEventInit) =>
  ({
    preventDefault() {},
    shiftKey: false,
    altKey: false,
    ctrlKey: false,
    metaKey: false,
    code: "",
    ...init,
  }) as KeyboardEvent

describe("parseKeybind", () => {
  it("splits alternatives and flags", () => {
    expect(parseKeybind("mod+shift+t,mod+w")).toEqual([
      { mod: true, shift: true, alt: false, key: "t" },
      { mod: true, shift: false, alt: false, key: "w" },
    ])
  })
})

describe("matchesKeybind", () => {
  const plain = parseKeybind("mod+t")[0]!
  const shifted = parseKeybind("mod+shift+t")[0]!

  it("maps mod to ctrl off macOS and to meta on macOS", () => {
    expect(matchesKeybind(plain, key({ key: "t", ctrlKey: true }), false)).toBe(true)
    expect(matchesKeybind(plain, key({ key: "t", ctrlKey: true }), true)).toBe(false)
    expect(matchesKeybind(plain, key({ key: "t", metaKey: true }), true)).toBe(true)
  })

  it("refuses when the opposite modifier is held", () => {
    expect(matchesKeybind(plain, key({ key: "t", ctrlKey: true, metaKey: true }), false)).toBe(false)
  })

  it("requires the shift state to match exactly", () => {
    expect(matchesKeybind(shifted, key({ key: "T", ctrlKey: true, shiftKey: true }), false)).toBe(true)
    expect(matchesKeybind(shifted, key({ key: "t", ctrlKey: true }), false)).toBe(false)
    expect(matchesKeybind(plain, key({ key: "T", ctrlKey: true, shiftKey: true }), false)).toBe(false)
  })
})

describe("formatKeybind", () => {
  it("renders platform specific modifiers", () => {
    expect(formatKeybind("mod+shift+t", false)).toBe("Ctrl+Shift+T")
    expect(formatKeybind("mod+t", true)).toBe("⌘T")
  })
})

describe("isEditableTarget", () => {
  it("recognises inputs and contenteditable", () => {
    expect(isEditableTarget(document.createElement("textarea"))).toBe(true)
    expect(isEditableTarget(document.createElement("div"))).toBe(false)
  })
})
