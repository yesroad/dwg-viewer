import type { ReactElement } from 'react'
import { IconBox } from '@/components/common/IconBox'
import { ListRow } from '@/components/common/ListRow'
import { RowCaret } from '@/components/common/RowCaret'
import { Sheet } from '@/components/common/Sheet'
import { IS_PDF_VIEW_ON } from '@/constants/fileFormat'
import { HELP_TOPICS } from '@/constants/help'
import type { HelpTopicId } from '@/types/help'
import { HelpRow } from './components/HelpRow'
import { useHelp } from './useHelp'

type Props = {
  trigger: ReactElement
  // 먼저 보여 줄 주제. 없으면 주제 목록
  topicId?: HelpTopicId
}

const TOPIC_IDS = (Object.keys(HELP_TOPICS) as HelpTopicId[]).filter((id) => IS_PDF_VIEW_ON || id !== 'pdf')

export function Help({ trigger, topicId }: Props) {
  const { contentRef, isOpen, title, items, handleOpenChange, showTopic } = useHelp(topicId)

  return (
    <Sheet title={title} trigger={trigger} wideAs="window" isOpen={isOpen} onOpenChange={handleOpenChange}>
      <section
        ref={contentRef}
        aria-label={title}
        tabIndex={-1}
        className="min-h-0 flex-1 overflow-y-auto outline-none dense:py-1"
      >
        <ul>
          {items
            ? items.map(({ Icon, name, text }) => <HelpRow key={name} Icon={Icon} name={name} text={text} />)
            : TOPIC_IDS.map((id) => (
                <li key={id}>
                  <ListRow
                    leading={<IconBox Icon={HELP_TOPICS[id].Icon} className="group-hover/row:bg-border" />}
                    label={HELP_TOPICS[id].title}
                    description={HELP_TOPICS[id].summary}
                    trailing={<RowCaret />}
                    onClick={() => showTopic(id)}
                  />
                </li>
              ))}
        </ul>
      </section>
      {items && (
        <div className="shrink-0 border-t">
          <ListRow
            label="전체 도움말"
            trailing={<RowCaret />}
            className="text-muted-foreground"
            onClick={() => showTopic(undefined)}
          />
        </div>
      )}
    </Sheet>
  )
}
