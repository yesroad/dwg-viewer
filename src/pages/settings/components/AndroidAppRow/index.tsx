import { DownloadSimpleIcon } from '@phosphor-icons/react'
import { cn } from 'cn'
import { buttonVariants } from '@/components/ui/button'
import { ANDROID_APP_URL } from '@/constants/app'
import { GuideRow } from '../GuideRow'

const STEPS = [
  '설치 파일(APK)을 받아 누르세요. 설치를 막으면 안내에 따라 허용해 주세요.',
  '설치한 앱을 인터넷이 될 때 한 번 여세요. 최신 크롬이 있어야 해요.',
  '내 파일에서 도면을 누르고 "도면 뷰어"를 고르세요.',
  '크롬에 저장한 도면은 그대로 보여요. 다른 브라우저에 저장한 도면은 백업으로 옮겨 주세요.',
]

export function AndroidAppRow() {
  return (
    <GuideRow title="안드로이드 앱 설치" description="내 파일에서 도면을 누르면 바로 열려요" steps={STEPS}>
      {/* 새 탭으로 열면 안드로이드 크롬에 빈 탭이 남음 */}
      <a href={ANDROID_APP_URL} rel="noreferrer" className={cn(buttonVariants(), 'mx-gutter my-2')}>
        <DownloadSimpleIcon />
        설치 파일 받기
      </a>
    </GuideRow>
  )
}
