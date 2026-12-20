import { QuestionIcon } from '@phosphor-icons/react'
import { Help } from '@/components/common/Help'
import { Button } from '@/components/ui/button'
import type { HelpTopicId } from '@/types/help'

type Props = { topicId: HelpTopicId; isDisabled?: boolean }

// 위 막대의 ? 버튼. 그 화면의 주제를 엶
export function HelpButton({ topicId, isDisabled }: Props) {
  return (
    <Help
      topicId={topicId}
      trigger={
        <Button variant="ghost" size="icon" aria-label="도움말" disabled={isDisabled}>
          <QuestionIcon />
        </Button>
      }
    />
  )
}
