import { useCallback, useEffect, useRef, useState } from 'react'
import { loadCatalog } from '../services/api'

/** Runs an async loader and tracks loading/error state. `deps` re-run the loader. */
export function useAsync(fn, deps = []) {
  const [state, setState] = useState({ data: null, loading: true, error: null })
  const alive = useRef(true)
  const run = useCallback(async () => {
    setState((s) => ({ ...s, loading: true, error: null }))
    try { const data = await fn(); if (alive.current) setState({ data, loading: false, error: null }) }
    catch (error) { if (alive.current) setState({ data: null, loading: false, error }) }
  }, deps) // eslint-disable-line
  useEffect(() => { alive.current = true; run(); return () => { alive.current = false } }, [run])
  return { ...state, reload: run, setData: (d) => setState((s) => ({ ...s, data: typeof d === 'function' ? d(s.data) : d })) }
}

export const useCatalog = () => useAsync(loadCatalog, [])

export function useDebounced(value, ms = 250) {
  const [v, setV] = useState(value)
  useEffect(() => { const t = setTimeout(() => setV(value), ms); return () => clearTimeout(t) }, [value, ms])
  return v
}

export function useGeo() {
  const [pos, setPos] = useState(() => { try { return JSON.parse(sessionStorage.getItem('kalasetu_geo') || 'null') } catch { return null } })
  const ask = () => navigator.geolocation?.getCurrentPosition((p) => { const v = { lat: p.coords.latitude, lon: p.coords.longitude }; sessionStorage.setItem('kalasetu_geo', JSON.stringify(v)); setPos(v) }, () => {}, { timeout: 6000 })
  return [pos, ask]
}
