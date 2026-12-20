import type { ReactNode } from 'react'
import { StateMessage } from '@/components/common/StateMessage'

type Props = {
  title: string
  description: string
  children?: ReactNode
}

export function ViewerMessage(props: Props) {
  return <StateMessage {...props} className="absolute inset-0 bg-canvas text-white [&>p]:max-w-xs" />
}
