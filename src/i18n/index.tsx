import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import en, { type Dict } from './en.ts'
import fr from './fr.ts'
import { setFormatLang } from '../lib/format.ts'

export type Lang = 'en' | 'fr'
const DICTS: Record<Lang, Dict> = { en, fr }
const KEY = 'foodwars-lang'

function initialLang(): Lang {
  const saved = localStorage.getItem(KEY)
  if (saved === 'en' || saved === 'fr') return saved
  return navigator.language.toLowerCase().startsWith('fr') ? 'fr' : 'en'
}

interface I18n {
  lang: Lang
  setLang: (l: Lang) => void
  t: Dict
}

const Ctx = createContext<I18n>({ lang: 'en', setLang: () => {}, t: en })

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(initialLang)
  setFormatLang(lang) // before children render, so every formatted date/price uses it

  useEffect(() => {
    document.documentElement.lang = lang
  }, [lang])

  const setLang = useCallback((l: Lang) => {
    localStorage.setItem(KEY, l)
    setLangState(l)
  }, [])

  return <Ctx.Provider value={{ lang, setLang, t: DICTS[lang] }}>{children}</Ctx.Provider>
}

export const useI18n = () => useContext(Ctx)
