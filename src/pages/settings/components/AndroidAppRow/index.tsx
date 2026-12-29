import { GuideRow } from '../GuideRow'

const STEPS = [
  '받은 설치 파일(APK)을 누르세요. 설치를 막으면 안내에 따라 허용해 주세요.',
  '설치한 앱을 인터넷이 될 때 한 번 여세요. 크롬이 있어야 해요.',
  '내 파일에서 도면을 누르고 "도면 뷰어"를 고르세요.',
  '크롬에 저장한 도면은 그대로 보여요. 다른 브라우저에 저장한 도면은 백업으로 옮겨 주세요.',
]

export function AndroidAppRow() {
  return <GuideRow title="안드로이드 앱 설치" description="내 파일에서 도면을 누르면 바로 열려요" steps={STEPS} />
}
