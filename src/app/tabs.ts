import { useCallback, useEffect, useState } from 'react'

export const TABS = ['home', 'train', 'food', 'progress'] as const
export type Tab = (typeof TABS)[number]

const isTab = (value: string): value is Tab => (TABS as readonly string[]).includes(value)

function tabFromHash(): Tab {
  const value = window.location.hash.slice(1)
  return isTab(value) ? value : 'home'
}

/** The current tab, kept in the URL (#train) so reopening the app returns to it. */
export function useTab(): [Tab, (tab: Tab) => void] {
  const [tab, setTabState] = useState<Tab>(tabFromHash)

  useEffect(() => {
    const onHash = () => setTabState(tabFromHash())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  const setTab = useCallback((next: Tab) => {
    window.history.replaceState(null, '', next === 'home' ? window.location.pathname : `#${next}`)
    setTabState(next)
    window.scrollTo(0, 0)
  }, [])

  return [tab, setTab]
}
