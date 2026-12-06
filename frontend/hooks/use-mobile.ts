import * as React from "react"

const MOBILE_BREAKPOINT = 768

export function useIsMobile() {
  return React.useSyncExternalStore(
    (onStoreChange) => {
      const mql = window.matchMedia(`(max-width: ${MOBILE_BREAKPOINT - 1}px)`)
      const handler = () => onStoreChange()
      mql.addEventListener("change", handler)
      return () => mql.removeEventListener("change", handler)
    },
    () => window.innerWidth < MOBILE_BREAKPOINT,
    () => false
  )
}
