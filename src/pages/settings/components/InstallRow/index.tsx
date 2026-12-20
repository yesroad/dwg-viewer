import { useState } from 'react'
import { ListRow } from '@/components/common/ListRow'
import { RowCaret } from '@/components/common/RowCaret'
import { Sheet } from '@/components/common/Sheet'
import { isAddedByShareMenu, openInstallPrompt } from '@/services/appInstall'

const TITLE = '홈 화면에 추가'

const SHARE_MENU_STEPS = [
  '사파리의 공유 버튼을 누르세요. 안 보이면 ⋯ 안에 있어요.',
  '"홈 화면에 추가"를 고르세요. 안 보이면 "더 보기"를 누르세요.',
  '홈 화면에 생긴 아이콘으로 여세요. 사파리에 있던 도면은 옮겨지지 않으니 다시 열어 주세요.',
]

const BROWSER_MENU_STEPS = [
  '브라우저의 메뉴를 여세요.',
  '"홈 화면에 추가"나 "앱 설치"를 고르세요. 안 보이면 크롬이나 엣지로 열어 주세요.',
]

// 브라우저가 설치 창을 줄 수 있으면 바로 띄우고, 없으면 추가하는 순서를 알림
export function InstallRow() {
  const [isGuideOpen, setIsGuideOpen] = useState(false)

  const steps = isAddedByShareMenu() ? SHARE_MENU_STEPS : BROWSER_MENU_STEPS

  return (
    <Sheet
      title={TITLE}
      wideAs="window"
      isOpen={isGuideOpen}
      onOpenChange={(next) => setIsGuideOpen(next && !openInstallPrompt())}
      trigger={<ListRow label={TITLE} description="앱처럼 열고, 인터넷이 없어도 써요" trailing={<RowCaret />} />}
    >
      <ol className="list-decimal space-y-2 py-2 pr-gutter pl-[calc(var(--spacing-gutter)+1.25em)] dense:py-3">
        {steps.map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>
    </Sheet>
  )
}
