import { MARKUP_LABEL } from '@/constants/markup'
import { cancelMarkup, clearMarkups, finishMarkup, showMarkups, startMarkup } from '@/engine/markup'
import { isMarkupShown, markupCount, markupDraft } from '@/engine/status'
import { useEngineState } from '@/hooks/useEngineState'
import type { CommandPrompt } from '@/types/command'
import type { MarkupKind } from '@/types/markup'

export function useMarkup() {
  const draft = useEngineState(markupDraft)
  const count = useEngineState(markupCount)
  const isShown = useEngineState(isMarkupShown)

  const prompt: CommandPrompt | null = draft && {
    title: `마크업: ${MARKUP_LABEL[draft.kind]}`,
    guide: draft.guide,
    hasPanel: draft.hasPanel,
    // 완료는 PC에서 문자를 입력하는 동안에만. 나머지는 두 번째 점을 누르면 끝남
    finish: draft.isTyping ? { isEnabled: true, run: finishMarkup } : null,
    cancel: cancelMarkup,
  }

  return {
    prompt,
    count,
    isShown,
    start: (kind: MarkupKind) => void startMarkup(kind),
    show: showMarkups,
    clear: clearMarkups,
  }
}

export type Markup = ReturnType<typeof useMarkup>
