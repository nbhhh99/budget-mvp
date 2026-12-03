import { createContext } from 'react'

export interface ToastOptions {
  message: string
  actionLabel?: string
  onAction?: () => void
  durationMs?: number
  // 이 경로를 벗어나면 토스트를 바로 닫는다. 토스트는 라우터 바깥(앱 전체)에
  // 떠 있어서 화면을 옮겨도 남는데, 하단에 고정된 요소(월별 내역의 합계 바 등)를
  // 가릴 수 있다 — 특정 화면에서만 의미 있는 토스트("계속 입력" 등)에 쓴다.
  scopePath?: string
}

export interface ToastContextValue {
  showToast: (options: ToastOptions) => void
  // 라우터 안쪽(AppLayout)이 경로가 바뀔 때마다 알려준다 — scopePath가 있는
  // 토스트는 경로가 그와 다르면 닫힌다.
  notifyRouteChange: (pathname: string) => void
}

export const ToastContext = createContext<ToastContextValue | null>(null)
