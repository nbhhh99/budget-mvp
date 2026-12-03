import { useEffect } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { BottomNav } from '../components/BottomNav'
import { useToast } from '../components/toast/useToast'
import { useDoubleBackToExit } from './useDoubleBackToExit'
import './AppLayout.css'

export function AppLayout() {
  const location = useLocation()
  const { notifyRouteChange } = useToast()

  useDoubleBackToExit(location.pathname)

  // 화면이 바뀌면 그 화면 전용 토스트(scopePath)를 닫는다.
  useEffect(() => {
    notifyRouteChange(location.pathname)
  }, [location.pathname, notifyRouteChange])
  const hideNav =
    location.pathname.startsWith('/transactions/new') ||
    /^\/transactions\/[^/]+\/edit$/.test(location.pathname)

  return (
    <div className="app-layout">
      <main className="app-layout__content">
        <Outlet />
      </main>
      {!hideNav && <BottomNav />}
    </div>
  )
}
