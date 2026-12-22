import type { HelpItem } from '@/constants/help'
import type { Device } from '@/types/device'

type Environment = {
  device: Device
  isInstalled: boolean
  isTouch: boolean
}

// 지금 쓰는 환경에 해당하는 항목만, 그 환경의 설명으로
export function getHelpItems(items: HelpItem[], { device, isInstalled, isTouch }: Environment) {
  return items
    .filter(
      ({ devices = [device], isInstalled: isForInstalled = isInstalled }) =>
        devices.includes(device) && isForInstalled === isInstalled,
    )
    .map(({ Icon, name, text, pcText = text }) => ({ Icon, name, text: isTouch ? text : pcText }))
}
