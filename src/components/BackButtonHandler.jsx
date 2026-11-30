import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Capacitor } from '@capacitor/core'
import { App as CapApp } from '@capacitor/app'

const EXIT_ROUTES = ['/', '/home', '/welcome']

export default function BackButtonHandler() {
  const nav = useNavigate()

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return

    const sub = CapApp.addListener('backButton', () => {
      const path = window.location.pathname

      if (EXIT_ROUTES.includes(path)) {
        CapApp.exitApp()
      } else if ((window.history.state?.idx ?? 0) > 0) {
        nav(-1)
      } else {
        nav('/home', { replace: true })
      }
    })

    return () => { sub.then((h) => h.remove()) }
  }, [nav])

  return null
}