import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react'

const UICtx = createContext(null)
export const useUI = () => useContext(UICtx)

const ICONS = { success: CheckCircle2, error: AlertCircle, info: Info }
const TONE = { success: 'bg-forest text-ivory', error: 'bg-terracotta text-ivory', info: 'bg-ink text-ivory' }

export function UIProvider({ children }) {
  const [toasts, setToasts] = useState([])
  const [dialog, setDialog] = useState(null)
  const resolver = useRef(null)

  const push = useCallback((type, message) => {
    const id = Math.random().toString(36).slice(2)
    setToasts((t) => [...t.slice(-3), { id, type, message }])
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4200)
  }, [])

  const toast = useMemo(() => ({
    success: (m) => push('success', m),
    error: (m) => push('error', typeof m === 'string' ? m : m?.message || 'Something went wrong'),
    info: (m) => push('info', m),
  }), [push])

  const confirm = useCallback((opts) => new Promise((res) => { resolver.current = res; setDialog(opts) }), [])
  const close = (v) => { setDialog(null); resolver.current?.(v) }

  return (
    <UICtx.Provider value={{ toast, confirm }}>
      {children}
      <div className="fixed z-[90] left-0 right-0 bottom-24 md:bottom-6 flex flex-col items-center gap-2 px-4 pointer-events-none" role="status" aria-live="polite">
        <AnimatePresence>
          {toasts.map((t) => {
            const Icon = ICONS[t.type]
            return (
              <motion.div key={t.id} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }}
                className={`pointer-events-auto flex items-center gap-2.5 rounded-xl px-4 py-3 shadow-lift text-sm max-w-md ${TONE[t.type]}`}>
                <Icon size={18} className="shrink-0" /> <span>{t.message}</span>
                <button aria-label="Dismiss" onClick={() => setToasts((x) => x.filter((y) => y.id !== t.id))} className="ml-2 opacity-70 hover:opacity-100"><X size={14} /></button>
              </motion.div>
            )
          })}
        </AnimatePresence>
      </div>
      <AnimatePresence>
        {dialog && (
          <motion.div className="fixed inset-0 z-[95] flex items-end md:items-center justify-center bg-ink/50 p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={() => close(false)} role="dialog" aria-modal="true" aria-labelledby="dlg-title">
            <motion.div initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 20, opacity: 0 }}
              className="bg-ivory rounded-2xl p-6 w-full max-w-sm shadow-lift" onClick={(e) => e.stopPropagation()}>
              <h2 id="dlg-title" className="font-serif text-2xl text-terracotta font-semibold">{dialog.title}</h2>
              {dialog.message && <p className="mt-2 text-sm text-ink/70">{dialog.message}</p>}
              <div className="mt-6 flex gap-3 justify-end">
                <button className="btn-ghost" onClick={() => close(false)}>{dialog.cancelText || 'Cancel'}</button>
                <button autoFocus className={dialog.danger ? 'btn-danger' : 'btn-primary'} onClick={() => close(true)}>{dialog.confirmText || 'Confirm'}</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </UICtx.Provider>
  )
}
