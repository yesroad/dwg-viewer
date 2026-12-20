import { useState, type ReactNode } from 'react'
import { QueryClientProvider, type QueryClient } from '@tanstack/react-query'
import { createQueryClient } from '@/queries/queryClient'

type Props = {
  children: ReactNode
  client?: QueryClient
}

export function QueryProvider({ children, client }: Props) {
  const [fallbackClient] = useState(createQueryClient)

  return <QueryClientProvider client={client ?? fallbackClient}>{children}</QueryClientProvider>
}
