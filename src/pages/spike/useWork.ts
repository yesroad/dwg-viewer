import { useState } from 'react'
import { toast } from '@/components/ui/toast'

export type RunWork = (failTitle: string, work: () => Promise<void>) => Promise<void>

export function showError(title: string, error: unknown) {
  console.error(error)
  toast.add({ type: 'error', title, description: error instanceof Error ? error.message : undefined })
}

export function useWork() {
  const [isWorking, setIsWorking] = useState(false)

  const runWork: RunWork = async (failTitle, work) => {
    setIsWorking(true)
    try {
      await work()
    } catch (error) {
      showError(failTitle, error)
    } finally {
      setIsWorking(false)
    }
  }

  return { isWorking, runWork }
}
