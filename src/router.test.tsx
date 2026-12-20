import { render, screen } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { expect, it } from 'vitest'
import { ROUTES } from '@/constants/routes'
import { routes } from '@/router'

it('없는 주소를 열면 안내와 도면 목록으로 가는 버튼이 보인다', () => {
  render(<RouterProvider router={createMemoryRouter(routes, { initialEntries: ['/nope'] })} />)

  expect(screen.getByRole('heading', { name: '페이지를 찾을 수 없어요' })).toBeInTheDocument()
  expect(screen.getByRole('link', { name: '도면 목록으로 이동' })).toHaveAttribute('href', ROUTES.library)
})
