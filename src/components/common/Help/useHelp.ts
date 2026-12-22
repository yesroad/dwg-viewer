import { useRef, useState } from 'react'
import { HELP_TOPICS } from '@/constants/help'
import { MEDIA } from '@/constants/media'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { isInstalledApp } from '@/services/appInstall'
import { getDevice } from '@/services/device'
import type { HelpTopicId } from '@/types/help'
import { getHelpItems } from '@/utils/helpItems'

export function useHelp(firstTopicId: HelpTopicId | undefined) {
  const isTouch = useMediaQuery(MEDIA.touch)
  const contentRef = useRef<HTMLElement>(null)

  const [isOpen, setIsOpen] = useState(false)
  const [topicId, setTopicId] = useState(firstTopicId)

  const topic = topicId && HELP_TOPICS[topicId]
  const environment = { device: getDevice(), isInstalled: isInstalledApp(), isTouch }

  // 닫을 때가 아니라 열 때 처음 주제로 되돌리는 것은 닫히는 동안 내용이 바뀌어 보이기 때문
  const handleOpenChange = (next: boolean) => {
    if (next) setTopicId(firstTopicId)
    setIsOpen(next)
  }

  // 누른 행이 사라지므로 포커스를 내용으로 옮김
  const showTopic = (id: HelpTopicId | undefined) => {
    setTopicId(id)
    contentRef.current?.focus()
    contentRef.current?.scrollTo(0, 0)
  }

  return {
    contentRef,
    isOpen,
    title: topic?.title ?? '도움말',
    items: topic && getHelpItems(topic.items, environment),
    handleOpenChange,
    showTopic,
  }
}
