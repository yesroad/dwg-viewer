import './print.css'

const PRINT_AREA_CLASS = 'print-area'

export async function printImage(image: Blob): Promise<void> {
  const url = URL.createObjectURL(image)
  const picture = new Image()
  picture.src = url
  picture.alt = ''
  await picture.decode()
  URL.revokeObjectURL(url)

  // 인쇄 뒤가 아니라 다음 인쇄 때 지우는 것은 인쇄 창이 열린 동안 이미지를 다시 그리는 브라우저가 있기 때문
  document.querySelector(`.${PRINT_AREA_CLASS}`)?.remove()
  const area = document.createElement('div')
  area.className = PRINT_AREA_CLASS
  area.append(picture)
  document.body.append(area)
  window.print()
}
