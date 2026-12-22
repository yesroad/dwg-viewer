import { useState } from 'react'
import { ListRow } from '@/components/common/ListRow'
import { RowCaret } from '@/components/common/RowCaret'
import { Sheet } from '@/components/common/Sheet'
import { openInstallPrompt } from '@/services/appInstall'
import { getDevice } from '@/services/device'
import type { Device } from '@/types/device'

const GUIDES: Record<Device, { title: string; steps: string[] }> = {
  ios: {
    title: '홈 화면에 추가',
    steps: [
      '사파리의 공유 버튼을 누르세요. 안 보이면 ⋯ 안에 있어요.',
      '"홈 화면에 추가"를 고르세요. 안 보이면 "더 보기"를 누르세요.',
      '홈 화면에 생긴 아이콘으로 여세요. 사파리에 있던 도면은 옮겨지지 않으니 다시 열어 주세요.',
    ],
  },
  android: {
    title: '홈 화면에 추가',
    steps: ['브라우저의 메뉴를 여세요.', '"홈 화면에 추가"나 "앱 설치"를 고르세요. 안 보이면 크롬으로 열어 주세요.'],
  },
  pc: {
    title: '앱 설치',
    steps: ['크롬이나 엣지로 여세요.', '주소창 오른쪽의 설치 버튼을 누르세요. 이미 설치했으면 보이지 않아요.'],
  },
}

// 브라우저가 설치 창을 줄 수 있으면 바로 띄우고, 없으면 추가하는 순서를 알림
export function InstallRow() {
  const [isGuideOpen, setIsGuideOpen] = useState(false)

  const { title, steps } = GUIDES[getDevice()]

  return (
    <Sheet
      title={title}
      wideAs="window"
      isOpen={isGuideOpen}
      onOpenChange={(next) => setIsGuideOpen(next && !openInstallPrompt())}
      trigger={<ListRow label={title} description="앱처럼 열고, 인터넷이 없어도 써요" trailing={<RowCaret />} />}
    >
      <ol className="list-decimal space-y-2 py-2 pr-gutter pl-[calc(var(--spacing-gutter)+1.25em)] dense:py-3">
        {steps.map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>
    </Sheet>
  )
}
