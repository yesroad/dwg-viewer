import { useRef, type SyntheticEvent } from 'react'

export function usePasswordDialog(onSubmit: (password: string) => void) {
  const fieldRef = useRef<HTMLInputElement>(null)

  const handleSubmit = (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault()
    onSubmit(String(new FormData(event.currentTarget).get('password')))
    // 틀려서 다시 물을 때 앞에 넣은 글자에 이어 적지 않게 비우는 처리
    event.currentTarget.reset()
    fieldRef.current?.focus()
  }

  return { fieldRef, handleSubmit }
}
