"use client"

import { useLayoutEffect } from "react"

export default function ForceLightMode() {
  useLayoutEffect(() => {
    const orig = window.matchMedia
    window.matchMedia = (query: string) => {
      const result = orig.call(window, query)
      if (query.includes("prefers-color-scheme")) {
        return new Proxy(result, {
          get(target, prop) {
            if (prop === "matches") return false
            const val = Reflect.get(target, prop)
            if (prop === "addEventListener") {
              return (type: string, cb: EventListener) => {
                target.addEventListener(type, cb)
              }
            }
            if (prop === "removeEventListener") {
              return (type: string, cb: EventListener) => {
                target.removeEventListener(type, cb)
              }
            }
            return typeof val === "function" ? val.bind(target) : val
          },
        })
      }
      return result
    }
    return () => {
      window.matchMedia = orig
    }
  }, [])

  return null
}
