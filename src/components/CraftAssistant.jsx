import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Sparkles, X, Send } from 'lucide-react'
import { askCraftAssistant } from '../services/api'
import { craftGuide } from '../lib/crafts'

const QUICK = ['What is blue pottery?', 'Gift ideas', 'How do I care for Bandhani?', 'Tell me about Karnataka crafts']

/** Craft guide. Uses the optional AI endpoint if configured; otherwise answers from the built-in heritage guide. */
export default function CraftAssistant() {
  const [open, setOpen] = useState(false)
  const [msgs, setMsgs] = useState([{ from: 'bot', text: 'Namaste! Ask me about Indian crafts, how to care for them, or gift ideas.' }])
  const [q, setQ] = useState('')
  const [busy, setBusy] = useState(false)
  const end = useRef(null)

  const ask = async (text) => {
    const question = text.trim(); if (!question || busy) return
    setMsgs((m) => [...m, { from: 'me', text: question }]); setQ(''); setBusy(true)
    const answer = await askCraftAssistant(question, craftGuide)
    setMsgs((m) => [...m, { from: 'bot', text: answer }]); setBusy(false)
    setTimeout(() => end.current?.scrollIntoView({ behavior: 'smooth' }), 50)
  }

  return (
    <>
      <button onClick={() => setOpen(true)} aria-label="Open craft guide" className="fixed bottom-24 right-4 z-40 grid h-12 w-12 place-items-center rounded-full bg-forest text-ivory shadow-lift transition hover:scale-105 md:bottom-6 md:right-6"><Sparkles size={20} /></button>
      {open && (
        <div className="fixed inset-x-3 bottom-24 z-50 flex max-h-[70vh] flex-col overflow-hidden rounded-3xl border border-sand bg-ivory shadow-lift md:inset-x-auto md:bottom-6 md:right-6 md:w-96" role="dialog" aria-label="Craft guide">
          <div className="flex items-center justify-between bg-forest px-4 py-3 text-ivory"><span className="font-serif text-xl font-semibold">Craft guide</span><button aria-label="Close" onClick={() => setOpen(false)}><X size={18} /></button></div>
          <div className="flex-1 space-y-3 overflow-y-auto p-4 text-sm">
            {msgs.map((m, i) => <div key={i} className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 ${m.from === 'me' ? 'ml-auto bg-terracotta text-ivory' : 'bg-white text-ink'}`}>{m.text}</div>)}
            {busy && <div className="w-12 rounded-2xl bg-white px-3 py-2 text-ink/50">…</div>}
            <div className="flex flex-wrap gap-1.5">{QUICK.map((x) => <button key={x} className="chip" onClick={() => ask(x)}>{x}</button>)}</div>
            <Link to="/india" onClick={() => setOpen(false)} className="link text-xs">Browse the Explore India map</Link>
            <div ref={end} />
          </div>
          <form onSubmit={(e) => { e.preventDefault(); ask(q) }} className="flex gap-2 border-t border-sand p-3">
            <input value={q} onChange={(e) => setQ(e.target.value)} maxLength={200} aria-label="Your question" placeholder="Ask about a craft…" className="input !rounded-full" />
            <button className="btn-primary !px-4" aria-label="Send" disabled={busy}><Send size={16} /></button>
          </form>
        </div>
      )}
    </>
  )
}
