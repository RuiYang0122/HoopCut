import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'

import { LocaleContext, messages } from './locale'
import type { Locale } from './locale'

const preferenceKey = 'hoopcut-locale'

function browserLocale(): Locale {
  for (const language of navigator.languages.length ? navigator.languages : [navigator.language]) {
    const primary = language.toLowerCase().split('-')[0]
    if (primary === 'zh') return 'zh-CN'
    if (primary === 'en') return 'en'
  }
  return 'en'
}

function readPreference(): Locale | null {
  try {
    const stored = localStorage.getItem(preferenceKey)
    return stored === 'en' || stored === 'zh-CN' ? stored : null
  } catch {
    return null
  }
}

export function LocaleProvider({ children }: { children: ReactNode }) {
  const [preference, setPreference] = useState(readPreference)
  const [automatic, setAutomatic] = useState(browserLocale)
  const locale = preference ?? automatic
  const t = messages[locale]

  useEffect(() => {
    const update = () => setAutomatic(browserLocale())
    window.addEventListener('languagechange', update)
    return () => window.removeEventListener('languagechange', update)
  }, [])

  useEffect(() => {
    document.documentElement.lang = locale
    document.title = t.title
  }, [locale, t.title])

  function toggleLocale() {
    const next = locale === 'en' ? 'zh-CN' : 'en'
    setPreference(next)
    try {
      localStorage.setItem(preferenceKey, next)
    } catch {
      // Keep the in-session preference when storage is unavailable.
    }
  }

  return <LocaleContext.Provider value={{ locale, t, toggleLocale }}>{children}</LocaleContext.Provider>
}
