import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { DICT } from '../lib/i18n'

const Ctx = createContext({ t: (k) => k, lang: 'en', setLang: () => {} })
export const useI18n = () => useContext(Ctx)

export function I18nProvider({ children }) {
  const [lang, setLangState] = useState(() => localStorage.getItem('kalasetu_lang') || 'en')
  useEffect(() => { document.documentElement.lang = lang }, [lang])
  const setLang = (l) => { localStorage.setItem('kalasetu_lang', l); setLangState(l) }
  const t = useCallback((k) => DICT[lang]?.[k] ?? DICT.en[k] ?? k, [lang])
  return <Ctx.Provider value={{ t, lang, setLang }}>{children}</Ctx.Provider>
}
