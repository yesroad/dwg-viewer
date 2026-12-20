import { useLocation, useNavigate } from 'react-router'
import { ROUTES } from '@/constants/routes'

// 앱 안에서 들어왔으면 온 길을 되짚고, 주소로 바로 들어왔으면 목록으로 이동
export function useGoBack() {
  const navigate = useNavigate()
  const { state, search } = useLocation()

  return () => {
    if (state?.isAppBehind) void navigate(-1)
    else void navigate({ pathname: ROUTES.library, search }, { replace: true })
  }
}
