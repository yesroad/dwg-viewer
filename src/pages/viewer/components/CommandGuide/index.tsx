import type { MouseEvent } from 'react'
import { Kbd } from '@/components/common/Kbd'
import { Button } from '@/components/ui/button'
import type { CommandPrompt } from '@/types/command'

type Props = { prompt: CommandPrompt }

// PC에서 문자를 입력하는 칸은 초점을 잃으면 엔진이 그대로 입력을 끝냄. 버튼을 눌러도 초점이 옮겨 가지 않게 막음
const keepFocus = (event: MouseEvent) => event.preventDefault()

// 점을 받는 동안의 안내. 손으로 쓰는 화면에는 엔진의 입력 패널이 대신 뜸
export function CommandGuide({ prompt: { title, guide, finish, cancel } }: Props) {
  return (
    <div className="flex min-w-0 items-center gap-1 pl-2 text-sm">
      <output className="min-w-0 truncate">
        <b className="font-semibold">{title}</b>
        <span className="ml-2 text-muted-foreground">{guide}</span>
      </output>
      {finish && (
        <Button
          variant="ghost"
          size="sm"
          className="shrink-0 gap-2 px-2"
          disabled={!finish.isEnabled}
          onMouseDown={keepFocus}
          onClick={finish.run}
        >
          완료 <Kbd>Enter</Kbd>
        </Button>
      )}
      <Button variant="ghost" size="sm" className="shrink-0 gap-2 px-2" onMouseDown={keepFocus} onClick={cancel}>
        취소 <Kbd>Esc</Kbd>
      </Button>
    </div>
  )
}
