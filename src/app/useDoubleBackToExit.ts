import { useEffect, useRef } from 'react'
import { useToast } from '../components/toast/useToast'

const EXIT_WINDOW_MS = 2000
const GUARD_KEY = '__exitGuard'

type HistoryState = { idx?: number; [GUARD_KEY]?: boolean } | null

function isStandalone(): boolean {
  return (
    window.matchMedia?.('(display-mode: standalone)').matches === true ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  )
}

function hasUserActivation(): boolean {
  const activation = (navigator as Navigator & { userActivation?: { hasBeenActive: boolean } }).userActivation
  return activation ? activation.hasBeenActive : true
}

// popstate는 React가 다시 렌더링하기 전에 오므로, 라우터의 location 대신 현재
// URL의 해시에서 경로를 직접 읽는다(HashRouter: "#/learn?x=1" → "/learn").
function currentHashPath(): string {
  return window.location.hash.replace(/^#/, '').split(/[?#]/)[0] || '/'
}

// HashRouter는 첫 진입 항목의 history.state에 idx: 0을 기록한다. 홈이면서 idx가
// 0이고 가드 표시가 없으면 "여기서 뒤로 가면 앱을 벗어나는" 맨 아래 항목이다.
function isBaseHomeEntry(): boolean {
  const state = window.history.state as HistoryState
  return currentHashPath() === '/' && state?.idx === 0 && state[GUARD_KEY] !== true
}

// 설치된 앱(standalone)에서 홈 화면에 있을 때 뒤로가기를 두 번 연속 눌러야 앱이
// 종료되게 한다(안드로이드 앱의 일반적인 동작).
//
// 원리: 맨 아래 홈 항목 위에 같은 URL의 "가드" 항목을 하나 더 쌓아 둔다. 뒤로가기를
// 누르면 가드가 빠지면서 popstate가 오는데, 이때 앱을 벗어나지 않고 "한 번 더
// 누르면 종료" 토스트를 띄운다. 2초 안에 다시 누르면 가드가 없으니 그대로 앱을
// 벗어나고, 2초가 지나면 가드를 다시 쌓는다. 홈이 맨 아래 항목이 아닐 때(다른
// 화면에서 홈으로 "이동"해 온 경우)는 뒤로가기가 이전 화면으로 가야 하므로 건드리지
// 않는다.
//
// 브라우저 탭에서는 동작시키지 않는다 — 탭에서는 뒤로가기가 이전 사이트로 가는
// 게 자연스럽고, 가로채면 오히려 방해가 된다.
//
// Chrome은 사용자 입력 없이 pushState로 만든 항목을 뒤로가기에서 건너뛴다. 그래서
// 가드는 사용자가 화면을 한 번이라도 만진 뒤에만 쌓는다(그 전에는 한 번에 종료).
export function useDoubleBackToExit(pathname: string) {
  const { showToast } = useToast()
  const armedRef = useRef(false)
  const waitingSecondPressRef = useRef(false)
  const timerRef = useRef<number | null>(null)

  const armRef = useRef(() => {
    if (armedRef.current || waitingSecondPressRef.current) return
    if (!isStandalone() || !isBaseHomeEntry() || !hasUserActivation()) return
    window.history.pushState({ ...window.history.state, [GUARD_KEY]: true }, '', window.location.href)
    armedRef.current = true
  })

  useEffect(() => {
    if (!isStandalone()) return
    const arm = armRef.current

    function handlePopState() {
      if (!armedRef.current || !isBaseHomeEntry()) return
      // 가드 항목이 빠지고 맨 아래 홈으로 내려왔다 = 홈에서 뒤로가기를 한 번 눌렀다.
      armedRef.current = false
      waitingSecondPressRef.current = true
      showToast({ message: '뒤로 버튼을 한 번 더 누르면 앱이 종료돼요.', durationMs: EXIT_WINDOW_MS, scopePath: '/' })
      if (timerRef.current !== null) window.clearTimeout(timerRef.current)
      timerRef.current = window.setTimeout(() => {
        waitingSecondPressRef.current = false
        arm()
      }, EXIT_WINDOW_MS)
    }

    // 사용자 입력 전에는 가드를 쌓을 수 없으므로(위 주석) 첫 입력 때 다시 시도한다.
    window.addEventListener('pointerdown', arm)
    window.addEventListener('keydown', arm)
    window.addEventListener('popstate', handlePopState)
    return () => {
      window.removeEventListener('pointerdown', arm)
      window.removeEventListener('keydown', arm)
      window.removeEventListener('popstate', handlePopState)
      if (timerRef.current !== null) window.clearTimeout(timerRef.current)
    }
  }, [showToast])

  // 다른 화면에서 맨 아래 홈으로 돌아왔을 때(가드가 없는 상태) 가드를 다시 쌓는다.
  useEffect(() => {
    armRef.current()
  }, [pathname])
}
